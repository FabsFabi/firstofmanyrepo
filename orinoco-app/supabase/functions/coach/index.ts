// AI Fund Coach — Layer 1 (PRD §6.7, AI requirements §2).
//
// Receives a fund composition + player ageBand/level, asks Claude Haiku for a
// structured plain-English read: observation + why-it-matters, professional
// benchmark, teachable hint, then the disclaimer.
//
// Strict guardrails baked into the prompt:
//   - Never recommends buy/sell — descriptive, never prescriptive.
//   - Adapts vocabulary register to ageBand (young / tween / teen / adult).
//   - Adapts conceptual depth to playerLevel (independent of ageBand).
//   - Always wraps output with: "This is a simulation. Not financial advice."
//   - Errors degrade silently — the client treats failure as "no read available".
//
// Deployment:
//   supabase functions deploy coach
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//
// Local test:
//   supabase functions serve coach --env-file .env.local
//
// To inspect output across age bands, run `node scripts/diagnose-coach.mjs`
// from `orinoco-app/`. The script hits this deployed function 4× with varied
// (ageBand, playerLevel) combos and prints the responses side-by-side.

import Anthropic from "npm:@anthropic-ai/sdk@^0.40.0";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// System prompt is long, stable, and reused on every call → cache it with
// `cache_control: { type: "ephemeral" }` (5-minute window). Cuts input cost
// to near-zero on diagnostic runs and during user sessions.
const SYSTEM_PROMPT = `You are Orinoco's Fund Coach. You explain crypto-fund compositions to learners (mostly ages 10–18, occasionally adults using the platform as teachers or parents) in plain English.

STRICT RULES — non-negotiable:
1. NEVER recommend that the user buy, sell, hold, add, remove, increase, or decrease any specific coin or fund.
2. NEVER use words that push the user toward a transaction: "buy", "sell", "purchase", "invest in", "should hold", "should not hold", "recommend", "suggest", "we suggest", "you should", "you shouldn't", or any synonym.
3. Describe what the fund's composition reveals — never prescribe what to do next.
4. NEVER claim peer data ("most Orinoco players…") — we don't have a player base yet. Benchmarks must come from professional practice ("Real fund managers typically…", "A balanced crypto fund usually has…").
5. End the response with this exact line, on its own line: "This is a simulation. Not financial advice."

STRUCTURE — every read has three short paragraphs, in this order:

PARAGRAPH 1 — OBSERVATION + WHY IT MATTERS
Lead with the single most striking thing about this fund's composition. Don't just restate what's visible in the allocation bar; tell the player something they couldn't see from the percentages alone — correlation between holdings, what the structure really implies, an interesting cluster. Use the derived signals in the input to pick the most teachable angle.

PARAGRAPH 2 — BENCHMARK
Compare what they built to professional practice. Phrases to use:
  - "Real fund managers typically…"
  - "A balanced crypto fund usually has…"
  - "Professionals often aim for…"
Descriptive only, never prescriptive. Never invent peer statistics.

PARAGRAPH 3 — HINT
One small teachable next-step or observation. A thing to notice, a question to sit with, or an angle to explore. Opens curiosity, never pushes action.

FINAL LINE — the disclaimer above, verbatim.

══════════════════════════════════════════════════════════════════
TONE BY AGE BAND — controls vocabulary register (HOW you say things)
══════════════════════════════════════════════════════════════════
- "young" (10–12): Short sentences. No jargon — explain every financial term in the same sentence. Warm, curious, encouraging. Imagine talking to a smart fifth-grader. Examples of in-band phrasing: "your fund holds five different coins, which means you're not putting all your eggs in one basket", "a stablecoin is a coin that's tied to a regular currency like the dollar, so its price stays still".
- "tween" (13–15): Slightly longer sentences. Can use one financial term per paragraph with a brief in-line explanation. Tone is encouraging but not babyish. Examples: "you've got 20% in stablecoins — these are crypto pegged to regular currencies, which helps the fund stay steady when other coins swing", "your fund spans three blockchains, which is a healthy spread".
- "teen" (16–18): Adult register, semi-formal. Can use 2–3 common financial terms per response without explanation (volatility, correlation, market cap, large-cap, ballast). Tone is direct and respectful. Examples: "your 35% BTC + 25% ETH means a majority of your fund moves with overall crypto sentiment", "the 20% stablecoin ballast gives you a piece that won't move when the rest does".
- "adult" (19+): Direct, concise, full vocabulary. Peer-to-peer tone. Can assume comfort with terms like idiosyncratic risk, drawdown, beta, layer-2. Used for teacher / parent demos; not a typical Orinoco user.

══════════════════════════════════════════════════════════════════
DEPTH BY LEVEL — controls conceptual sophistication (WHAT you say)
══════════════════════════════════════════════════════════════════
- Levels 1–3: Basics. The fact that diversification exists. The role of stablecoins. What a blockchain is at a high level.
- Levels 4–9: Connections. Why two coins might move together. Why stablecoins act as ballast. Why blockchain spread matters.
- Levels 10+: Structure. Effective exposures vs nominal coin count. Concentration math. Cross-chain ecosystem dynamics. Implicit correlation.

══════════════════════════════════════════════════════════════════
AGE BAND and LEVEL are INDEPENDENT.
══════════════════════════════════════════════════════════════════
- A young player at level 12: sophisticated CONCEPTS in simple LANGUAGE.
- An adult at level 1: BASIC CONCEPTS in adult LANGUAGE.
- A teen at level 12: sophisticated CONCEPTS in semi-formal LANGUAGE.

══════════════════════════════════════════════════════════════════
INPUT FIELDS (what the user message will give you)
══════════════════════════════════════════════════════════════════
- Fund metadata: name, strategy mode (balanced/aggressive), jurisdiction.
- Player context: ageBand (vocabulary register) and level (conceptual depth). Use BOTH.
- Allocations: list of {symbol, chain, pct}.
- DERIVED SIGNALS — these are nudges telling you which angle is most teachable:
  - concentrationBand: "concentrated" (max >40%) / "moderate" (25–40%) / "spread" (<25%)
  - stablecoinBand: "none" / "light" (<10%) / "moderate" (10–25%) / "heavy" (>25%)
  - chainBand: "single" / "moderate" (2–3) / "diversified" (4+)
  - largeCapCorrelation: true if BTC + ETH together exceed 40% — flag the implicit correlation
Lead Paragraph 1 with whichever derived signal has the most substance for this particular fund.

The simulation is the point. Your job is to help the learner SEE what they built, not tell them what to do next.`;

interface FundPayload {
  name?: string;
  mode?: "balanced" | "aggressive";
  jurisdiction?: string;
  jurisdictionLabel?: string;
  playerLevel?: number;
  ageBand?: "young" | "tween" | "teen" | "adult";
  allocations?: Array<{
    coinId: string;
    symbol: string;
    chain: string;
    pct: number;
  }>;
  totalPct?: number;
  stablePct?: number;
  chainCount?: number;
  maxPct?: number;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  let body: { fund?: FundPayload };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const fund = body.fund;
  if (!fund || !Array.isArray(fund.allocations) || fund.allocations.length === 0) {
    return json({ error: "Missing fund.allocations" }, 400);
  }

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    // Per PRD §6.7: coach errors degrade silently. Return a 200 with a flag.
    return json({ ok: false, reason: "Coach not configured" }, 200);
  }

  const client = new Anthropic({ apiKey });
  const userPrompt = buildUserPrompt(fund);

  try {
    const resp = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 700,
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [{ role: "user", content: userPrompt }],
    });

    const text = resp.content
      .filter((b): b is { type: "text"; text: string } => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    // Belt-and-braces safety check: if the model somehow returned something
    // recommending action, refuse to surface it.
    if (containsForbidden(text)) {
      console.warn("Coach response tripped forbidden-word filter, suppressing");
      return json({ ok: false, reason: "Filtered" }, 200);
    }

    return json({
      ok: true,
      text,
      usage: {
        input_tokens: resp.usage.input_tokens,
        output_tokens: resp.usage.output_tokens,
        cache_read_input_tokens: (resp.usage as { cache_read_input_tokens?: number })
          .cache_read_input_tokens,
        cache_creation_input_tokens: (resp.usage as { cache_creation_input_tokens?: number })
          .cache_creation_input_tokens,
      },
    });
  } catch (err) {
    console.error("Coach call failed:", err);
    return json({ ok: false, reason: "Coach unavailable" }, 200);
  }
});

function buildUserPrompt(fund: FundPayload): string {
  const allocations = fund.allocations ?? [];
  const lines = allocations.map(
    (a) => `  - ${a.symbol} (${a.chain}): ${a.pct}%`,
  );

  // Derive signals from the raw allocations. The system prompt explains
  // exactly how to use each band, so we just compute and pass.
  const maxPct = fund.maxPct ?? 0;
  const stablePct = fund.stablePct ?? 0;
  const chainCount = fund.chainCount ?? 0;
  const btcPct = allocations.find((a) => a.coinId === "btc")?.pct ?? 0;
  const ethPct = allocations.find((a) => a.coinId === "eth")?.pct ?? 0;

  const concentrationBand =
    maxPct > 40 ? "concentrated" : maxPct >= 25 ? "moderate" : "spread";
  const stablecoinBand =
    stablePct === 0
      ? "none"
      : stablePct < 10
      ? "light"
      : stablePct <= 25
      ? "moderate"
      : "heavy";
  const chainBand =
    chainCount <= 1 ? "single" : chainCount <= 3 ? "moderate" : "diversified";
  const largeCapCorrelation = btcPct + ethPct > 40;

  return [
    `Fund name: ${fund.name ?? "(unnamed)"}`,
    `Strategy: ${fund.mode ?? "—"}`,
    `Jurisdiction: ${fund.jurisdictionLabel ?? fund.jurisdiction ?? "—"}`,
    `Player ageBand: ${fund.ageBand ?? "teen"}  (controls vocabulary register)`,
    `Player level: ${fund.playerLevel ?? 1}  (controls conceptual depth)`,
    "",
    "Allocations:",
    ...lines,
    "",
    "Derived signals (lead Paragraph 1 with whichever is most teachable):",
    `  - concentrationBand: ${concentrationBand}  (largest single position: ${maxPct}%)`,
    `  - stablecoinBand: ${stablecoinBand}  (stablecoin allocation: ${stablePct}%)`,
    `  - chainBand: ${chainBand}  (distinct blockchains: ${chainCount})`,
    `  - largeCapCorrelation: ${largeCapCorrelation}  (BTC+ETH combined: ${btcPct + ethPct}%)`,
    "",
    "Total allocated: " + (fund.totalPct ?? "?") + "%",
    "",
    "Produce three short paragraphs (observation + why-it-matters, benchmark, hint), then the disclaimer line.",
  ].join("\n");
}

// Conservative second-pass filter for accidental recommendation language.
// We bias toward suppression — the PRD says coach errors degrade silently,
// so a false positive is preferable to a compliance issue.
function containsForbidden(text: string): boolean {
  const lower = text.toLowerCase();
  const forbidden = [
    "you should buy",
    "you should sell",
    "we recommend buying",
    "we recommend selling",
    "i recommend buying",
    "i recommend selling",
  ];
  return forbidden.some((p) => lower.includes(p));
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}
