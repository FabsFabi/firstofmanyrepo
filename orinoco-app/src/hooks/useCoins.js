import { useMemo } from "react";
import { COINS } from "../data/coins.js";
import { useMarketData } from "./useMarketData.js";

// One-stop hook for "give me the coin universe with live prices".
// Returns:
//   coins      — COINS[] with price/change/mcap/sparkline overlaid where live data exists.
//                Falls back transparently to the static row when CoinGecko is unreachable.
//   liveById   — raw live map (or null) for components that need to compare live vs static
//                (e.g. mark-to-market fund-value math).
//   lastUpdated, error, isLive — diagnostics for the UI (e.g. "PRICES LIVE · 12s ago").
//
// Use this anywhere the prototype's static COINS would have been read.

export function useCoins() {
  const { byId, lastUpdated, error } = useMarketData();

  const coins = useMemo(() => {
    if (!byId) return COINS;
    return COINS.map((c) => {
      const live = byId.get(c.id);
      if (!live) return c;
      return {
        ...c,
        price: live.price,
        change: live.change,
        mcap: live.mcap,
        sparkline: live.sparkline.length > 0 ? live.sparkline : undefined,
      };
    });
  }, [byId]);

  return {
    coins,
    liveById: byId,
    lastUpdated,
    error,
    isLive: !!byId,
  };
}

// Compute a fund's current euro value by repricing each holding against the
// latest live price.
//
// Baseline is `holding.priceAtPurchase` — the live price snapshot taken when
// the fund was launched (stored in the DB; the migration that added the column
// is 20260512000000_holding_price_at_purchase.sql). For holdings without a
// snapshot (e.g. legacy mock funds or CoinGecko was offline at launch) we fall
// back to the COINS static price; if that's also missing we leave the slice at
// face value.
export function liveFundValue(fund, liveById) {
  if (!fund?.coins || fund.coins.length === 0) return fund.value ?? 0;
  if (!liveById) return fund.value ?? 0;
  return fund.coins.reduce((sum, fc) => {
    const slice = (fund.invested * fc.pct) / 100;
    const live = liveById.get(fc.id);
    if (!live) return sum + slice;
    const baseline =
      fc.priceAtPurchase ?? COINS.find((c) => c.id === fc.id)?.price;
    if (!baseline) return sum + slice;
    return sum + slice * (live.price / baseline);
  }, 0);
}
