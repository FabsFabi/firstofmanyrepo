// AI Fund Coach — Layer 1 (PRD §6.7).
//
// Receives a fund composition, asks Claude Haiku for a plain-English read
// on diversification / concentration / risk, returns the text.
//
// Strict guardrails baked into the prompt (PRD §6.7 acceptance criteria):
//   - Never recommends buy/sell.
//   - Educational tone only — adapts to player level.
//   - Always wraps output with: "This is a simulation. Not financial advice."
//   - Errors degrade silently (the client treats failure as "no read available").
//
// Deployment:
//   supabase functions deploy coach
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//
// Local test:
//   supabase functions serve coach --env-file .env.local
//   curl -X POST http://localhost:54321/functions/v1/coach \
//     -H "Authorization: Bearer $SUPABASE_ANON_KEY" \
//     -H "Content-Type: application/json" \
//     -d '{ "fund": { ... } }'

import Anthropic from "npm:@anthropic-ai/sdk@^0.40.0";

// CORS headers — the frontend calls this directly from the browser.
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// System prompt is long, stable, and reused on every call → cache it with
// `cache_control: { type: "ephemeral" }`. Cuts input cost by ~90% on repeat
// calls within the 5-minute cache window.
const SYSTEM_PROMPT = `You are Orinoco's Fund Coach. You explain crypto-fund compositions to learners aged 10–18 in plain English.

STRICT RULES — these are non-negotiable:
1. NEVER recommend that the user buy, sell, hold, add, remove, increase, or decrease any specific coin or fund.
2. NEVER use the words "buy", "sell", "purchase", "invest in", "should hold", "should not hold", "recommend", "suggest", "we suggest", "you should", "you shouldn't", or any synonym that pushes the user toward a transaction.
3. Use simple language. Avoid jargon. When you must use a financial term (e.g. "diversification", "stablecoin", "volatility"), explain it in the same sentence.
4. Focus ONLY on what the fund's composition reveals: how diversified it is, how concentrated the largest position is, the spread across blockchains, and the size of the stablecoin ballast. Describe, do not prescribe.
5. Adapt the tone and vocabulary to the player's level number:
   - Levels 1–3: short sentences, no jargon, encouraging tone.
   - Levels 4–9: slightly more technical, can introduce one new term per response.
   - Levels 10+: assume familiarity with basic terms (market cap, volatility, correlation).
6. Output exactly 2–3 short paragraphs. No bullet points. No headers. No code blocks.
7. End the response with this exact line, on its own line: "This is a simulation. Not financial advice."

Tone: warm, curious, supportive. Like a knowledgeable older sibling explaining how funds work, not a financial advisor making a sales pitch.

Remember: the simulation is the point. Your job is to help the learner SEE what they built, not tell them what to do next.`;

interface FundPayload {
  name?: string;
  mode?: "balanced" | "aggressive";
  jurisdiction?: string;
  jurisdictionLabel?: string;
  playerLevel?: number;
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
      max_tokens: 600,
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
  const lines = fund.allocations!.map(
    (a) => `  - ${a.symbol} (${a.chain}): ${a.pct}%`,
  );
  return [
    `Fund name: ${fund.name ?? "(unnamed)"}`,
    `Strategy: ${fund.mode ?? "—"}`,
    `Jurisdiction: ${fund.jurisdictionLabel ?? fund.jurisdiction ?? "—"}`,
    `Player level: ${fund.playerLevel ?? 1}`,
    "",
    "Allocations:",
    ...lines,
    "",
    `Total allocated: ${fund.totalPct ?? "?"}%`,
    `Stablecoin allocation: ${fund.stablePct ?? 0}%`,
    `Distinct blockchains: ${fund.chainCount ?? 0}`,
    `Largest single position: ${fund.maxPct ?? 0}%`,
    "",
    "Give the learner a plain-English read on this fund. 2–3 short paragraphs.",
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
