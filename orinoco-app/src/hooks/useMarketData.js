import { useEffect, useRef, useState } from "react";
import { fetchMarketData } from "../services/market.js";

// Polls CoinGecko once per minute (PRD §6.2 — "Prices refresh at minimum every 60s").
// Returns `{ byId, error, lastUpdated }`:
//   byId        — Map keyed by our internal coin id (btc, eth, ...) → { price, change, mcap, sparkline }
//                 null while the first fetch is in flight.
//   error       — string | null. Set when the last fetch failed; previous data stays usable.
//   lastUpdated — Date of the last successful fetch.
//
// On error we keep showing whatever data we have. The fallback to static prices
// happens in the component layer, not here.

const REFRESH_MS = 60_000;
const RETRY_BACKOFF_MS = 5_000;

export function useMarketData() {
  const [byId, setById] = useState(null);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const ac = new AbortController();

    const tick = async () => {
      try {
        const rows = await fetchMarketData({ signal: ac.signal });
        if (cancelled) return;
        const map = new Map(rows.map((r) => [r.id, r]));
        setById(map);
        setError(null);
        setLastUpdated(new Date());
        timerRef.current = setTimeout(tick, REFRESH_MS);
      } catch (e) {
        if (cancelled || e.name === "AbortError") return;
        setError(e.message);
        // Soft back-off on error so we don't hammer CoinGecko when rate-limited.
        const wait = e.status === 429 ? REFRESH_MS : RETRY_BACKOFF_MS;
        timerRef.current = setTimeout(tick, wait);
      }
    };

    tick();
    return () => {
      cancelled = true;
      ac.abort();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { byId, error, lastUpdated };
}
