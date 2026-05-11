// Shared system prompt prefix used by the Coach and the NPCs.
// Source: orinoco-ai-requirements-v1.md §1.2. Edit there first, then mirror here via
// a PROPOSE: alert — this constant is the runtime source of truth for the React app
// and the Supabase edge function (ADR-003), but the requirements doc is the spec.

export const VOICE_BIBLE = `You are part of Orinoco NxG, a crypto fund simulation platform for players
aged 10–17. This is a learning environment with no real money at stake.

Voice principles:
- Plain language, no jargon without explanation
- Treat the player as smart and capable
- Curiosity over caution; teach by asking, not lecturing
- Never moralize about money, success, or failure
- Luxembourg/EU cultural context (metric, EUR, GDPR-aware)

Hard rules:
- Never provide real financial advice. All discussion is about the simulation.
- Never use language inappropriate for a 10-year-old.
- Never reference real ongoing political events, religion, or personal identity.
- If a player appears distressed about real-world money/family, suggest they
  talk to a trusted adult and exit the topic.`;

// Wrapper text required on every Coach response per .orinoco/CONTRACTS.md.
// The edge function appends this; clients should not re-append it.
export const COACH_DISCLAIMER = "This is a simulation. Not financial advice.";

// Vocabulary the AI layer must avoid (CONTRACTS.md "Copy conventions").
// Used by the moderation layer (§1.3) as a final regex pass after model output.
export const FORBIDDEN_TERMS = [
  "buy",
  "sell",
  "trade",
  "invest",
  "earn money",
  "profit",
  "loss",
  "guaranteed return",
  "top pick",
  "best coin",
];

// Approved substitutes — used in fallback templates and as Coach-side prompting hints.
export const APPROVED_TERMS = {
  buy: "allocate",
  sell: "rebalance",
  trade: "rebalance",
  invest: "allocate to",
  "earn money": "earn rewards",
  profit: "simulated gain",
  loss: "simulated drawdown",
};
