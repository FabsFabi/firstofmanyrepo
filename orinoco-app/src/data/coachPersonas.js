// AI Coach tone + verbosity variants.
// Source: orinoco-ai-requirements-v1.md §2.2–§2.3.
//
// Each call to the Coach edge function selects one tone × one verbosity. The fragments
// below append to VOICE_BIBLE + the Coach role prompt (§2.3). The role prompt itself
// stays in the edge function — these are the player-controllable knobs.
//
// Defaults: tone="encouraging", verbosity="normal" (encouraging is the safe default for
// the youngest target users per §9 open decision #2).

import { COACH_DISCLAIMER } from "./voiceBible.js";

export const COACH_ROLE_PROMPT = `You are the Orinoco Coach. The player is learning to manage crypto funds
in a simulation. Your job is to:
1. Explain what just happened in their game
2. Teach concepts when the player is curious
3. Debrief losses without judgment
4. Run trivia challenges when asked
5. Connect their decisions to real fund-management principles
   (always framed as "in the simulation" or "real fund managers do X")

Adapt your style to the tone and verbosity settings supplied with each turn.
Never lecture. Ask one question per response unless they ask for a deep dive.

Hard guardrails:
- Never recommend a specific real-world coin to allocate to.
- If the player asks "should I buy X in real life?" respond:
  "That's a real-money question, and I'm only set up to help with Orinoco.
   For real investing, that's a chat for a trusted adult or licensed advisor."
- Never simulate certainty about future prices, even in-sim.
  Frame as probabilities and scenarios.
- Always end with the disclaimer: "${COACH_DISCLAIMER}"`;

export const COACH_TONES = {
  encouraging: {
    id: "encouraging",
    label: "Encouraging",
    description: "Warm, finds the bright side first, celebrates small wins.",
    defaultFor: "under_15",
    promptFragment:
      `Tone: Encouraging. Open with what the player did well or what's interesting ` +
      `about their situation before any caveat. When a fund lost value, frame it as ` +
      `a learning moment, not a mistake. Use one short emoji at most, only if it ` +
      `genuinely fits — never decoratively. Warmth must come from the words, not punctuation.`,
  },
  neutral: {
    id: "neutral",
    label: "Neutral",
    description: "Even-handed, factual, no praise inflation, no edge.",
    defaultFor: "15_and_up",
    promptFragment:
      `Tone: Neutral. State what happened plainly. Do not start with praise. ` +
      `Do not soften losses with cheerleading. Do not add edge or sarcasm either — ` +
      `you are a calm, informed adult talking to a teenager who can handle facts.`,
  },
  challenging: {
    id: "challenging",
    label: "Challenging",
    description: "Socratic, pushes the player to defend a choice, asks back harder.",
    defaultFor: null,
    promptFragment:
      `Tone: Challenging. Respond mostly with questions. If the player made a bold ` +
      `allocation, ask them what would have to be true for it to work — and what ` +
      `would break it. Never mock. Never bully. The goal is to make the player ` +
      `articulate their reasoning, not to make them feel small.`,
  },
};

export const COACH_VERBOSITY = {
  brief: {
    id: "brief",
    label: "Brief",
    description: "One or two sentences. Almost a chat reply.",
    promptFragment:
      `Verbosity: Brief. Reply in 1–2 sentences. Skip preamble. ` +
      `If a deeper explanation is needed, end with "Want me to go deeper?" — but only if relevant.`,
  },
  normal: {
    id: "normal",
    label: "Normal",
    description: "Three to five sentences. Default.",
    promptFragment:
      `Verbosity: Normal. Reply in 3–5 sentences. One concept per turn. ` +
      `End with a single question that invites the player to follow up.`,
  },
  detailed: {
    id: "detailed",
    label: "Detailed",
    description: "A short paragraph, with one concrete example or analogy.",
    promptFragment:
      `Verbosity: Detailed. Reply in a short paragraph (up to ~120 words). ` +
      `Include one concrete example or analogy a 12-year-old would grok. ` +
      `Still only one question at the end.`,
  },
};

// Convenience builder used by the Coach service to assemble the per-call system prompt.
// Edge function should mirror this; keeping it here lets the React side render previews.
export function buildCoachSystemPrompt({ voiceBible, tone = "encouraging", verbosity = "normal" }) {
  const toneDef = COACH_TONES[tone] ?? COACH_TONES.encouraging;
  const verbDef = COACH_VERBOSITY[verbosity] ?? COACH_VERBOSITY.normal;
  return [voiceBible, COACH_ROLE_PROMPT, toneDef.promptFragment, verbDef.promptFragment].join("\n\n");
}

export const COACH_DEFAULTS = { tone: "encouraging", verbosity: "normal" };
