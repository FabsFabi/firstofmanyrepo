// CoinGecko market-data adapter (PRD §6.2 acceptance: prices refresh ≥ every 60 s,
// sparkline reflects the same source).
//
// Free tier is fine for MVP — no API key required, ~30 calls/min. We poll one
// /coins/markets request per minute per browser tab; well under the limit until
// we hit serious concurrency.
//
// Returns data in the same shape as the static COINS array so callers can merge
// the two without restructuring.

const CG_BASE = "https://api.coingecko.com/api/v3";

// Internal id → CoinGecko id. Add a row here when extending the coin universe.
export const CG_ID = {
  btc:   "bitcoin",
  eth:   "ethereum",
  sol:   "solana",
  ada:   "cardano",
  dot:   "polkadot",
  avax:  "avalanche-2",
  link:  "chainlink",
  matic: "matic-network",
  uni:   "uniswap",
  atom:  "cosmos",
  usdc:  "usd-coin",
  arb:   "arbitrum",
};

const CG_TO_INTERNAL = Object.fromEntries(
  Object.entries(CG_ID).map(([ours, cg]) => [cg, ours]),
);

export async function fetchMarketData({ signal } = {}) {
  const ids = Object.values(CG_ID).join(",");
  const url =
    `${CG_BASE}/coins/markets?vs_currency=eur&ids=${ids}` +
    `&order=market_cap_desc&per_page=50&page=1` +
    `&sparkline=true&price_change_percentage=24h`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    // CoinGecko returns 429 when rate-limited. Caller decides whether to back off.
    const err = new Error(`CoinGecko ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const rows = await res.json();
  return rows
    .map((r) => ({
      id: CG_TO_INTERNAL[r.id] ?? r.id,
      price: r.current_price,
      change: round(r.price_change_percentage_24h ?? 0, 2),
      mcap: formatMcap(r.market_cap),
      sparkline: (r.sparkline_in_7d?.price ?? []).slice(-20),
    }))
    .filter((r) => Boolean(CG_TO_INTERNAL[r.id ?? ""]) || Boolean(CG_ID[r.id]));
  // The second filter handles the case where the map lookup already aliased the id;
  // we only surface coins that are part of our universe.
}

function round(n, digits) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

function formatMcap(n) {
  if (!n && n !== 0) return "—";
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6)  return `${(n / 1e6).toFixed(1)}M`;
  return n.toLocaleString();
}
