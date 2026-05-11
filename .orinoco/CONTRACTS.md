# Shared contracts

Single source of truth for anything cross-cutting. Worker sessions **read** this; only the orchestrator writes (after an accepted `PROPOSE:` alert).

If you find yourself needing something that isn't here, **stop and propose it** via `ALERTS.md`. Do not invent.

---

## Copy conventions (apply to every screen)

- **Never use:** "buy", "sell", "trade", "invest" (as a verb), "earn money", "profit", "loss" (in currency), "guaranteed return".
- **Use instead:** "allocate", "rebalance", "simulate", "your fund's performance", "simulated P&L", "learning points".
- **AI Coach output** is always wrapped with the disclaimer: *"This is a simulation. Not financial advice."*
- **No rankings or recommendations.** No "top picks", no "best coin", no green/red star ratings on coins.
- **Tone:** explain, don't sell. Default to a tutorial register; avoid FOMO copy.

---

## Design tokens

The prototype (`orinoco-ecosystem.jsx`) defines a `T` object with the locked visual language. The Tailwind port must move these tokens into `tailwind.config.js theme.extend` **without changing values**.

> TBD — orchestrator will populate this table after parsing the `T` object from the prototype.
> Until then: read `orinoco-ecosystem.jsx` directly for any colour, spacing, radius, or font decision.

| Token group | Source key | Tailwind path | Notes |
|---|---|---|---|
| — | — | — | — |

---

## Supabase schema

> TBD — to be defined when the first persistence-bearing backlog item is picked up (likely User Profile + Funds + Allocations).
> Until then: no Supabase tables exist. No worker session may create one without an accepted ADR.

| Table | Purpose | Columns | RLS policy | Owner ORI-ID |
|---|---|---|---|---|
| — | — | — | — | — |

---

## Edge Function signatures

> TBD — the first edge function will be the AI Coach proxy (Anthropic Haiku 4.5 call with prompt caching). Signature to be locked in ADR alongside the implementation backlog item.

| Function | Method + path | Request schema | Response schema | Auth | Notes |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

---

## External services (locked)

| Service | Purpose | Tier / region | Credentials live in | Decided in |
|---|---|---|---|---|
| Supabase | Postgres + Auth + Edge Functions | EU region (GDPR) | `.env` (gitignored) | ADR-002 |
| Anthropic Claude API | AI Coach (Haiku 4.5) | `claude-haiku-4-5-20251001` | `.env` via Supabase secrets | ADR-003 |
| CoinGecko | Market data, top-20 coins | Free tier, 60s poll | none (public) | ADR-004 |
