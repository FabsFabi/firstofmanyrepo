// The unit of work — `runPersonaScenario(personaId, scenarioId)`.
// This is the (b)→(c) extension point: scaling from one run to 8×7 = 56 runs is
// a 20-line orchestrator on top of this function. Do not embed CLI argv parsing,
// directory listing, or report writing here.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ClaudeDriver } from "./claudeDriver.mjs";
import { BrowserDriver } from "./browserDriver.mjs";

const HARNESS_VERSION = "0.1.0";

// Repo root sits two levels up from this file (test-harness/src/).
const __filename = fileURLToPath(import.meta.url);
const HARNESS_ROOT = path.resolve(path.dirname(__filename), "..");
const REPO_ROOT = path.resolve(HARNESS_ROOT, "..");

export async function runPersonaScenario(personaId, scenarioId, opts = {}) {
  const startedAt = new Date().toISOString();

  const persona = loadJson(path.join(REPO_ROOT, "personas", `${personaId}.json`));
  const scenario = loadJson(path.join(HARNESS_ROOT, "scenarios", `${scenarioId}.json`));
  const rubric = loadJson(path.join(REPO_ROOT, "personas", "feedback_rubric.json"));
  const credentials = loadCredentials(personaId);

  const targetUrl = opts.targetUrl ?? process.env.HARNESS_TARGET_URL ?? "http://localhost:5173";
  const headed = opts.headed ?? process.env.HARNESS_HEADED === "true";
  const maxStepsOverride = opts.maxStepsOverride ?? num(process.env.HARNESS_MAX_STEPS_OVERRIDE);
  const maxSteps = maxStepsOverride ?? scenario.limits?.max_steps ?? 30;
  const maxSeconds = scenario.limits?.max_seconds ?? 600;
  const maxClaudeCalls = scenario.limits?.max_claude_calls ?? 35;

  const systemPrompt = assembleSystemPrompt({ persona, scenario, rubric });
  const feedbackSystemPrompt = assembleFeedbackSystemPrompt({ persona, scenario, rubric });
  const rubricSchema = buildRubricSchema(rubric);

  const claude = new ClaudeDriver({ model: opts.model });
  const browser = new BrowserDriver({ targetUrl, headed });

  const steps = [];
  let exitReason = "max_steps_reached";
  let successCriteriaMet = false;
  let setupError = null;

  try {
    await browser.start();
    const signInResult = await browser.signIn(credentials.email, credentials.password);
    if (!signInResult.ok) {
      throw new Error(`Sign-in failed for ${personaId}`);
    }

    const startTime = Date.now();
    for (let i = 0; i < maxSteps; i += 1) {
      if ((Date.now() - startTime) / 1000 > maxSeconds) {
        exitReason = "max_seconds_reached";
        break;
      }
      if (claude.getCallCount() >= maxClaudeCalls) {
        exitReason = "max_claude_calls_reached";
        break;
      }

      const snapshot = await browser.snapshot();
      const decision = await claude.decideNextAction({
        systemPrompt,
        snapshot,
        recentSteps: steps,
        stepIndex: i,
        maxSteps,
      });

      const stepRecord = {
        index: i,
        action: decision.action,
        target: decision.target,
        value: decision.value,
        rationale: decision.rationale,
        friction_flags: decision.friction_flags ?? [],
        snapshot: { screen: snapshot.screen, url: snapshot.url },
      };

      if (decision.action === "done") {
        successCriteriaMet = true;
        exitReason = "persona_done";
        steps.push(stepRecord);
        break;
      }
      if (decision.action === "quit") {
        exitReason = "persona_quit";
        steps.push(stepRecord);
        break;
      }

      stepRecord.executionResult = await browser.executeAction(decision);
      steps.push(stepRecord);

      if (detectStuckLoop(steps)) {
        exitReason = "stuck_loop";
        break;
      }
    }
  } catch (err) {
    setupError = err.message;
    exitReason = "harness_error";
  }

  // End-of-scenario feedback — only attempt if the run actually produced steps.
  let feedback = null;
  let feedbackError = null;
  if (steps.length > 0 && !setupError) {
    try {
      feedback = await claude.generateFeedback({
        systemPrompt: feedbackSystemPrompt,
        rubricSchema,
        scenarioId,
        personaId,
        runLog: steps.map((s) => ({
          screen: s.snapshot.screen,
          action: s.action,
          target: s.target,
          rationale: s.rationale,
          friction_flags: s.friction_flags,
        })),
        exitReason,
      });
    } catch (err) {
      feedbackError = err.message;
    }
  }

  await browser.close();

  return {
    harnessVersion: HARNESS_VERSION,
    personaId,
    scenarioId,
    model: claude.model,
    startedAt,
    endedAt: new Date().toISOString(),
    exitReason,
    successCriteriaMet,
    setupError,
    feedbackError,
    claudeCallCount: claude.getCallCount(),
    steps,
    feedback,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// System prompt assembly
// ─────────────────────────────────────────────────────────────────────────────

function assembleSystemPrompt({ persona, scenario, rubric }) {
  return [
    "You are roleplaying as a synthetic Orinoco user for a UX test harness.",
    "Stay completely in character. Decide one action at a time.",
    "Output strictly conforms to the action schema — no prose outside it.",
    "",
    "## Who you are",
    `**${persona.name}**, age ${persona.age}, ${persona.country}.`,
    "",
    persona.background,
    "",
    "**Your goals in this session:**",
    ...persona.goals_in_session.map((g) => `- ${g}`),
    "",
    "**How you navigate UIs:**",
    ...persona.behavioral_tendencies.map((b) => `- ${b}`),
    "",
    "**What would make you quit:**",
    ...persona.breaking_points.map((b) => `- ${b}`),
    "",
    `**Your voice (sample):** "${persona.voice_sample}"`,
    "",
    "## The scenario",
    `**Goal:** ${scenario.goal_for_persona}`,
    "",
    `You have at most ${scenario.limits?.max_steps ?? 30} steps and ${scenario.limits?.max_seconds ?? 600} seconds.`,
    "",
    "**Success criteria:**",
    ...scenario.success_criteria.map((c) => `- ${c.check}`),
    "",
    "## Action vocabulary",
    "- **click**: tap a button, link, or interactable. target = a selector from the interactables list.",
    "- **fill**: type into an input. target = selector, value = the text.",
    "- **select**: choose an option from a dropdown.",
    "- **navigate**: go to a different screen (use sparingly — prefer clicking visible nav).",
    "- **scroll**: scroll the page down a bit.",
    "- **back**: browser back button.",
    "- **wait**: pause briefly. Use only if the screen looks mid-load.",
    "- **invoke_coach**: open the Coach modal/bubble (some personas use it a lot, some never).",
    "- **done**: success criteria met — end the scenario.",
    "- **quit**: this persona has decided to abandon. End the scenario.",
    "",
    "## Friction flag taxonomy",
    "Attach any that apply to the current step:",
    ...(scenario.friction_flags_taxonomy ?? []).map((f) => `- \`${f}\``),
    "",
    "## Hard rules",
    "- Pick a target from the interactables list when possible. Don't invent selectors.",
    "- If the screen looks broken or off-spec, flag friction in `friction_flags`, don't pretend it's fine.",
    "- Stay in character. A 12yo doesn't say 'I shall now allocate'. A regulator doesn't say 'lit'.",
    "- One action per turn. The harness will call you back for the next.",
  ].join("\n");
}

function assembleFeedbackSystemPrompt({ persona, scenario, rubric }) {
  return [
    "You are roleplaying as a synthetic Orinoco user filling out a feedback rubric.",
    "Stay completely in character throughout — your scores and rationale should sound like the persona.",
    "",
    "## Who you are",
    `**${persona.name}**, age ${persona.age}, ${persona.country}.`,
    persona.background,
    `Voice sample: "${persona.voice_sample}"`,
    "",
    "## The scenario you just attempted",
    scenario.goal_for_persona,
    "",
    "## Rubric scale",
    `${rubric.scale.min}–${rubric.scale.max}, where:`,
    ...Object.entries(rubric.scale.anchors).map(([k, v]) => `- **${k}**: ${v}`),
    "",
    "## Axes",
    ...rubric.axes.map((a) => `- **${a.label}** (\`${a.id}\`): ${a.question}`),
    "",
    "## Hard rules",
    "- Be honest. If a screen frustrated you, score it low and say why.",
    "- Scores must be integers in the 1–5 range.",
    "- Rationales must be one sentence, in your voice.",
    "- `retrospective` is exactly three short lines, in your voice — no more, no less.",
    "- For `would_recommend_to`, use a persona id from /personas/ or 'no_one'.",
    "- Output strictly conforms to the rubric output_contract schema.",
  ].join("\n");
}

// ─────────────────────────────────────────────────────────────────────────────
// Schemas derived from rubric.json (kept here so the runner is the single source
// of truth for what Claude must return — the rubric.json shape is human spec).
// ─────────────────────────────────────────────────────────────────────────────

function buildRubricSchema(rubric) {
  const axisIds = rubric.axes.map((a) => a.id);
  const ratingObject = {
    type: "object",
    properties: {
      score: { type: "integer", minimum: rubric.scale.min, maximum: rubric.scale.max },
      rationale: { type: "string" },
    },
    required: ["score", "rationale"],
    additionalProperties: false,
  };
  const ratingsProperties = Object.fromEntries(axisIds.map((id) => [id, ratingObject]));

  return {
    type: "object",
    properties: {
      scenario_id: { type: "string" },
      persona_id: { type: "string" },
      ratings: {
        type: "object",
        properties: ratingsProperties,
        required: axisIds,
        additionalProperties: false,
      },
      per_screen: {
        type: "array",
        items: {
          type: "object",
          properties: {
            screen: { type: "string" },
            ratings: {
              type: "object",
              properties: Object.fromEntries(
                ["clarity", "appeal", "friction", "trustworthiness", "safety_feel"].map((id) => [
                  id,
                  { type: "integer", minimum: 1, maximum: 5 },
                ]),
              ),
              additionalProperties: false,
            },
            comment: { type: "string" },
          },
          required: ["screen", "ratings"],
          additionalProperties: false,
        },
      },
      freeform: {
        type: "object",
        properties: {
          standout_moment: { type: "string" },
          dealbreaker: { type: ["string", "null"] },
          would_recommend_to: { type: "string" },
        },
        required: ["standout_moment", "dealbreaker", "would_recommend_to"],
        additionalProperties: false,
      },
      retrospective: { type: "string" },
    },
    required: ["scenario_id", "persona_id", "ratings", "freeform", "retrospective"],
    additionalProperties: false,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function loadJson(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Required file not found: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function loadCredentials(personaId) {
  const credsPath = path.join(HARNESS_ROOT, ".harness-credentials", `${personaId}.json`);
  if (!fs.existsSync(credsPath)) {
    throw new Error(
      `No credentials for persona "${personaId}". Run \`npm run seed\` first to provision the synthetic account.`,
    );
  }
  return JSON.parse(fs.readFileSync(credsPath, "utf8"));
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function detectStuckLoop(steps) {
  if (steps.length < 3) return false;
  const last3 = steps.slice(-3);
  const sig = (s) => `${s.action}|${s.target ?? ""}|${s.snapshot?.screen ?? ""}`;
  return sig(last3[0]) === sig(last3[1]) && sig(last3[1]) === sig(last3[2]);
}
