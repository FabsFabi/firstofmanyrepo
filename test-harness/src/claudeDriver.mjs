// Anthropic SDK wrapper for the test harness.
//
// Two surfaces:
//   - decideNextAction({ persona, scenario, snapshot, history }) → structured action
//   - generateFeedback({ persona, scenario, runLog, rubric })   → structured ratings + retrospective
//
// Model: claude-haiku-4-5-20251001 per ADR-003 (resolved 2026-05-13; spec §1.1 said Sonnet 4
// but Peter selected Haiku 4.5 for cost). Override via ANTHROPIC_MODEL env var.
//
// Structured outputs: every call uses output_config.format with a strict json_schema so the
// runner gets a typed object back — no regex parsing of free-form Claude output.
//
// Caching: top-level cache_control on the stable system prompt (voice bible + persona +
// scenario + decision framework). For very short prompts the cache may silently no-op
// (Haiku 4.5 minimum is 4096 tokens) — that's fine, the cost stays sub-€0.10/run either way.

import Anthropic from "@anthropic-ai/sdk";

// Schema for the per-step decision Claude returns.
// Kept narrow so the runner can dispatch on `action` without parsing prose.
const ACTION_SCHEMA = {
  type: "object",
  properties: {
    action: {
      type: "string",
      enum: ["click", "fill", "select", "navigate", "scroll", "back", "wait", "invoke_coach", "done", "quit"],
      description:
        "click: tap an interactable element. fill: type into an input. select: choose an option. " +
        "navigate: go to a known nav target. scroll: scroll the viewport. back: browser back. " +
        "wait: pause briefly (use sparingly). invoke_coach: open the Coach modal. " +
        "done: success criteria met. quit: persona has decided to abandon the scenario.",
    },
    target: {
      type: "string",
      description:
        "For click/fill/select: a stable selector or role+name like 'button:Create fund' or '[data-testid=create-fund]'. " +
        "For navigate: the nav item id. Empty for actions that don't need a target.",
    },
    value: {
      type: "string",
      description: "For fill: the text to type. For select: the option to choose. Empty otherwise.",
    },
    rationale: {
      type: "string",
      description: "One or two sentences in the persona's voice explaining why this action.",
    },
    friction_flags: {
      type: "array",
      items: {
        type: "string",
        enum: [
          "long_dwell",
          "back_button",
          "repeated_action",
          "abandoned_form",
          "error_message_seen",
          "coach_invoked",
          "jargon_in_view",
        ],
      },
      description: "Any friction flags this step triggers, drawn from the scenario taxonomy.",
    },
  },
  required: ["action", "rationale", "friction_flags"],
  additionalProperties: false,
};

export class ClaudeDriver {
  constructor({ apiKey, model } = {}) {
    if (!apiKey && !process.env.ANTHROPIC_API_KEY) {
      throw new Error("ClaudeDriver: ANTHROPIC_API_KEY missing — set it in test-harness/.env");
    }
    this.client = new Anthropic({ apiKey: apiKey ?? process.env.ANTHROPIC_API_KEY });
    this.model = model ?? process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5-20251001";
    this.callCount = 0;
  }

  // Decide what the persona does next given the current screen snapshot.
  // `systemPrompt` is the stable per-run prompt assembled by the runner.
  // Returns: { action, target, value, rationale, friction_flags }
  async decideNextAction({ systemPrompt, snapshot, recentSteps, stepIndex, maxSteps }) {
    const userMessage = [
      `# Step ${stepIndex + 1} of ${maxSteps}`,
      "",
      "## What you can see on screen now",
      snapshot.visibleTextSummary || "(no readable text — screen may be loading)",
      "",
      "## Interactable elements",
      snapshot.interactables.length === 0
        ? "(none detected)"
        : snapshot.interactables
            .map(
              (el, i) =>
                `${i + 1}. ${el.role || el.tag}${el.name ? `: "${el.name}"` : ""}${el.selector ? `  →  ${el.selector}` : ""}`,
            )
            .join("\n"),
      "",
      "## Recent steps you took",
      recentSteps.length === 0
        ? "(this is your first action in this scenario)"
        : recentSteps
            .slice(-5)
            .map((s, i) => `${i + 1}. ${s.action}${s.target ? ` ${s.target}` : ""} — ${s.rationale}`)
            .join("\n"),
      "",
      "Decide the single next action. Stay in character.",
    ].join("\n");

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      cache_control: { type: "ephemeral" },
      system: [
        { type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } },
      ],
      output_config: {
        format: { type: "json_schema", schema: ACTION_SCHEMA },
      },
      messages: [{ role: "user", content: userMessage }],
    });

    this.callCount += 1;
    return parseStructuredOutput(response);
  }

  // After the scenario ends, ask Claude to fill the feedback rubric in character.
  async generateFeedback({ systemPrompt, rubricSchema, scenarioId, personaId, runLog, exitReason }) {
    const userMessage = [
      `The scenario "${scenarioId}" has ended. Exit reason: ${exitReason}.`,
      "",
      "Below is everything you did and saw in this run.",
      "Fill the feedback rubric in your own voice as ${personaId}.",
      "Be honest — if a screen frustrated you, score it low.",
      "If something delighted you, score it high.",
      "Your retrospective should be exactly three short lines.",
      "",
      "## Run log",
      JSON.stringify(runLog, null, 2),
    ].join("\n");

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system: systemPrompt,
      output_config: {
        format: { type: "json_schema", schema: rubricSchema },
      },
      messages: [{ role: "user", content: userMessage }],
    });

    this.callCount += 1;
    return parseStructuredOutput(response);
  }

  // Diagnostic — useful for cost tracking in the report.
  getCallCount() {
    return this.callCount;
  }
}

function parseStructuredOutput(response) {
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) {
    throw new Error("Claude returned no text block — structured output failed");
  }
  try {
    return JSON.parse(textBlock.text);
  } catch (err) {
    throw new Error(
      `Claude returned malformed JSON despite output_config.format: ${err.message}\n` +
        `raw text: ${textBlock.text.slice(0, 400)}`,
    );
  }
}
