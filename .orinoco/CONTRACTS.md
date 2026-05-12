# Shared contracts

Single source of truth for anything cross-cutting. Worker sessions **read** this; only the orchestrator writes (after an accepted `PROPOSE:` alert in `ALERTS.md`).

If you find yourself needing something that isn't here, **stop and propose it** via `ALERTS.md`. Do not invent.

**Sections marked 🔒 are hard contracts** — violating them is a launch-blocker / compliance issue.

---

## 🔒 1. Copy conventions (apply to every screen)

- **Never use:** "buy", "sell", "trade", "invest" (as a verb), "earn money", "profit", "loss" (in currency), "guaranteed return".
- **Use instead:** "allocate", "rebalance", "simulate", "your fund's performance", "simulated P&L", "learning points", "cash" (in-app simulation currency only).
- **AI Coach output** is always wrapped with the disclaimer, **verbatim, on its own final line**: *"This is a simulation. Not financial advice."*
- **No rankings or recommendations.** No "top picks", no "best coin", no green/red star ratings on coins.
- **Tone:** explain, don't sell. Default to a tutorial register; avoid FOMO copy.
- **Coach hard rules** (current Coach edge function `SYSTEM_PROMPT`):
  - Never recommend buy / sell / hold / add / remove / increase / decrease for any specific coin or fund.
  - Never use prescriptive words: "should", "shouldn't", "recommend", "suggest", "you should", "we suggest".
  - Never claim peer statistics ("most Orinoco players…") — there is no player base to draw from.
  - If a real-money question arises: deflect to "trusted adult or licensed advisor".
- **NPC quip rules** (AI spec §3.5):
  - Targets are decisions and portfolios — never the person.
  - Never insult intelligence, appearance, background, or reference the player's real name.
  - Banter, not bullying.
  - Max 20 words per quip.

---

## 🔒 2. GDPR-K data-out blacklist (HARDEST contract)

The platform serves **EU minors**. Strictest interpretation of GDPR + national equivalents (Luxembourg, France, Germany) applies. **This contract governs every payload sent to any third-party AI service (Anthropic, OpenAI, etc.).**

**🚫 NEVER send to Anthropic / any LLM provider:**

| Forbidden field | Why |
|---|---|
| Real name | PII; identifies a minor |
| Email address | PII; identifies a minor |
| Postal address | PII; identifies a minor + locates them |
| School name / class | Identifies cohort; revealing |
| Parent name / parent email | PII of a related adult |
| IP address | Identifies device / location |
| Exact age or date of birth | Use age band (`young` / `tween` / `teen` / `adult`) instead |
| Free-text the player typed about themselves | Unbounded — high leakage risk |
| Avatar image of a real person | PII |
| Geolocation finer than country | Locates a minor |

**✅ Safe to send:**

| Allowed field | Notes |
|---|---|
| Game state | Portfolio composition, simulated trades, fund mode |
| In-game pseudonym | Player-chosen; never a real name |
| Age band | `young` (10–12) / `tween` (13–15) / `teen` (16–18) / `adult` (19+) |
| Player level + XP | Game progression |
| Simulated market data | CoinGecko prices, in-game tickers |
| Tone + verbosity preferences | UI settings, not PII |
| Selected jurisdiction | ISO country code (currently LU only) |

**Enforcement mechanism:**
- Every Edge Function that forwards a payload to an LLM MUST pass it through a `stripPii(payload)` helper that hard-drops any field in the forbidden list. The helper lives at `orinoco-app/supabase/functions/_shared/stripPii.ts` (**not yet created — tracked as backlog item to come**).
- The client-side `track()` analytics helper (ORI-002.9) has the same blacklist applied to event payloads.
- Audit requirement: every Anthropic-bound call must have its outbound payload logged to a service-role-only Supabase table (`ai_proxy_audit`) for after-the-fact PII review. **Not yet created — tracked.**

**Success criterion (AI spec §11):** zero PII leaks to Anthropic, verified by proxy log review.

---

## 🔒 3. AI proxy contracts (Coach, NPC, future AI features)

Every Anthropic-bound Edge Function MUST satisfy all of the following before forwarding a request:

| # | Requirement | Source | Current Coach edge fn? |
|---|---|---|---|
| 3.1 | Validate caller has a valid Supabase JWT (auth context not null) | AI spec §1.4 + §9b.4 | ❌ **Missing** — function accepts unauthenticated requests |
| 3.2 | Validate caller's `tier` from `profiles.tier` (when column exists, ORI-002.4) — Free tier MUST be rejected for Coach/NPC LLM calls | AI spec §9b.4 | ❌ **Missing** — tier column not yet added; no check |
| 3.3 | Rate-limit Coach to **≤30 calls per player per day** | AI spec §3.6 | ❌ **Missing** |
| 3.4 | Strip PII from payload via `stripPii()` before forwarding | This document §2 | ❌ **Missing** — no helper exists |
| 3.5 | Run model output through a moderation pass (regex + keyword filter at MVP; upgrade to OpenAI Moderation API or Anthropic constitutional check for v2) | AI spec §1.3 | ⚠️ **Partial** — 6-phrase regex `containsForbidden()` only; no fallback message system |
| 3.6 | On moderation fail, return a safe fallback (Coach: "Let me think about that differently…"; NPC: `staticQuipFor(npcId, seed)`), log the incident | AI spec §1.3 | ❌ **Missing** — current code returns `{ok: false}` instead of safe-fallback text |
| 3.7 | Log every call to `ai_proxy_audit` table (caller id, tier, payload digest, model used, tokens, moderation pass/fail, timestamp) | §2 enforcement | ❌ **Missing** — table not yet created |
| 3.8 | Append the disclaimer "This is a simulation. Not financial advice." on its own final line (Coach output) | This document §1 + AI spec §2.5 | ✅ Required by system prompt; not separately verified post-hoc |
| 3.9 | Enforce monthly per-player API spend cap (€0.50/month soft warning at 80%, hard cap at €0.60) | AI spec §9 open decision #6 | ❌ **Missing** |

> **⚠ Audit finding:** the current `coach` edge function (`orinoco-app/supabase/functions/coach/index.ts`) satisfies only 3.5 (partial) and 3.8. All other contracts are unmet. This is filed as a separate BLOCKER alert because ORI-002 covers some of these (tier check) but not all.

---

## 🔒 4. Tier model (Free vs Pro)

Source: AI spec §9b.

### Free tier ("Orinoco Starter")
- All 6 gameplay screens fully functional
- **No LLM Coach** — scripted-hints content from a JSON pool (~20 hand-authored variants cycled)
- **2 NPCs only** (Connie Conservative + Yannick YOLO) with **static quips** (`staticQuipFor()` from `npcs.js`), no Wall feed
- **Fixed trivia question bank** (~100 hand-authored questions)
- **English only**
- API cost to business: **€0 per Free user**

### Pro tier ("Orinoco NxG Pro")
- Full AI Coach (3 access points: floating bubble, contextual cards, dedicated 7th screen)
- All 6 AI NPCs with batched LLM commentary
- Wall feed (chronological NPC commentary)
- AI-generated trivia tailored to player level
- Coach memory across sessions
- Languages: EN + FR + DE + LB (ES added per Peter, see project memory)
- Priority support

### Tier check — single source of truth

- Stored in `public.profiles.tier text not null default 'free' check (tier in ('free','pro'))` (added by ORI-002.4)
- **Writeable only by service-role** (no client UPDATE policy on the `tier` column) — localStorage tampering cannot escalate
- Every AI-bearing Edge Function reads `tier` from the JWT-resolved profile row **server-side** before forwarding (see §3.2 above)
- Pricing recommendations (€7–9/mo family, ~€2/seat/mo classroom) are NOT in scope for code — they're product decisions

---

## 5. Localization (i18n)

Source: AI spec §6.1 + Peter's decision 2026-05-13 (project memory).

| Locale | IETF tag | UI chrome | Editorial copy | AI Coach output | Notes |
|---|---|---|---|---|---|
| English | `en` | ✅ default | ✅ | ✅ | |
| French | `fr` | ✅ | ❌ stubbed | ❌ Pro v2 | |
| German | `de` | ✅ | ❌ stubbed | ❌ Pro v2 | |
| Luxembourgish | `lb` | ✅ (Claude-translated) | ❌ stubbed | ❌ Pro v2 | **Needs native-speaker review pre-launch** |
| Spanish | `es` | ✅ | ❌ stubbed | ❌ Pro v2 | Added by Peter for international reach (not in AI spec) |

- Implementation: `i18next` + `react-i18next`. Locale files at `orinoco-app/src/i18n/locales/<tag>.json`.
- Persistence: `localStorage`, then mirrored to `profiles.language` (CHECK-constrained to the 5 tags above) per migration `20260513000000_profile_preferences.sql`.
- **Hard rule:** any new user-facing string must add a key to **all 5** locale JSONs before merging, then be read via `useTranslation()`. No bare strings in JSX for chrome surfaces.
- Editorial copy (coin descriptions, trivia, AI Coach text) is **EN-only at v1** even when chrome is localized.

---

## 6. Design tokens

The prototype (`orinoco-ecosystem.jsx`) defines a `T` object with the locked visual language. The Tailwind port must move these tokens into `tailwind.config.js theme.extend` **without changing values** (ADR-001 consequence: port, not redesign).

> **TBD** — orchestrator will populate this table after parsing the `T` object. Until then: read `orinoco-ecosystem.jsx` directly for any colour, spacing, radius, or font decision. **No worker session may introduce a hex literal or magic spacing value** — propose a token via `ALERTS.md` if you need one.

| Token group | Source key | Tailwind path | Notes |
|---|---|---|---|
| — | — | — | — |

---

## 7. Supabase schema (as of 2026-05-13)

EU region. All user-owned tables enforce RLS with `auth.uid()` ownership checks.

### Auth & profile
| Table | Purpose | RLS | Notes |
|---|---|---|---|
| `auth.users` | Supabase Auth managed | n/a | DO NOT modify directly |
| `public.profiles` | 1:1 extension of `auth.users`. Columns: `id, name, dob, parent_email, parent_consent_status, parent_consent_token, parent_consent_approved_at, level, xp, xp_next, balance, monthly_income, job, language('en'\|'fr'\|'de'\|'lb'\|'es'), timezone, email_summary_enabled, created_at, updated_at` | `SELECT/UPDATE own`; INSERT via trigger only | Trigger `on_auth_user_created` mirrors auth → profile. **Coming in ORI-002: `tier`, `tier_since`, `parental_consent_email_sent_at`** |

### Game state
| Table | Purpose | RLS | Notes |
|---|---|---|---|
| `public.funds` | Player-created funds. Columns: `id, user_id, name, jurisdiction, mode('balanced'\|'aggressive'), invested, value, created_at` | SELECT/INSERT/UPDATE/DELETE own | |
| `public.holdings` | Per-fund coin allocations. Columns: `id, fund_id, coin_id, allocation_pct(0-100), invested_amount, created_at` | Ownership via parent fund | |
| `public.transactions` | Money-flow log. Columns: `id, user_id, type('invest'\|'earn'\|'payout'), amount, source, fund_id, created_at` | SELECT/INSERT own | |
| `public.trivia_attempts` | Earn-screen trivia history. Columns: `id, user_id, question_id, correct, reward, xp, created_at` | SELECT/INSERT own | |
| `public.badges_earned` | Career-ladder badges. Columns: `id, user_id, badge_id, earned_at` (unique `user_id, badge_id`) | SELECT/INSERT own | |

### Public reference data
| Table | Purpose | RLS | Notes |
|---|---|---|---|
| `public.coin_market_cache` | Server-cached CoinGecko snapshot. Columns: `coin_id, price, change_24h, market_cap, updated_at` | SELECT all; no INSERT/UPDATE policy (service-role only) | |

### Functions / RPCs
| Function | Security | Callable by | Purpose |
|---|---|---|---|
| `public.handle_new_user()` | DEFINER, trigger-only | revoked from anon/auth/public (only fires as trigger) | Mirrors `auth.users` → `profiles` |
| `public.touch_updated_at()` | trigger | n/a | Keeps `profiles.updated_at` fresh |
| `public.grant_parental_consent(uuid)` | DEFINER, SQL function | anon + authenticated | Parent clicks email link → flips `parent_consent_status` to `approved` |

### Coming in ORI-002 (do not assume present)
- `public.events` (per-user analytics, insert-own RLS, no SELECT for authenticated)
- `public.parental_consent_audit` (service-role only — parent IP + UA at click)
- Views: `funnel_signup_v1`, `daily_active_users_v1`, `coach_usage_v1`
- `profiles.tier`, `profiles.tier_since`, `profiles.parental_consent_email_sent_at`

### Tracked migration history (`orinoco-app/supabase/migrations/`)
- `20260511000000_initial_schema.sql` — base tables + RLS
- `20260512000000_holding_price_at_purchase.sql` — adds `holdings.price_at_purchase`
- `20260513000000_profile_preferences.sql` — language / timezone / email_summary_enabled
- `20260513120000_harden_security_definer_functions.sql` — Supabase advisor remediation

---

## 8. Edge Function signatures

All functions deployed to Supabase Edge (Deno runtime). Origin currently permissive (`Access-Control-Allow-Origin: *`) — **tighten to app origin before launch** (tracked separately).

| Function | Method | Gateway JWT | In-function auth | Request | Response | Status |
|---|---|---|---|---|---|---|
| `coach` | `POST` | ✅ `verify_jwt: true` (gateway rejects anon) | ❌ Does not extract `userId` for downstream checks — ORI-020 (P1) | `{ fund: { name, mode, jurisdiction, jurisdictionLabel, playerLevel, ageBand, allocations[{coinId,symbol,chain,pct}], totalPct, stablePct, chainCount, maxPct } }` | `{ ok: true, text, usage: {...} }` on success; `{ ok: false, reason }` on degrade (200) | Deployed v1; **still fails contracts §3.2–§3.4, §3.6, §3.7, §3.9** |
| `delete-account` | `POST` | ✅ `verify_jwt: true` | ✅ Uses auth.admin on calling user | `{}` (acts on calling user) | `{ ok: boolean }` | Deployed v1 — GDPR right-to-erasure |
| `export-data` | `POST` | ✅ `verify_jwt: true` | ✅ Runs as user via JWT → RLS scopes rows | `{}` | `{ profile, funds, holdings, transactions, trivia_attempts, badges_earned }` (JSON) | Deployed v1 — GDPR data portability. **Must extend to include `events` once ORI-002.11 lands** |
| `send-parental-consent-email` | — | will be `verify_jwt: false` (parents have no account) | service-role | TBD | TBD | **Not yet implemented — ORI-002.1** |

**All deployed functions are at v1 (single deployment) in project `ahqsmleufyrrhoywsmqr`.** Cloud-state baseline established 2026-05-12 via orchestrator audit (`get_project`, `list_edge_functions`, `get_logs`, `get_advisors`). See ALR-007.

---

## 9. External services (locked)

| Service | Purpose | Tier / region / identifier | Credentials live in | Decided in |
|---|---|---|---|---|
| Supabase | Postgres + Auth + Edge Functions | Project **`ahqsmleufyrrhoywsmqr`** ("Orinoco Ecosystem"), region **`eu-west-1`**, status ACTIVE_HEALTHY (GDPR-compliant per ADR-002). Postgres 17.6. Org `rdxrbmwakzjroigatpjp`. Created 2026-05-11. | Service-role key in Supabase secrets; publishable (anon) key in `.env.local` (gitignored) and Netlify env vars | ADR-002, ADR-013 |
| Netlify | Frontend hosting (static Vite build) + env-var provisioning for the SPA | EU edge nodes | Netlify env vars (publishable Supabase key, public app URL); never service-role | ADR-013 |
| Anthropic Claude API | AI Coach (Haiku 4.5) | `claude-haiku-4-5-20251001` via Supabase Edge Function | Supabase secrets (`ANTHROPIC_API_KEY`) — never in client bundle | ADR-003; ADR-008 (override of AI spec's Sonnet 4 recommendation) |
| CoinGecko | Market data, top-20 coins | Free tier, client-side 60s poll, synthetic fallback | none (public) | ADR-004 |
| Email provider (parental consent) | Outbound transactional email | TBD — recommended: Resend (EU-friendly, good deliverability) | Supabase secrets | ORI-002.1 will fix the choice |

---

## 10. Cost & rate ceilings (AI layer)

Source: AI spec §3.6, §9 open decision #6, §11.

| Metric | Target | Hard cap | Enforcement point |
|---|---|---|---|
| Coach calls per player per day | n/a | **30** | Edge Function (per-user counter; missing) |
| NPC commentary cost per active Pro user per day | **< €0.02** | — | Trigger gating (day-end + market-event only) |
| API cost per active Pro user per month | **€0.50** soft warning at 80% | **€0.60** hard cap | Edge Function (per-user monthly counter; missing) |
| Coach response time | < 2s p95 | — | Monitoring (not yet wired) |
| NPC moderation pass rate | > 99.5% | — | Moderation layer + audit log |
| PII leaks to Anthropic | **0** | **0** | Proxy log audit (§2 above) |

---

## 11. Known contract gaps (audit findings — 2026-05-11)

Living list. The orchestrator reviews this section before triaging new backlog items so we don't lose track.

| # | Gap | Severity | Tracking |
|---|---|---|---|
| G-1 | Coach edge function doesn't extract `userId` from gateway-verified JWT (was: "no JWT auth"; downgraded 2026-05-12 — gateway has `verify_jwt: true`) | ~~block~~ warn | ALR-005 (downgraded), ORI-020 |
| G-2 | Coach edge function lacks tier check | block | ORI-002.4 |
| G-3 | No `stripPii()` helper anywhere; payload boundary unenforced | block | ALR-006, ORI-021 |
| G-4 | No rate-limit on Coach (30/day) | warn | ORI-017 |
| G-5 | No `ai_proxy_audit` table for PII / cost / moderation log | warn | ORI-004 (in scope) |
| G-6 | Moderation is 6-phrase regex; no safe-fallback text on flag | warn | ORI-004 (in scope) |
| G-7 | Monthly cost ceiling (€0.50 soft / €0.60 hard) unenforced | info | ORI-018 |
| G-8 | Design tokens still in prototype `T` object, not in `tailwind.config.js` | info | Existing port backlog item (un-IDed) |
| G-9 | `Access-Control-Allow-Origin: *` on edge functions | info | Tighten before public launch |
| G-10 | Editorial copy not localized (chrome only) | info | Out of scope v1 per AI spec §10 |
| G-11 | HaveIBeenPwned leaked-password protection disabled in Supabase Auth | warn | ORI-023 |
| G-12 | `grant_parental_consent` SECURITY DEFINER fn callable by anon + authenticated | info | **ACK'd intentional** — parents click email links without accounts; migration `20260513120000` documents acceptance |
