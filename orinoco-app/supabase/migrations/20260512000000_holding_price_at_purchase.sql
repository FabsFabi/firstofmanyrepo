-- ─────────────────────────────────────────────────────────────────────────────
-- Orinoco — holdings.price_at_purchase
--
-- Adds the per-holding snapshot price so the Dashboard / My Funds P&L can be
-- computed accurately against the price at the moment the fund was launched,
-- rather than the static baseline baked into src/data/coins.js.
--
-- Apply via:  supabase db push  (or paste into the SQL editor).
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.holdings
  add column if not exists price_at_purchase numeric(20, 8);

-- Index isn't strictly necessary — holdings are always queried by fund_id
-- (which already has an index). Adding one here would be premature.

comment on column public.holdings.price_at_purchase is
  'Snapshot of the coin price (vs EUR) at the moment the fund was launched. Used to mark holdings to market without a separate price-history table.';
