import { MOCK_MODE, supabase } from "../lib/supabase.js";
import { COINS, STABLECOIN_IDS } from "../data/coins.js";
import { COUNTRIES } from "../data/countries.js";

// Calls the `coach` edge function with a fund's composition + the player's
// ageBand and level. Never sends exact age or DOB — band only (AI requirements §1.4).
//
// Returns `{ ok: true, text }` or `{ ok: false, reason }`.
// Per PRD §6.7 acceptance: coach failures degrade silently — the UI should
// hide itself rather than show an error popup.

export async function fetchCoachRead({ fund, player }) {
  if (MOCK_MODE) {
    return mockCoachRead(fund);
  }

  const payload = buildPayload(fund, player);

  try {
    const { data, error } = await supabase.functions.invoke("coach", {
      body: { fund: payload },
    });
    if (error) {
      // eslint-disable-next-line no-console
      console.warn("Coach invocation error:", error.message);
      return { ok: false, reason: "Coach unavailable" };
    }
    return data ?? { ok: false, reason: "Empty response" };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Coach call threw:", err);
    return { ok: false, reason: "Coach unavailable" };
  }
}

function buildPayload(fund, player) {
  const country = COUNTRIES.find((c) => c.code === fund.country);
  const allocations = (fund.coins ?? []).map((fc) => {
    const coin = COINS.find((c) => c.id === fc.id);
    return {
      coinId: fc.id,
      symbol: coin?.sym ?? fc.id.toUpperCase(),
      chain: coin?.chain ?? "—",
      pct: fc.pct,
    };
  });

  const totalPct = allocations.reduce((s, a) => s + a.pct, 0);
  const stablePct = allocations
    .filter((a) => STABLECOIN_IDS.has(a.coinId))
    .reduce((s, a) => s + a.pct, 0);
  const chainCount = new Set(allocations.map((a) => a.chain)).size;
  const maxPct = allocations.reduce((m, a) => Math.max(m, a.pct), 0);

  return {
    name: fund.name,
    mode: fund.type,
    jurisdiction: fund.country,
    jurisdictionLabel: country ? `${country.name} (${country.regulation})` : fund.country,
    playerLevel: player?.level ?? 1,
    ageBand: player?.ageBand ?? "teen",
    allocations,
    totalPct,
    stablePct,
    chainCount,
    maxPct,
  };
}

// Used in MOCK_MODE so the UI can still be exercised without a backend.
// Deliberately bland — real reads come from Claude.
function mockCoachRead(fund) {
  const totalCoins = (fund.coins ?? []).length;
  const hasStable = (fund.coins ?? []).some((c) => STABLECOIN_IDS.has(c.id));
  const largest = Math.max(...(fund.coins ?? []).map((c) => c.pct), 0);
  const lines = [
    `This fund holds ${totalCoins} different ${pluralise("coin", totalCoins)}, with the largest single position at ${largest}%. ` +
      (totalCoins >= 5
        ? `A spread of five or more coins tends to mean no single coin can knock the whole fund off course.`
        : `When you hold fewer coins, the fund moves more dramatically when any one of them moves.`),
    hasStable
      ? `The fund includes a stablecoin — a coin pegged to a regular currency like the US dollar, so its price stays still while other crypto moves around. That gives the fund a piece that doesn't swing with the market.`
      : `There's no stablecoin in this fund. A stablecoin is a coin pegged to a regular currency (like the dollar) so it doesn't move much. Without one, every part of the fund moves when crypto prices move.`,
    `This is a simulation. Not financial advice.`,
  ];
  return Promise.resolve({ ok: true, text: lines.join("\n\n"), mock: true });
}

function pluralise(word, n) {
  return n === 1 ? word : `${word}s`;
}
