# Orinoco Backlog

**Status keys:** `TODO` · `IN-PROGRESS` · `BLOCKED` · `REVIEW` · `DONE`
**Priority keys:** `P0` (blocking MVP) · `P1` (MVP must-have) · `P2` (MVP nice-to-have) · `P3` (post-MVP)

**Owner = orchestrator only.** Worker sessions claim items by editing `SESSIONS.md`, not this file.
**Epic convention:** a worker may claim a parent ORI-NNN and land sub-items incrementally on the same branch, referencing sub-IDs (e.g. `ORI-002.3`) in commit bodies. Each sub-item gets its own CHANGELOG row when landed.

---

## Open epics

### ORI-002 — Auth completion + tier-gate + per-user analytics foundation

- **Status:** IN-PROGRESS
- **Priority:** P0 (blocks real user signup, two-tier business model, "follow users" observability)
- **Owner:** session `Creation Application` — claimed 2026-05-11
- **Branch:** `ori-002-auth-and-supabase-wiring`
- **Source:** promotes `ALERTS.md` ALR-003 (filed 2026-05-11 by `earn-owner`)
- **PRD ref:** §11 (GDPR + age gate) · §9b (Pro/Free split)
- **AI spec ref:** §9b (tier enforcement at backend proxy) · §6 (GDPR-K data privacy)
- **Scope note:** intentionally bundled into one epic to match the worker's proposed single-branch workflow. Sub-items are independently mergeable; per-sub-item completion goes in CHANGELOG as the worker lands them.
- **⚠ Collision warning:** sub-items 2.7–2.9 (analytics hooks) touch `src/state/PlayerContext.jsx`, `src/pages/Earn.jsx`, `src/components/CoachModal.jsx` — same files as queued ALR-001 Earn-screen items. Either sequence ORI-002 to land first and rebase ALR-001 on top, or split the analytics hook PR per surface.

**Sub-items — Track A: close auth gaps**

| Sub-ID | Title | Priority | Acceptance |
|--------|-------|----------|------------|
| ORI-002.1 | Wire parental-consent email send (new edge fn `send-parental-consent-email` + `parental_consent_email_sent_at` column) | P0 | Signup as 13yo → parent receives email within 60s → token-link click → `parent_consent_status` flips to `approved` → child can sign in |
| ORI-002.2 | Lock `dob` and `parent_email` after first non-null save (trigger or column policy) | P0 | UPDATE on own `dob` after non-null returns Postgres error; test fixture in migration |
| ORI-002.3 | Verify consent gate in `App.jsx` routing covers every non-auth screen | P0 | While `parent_consent_status='pending'`, all non-auth routes redirect to `PendingConsent.jsx`; Playwright fixture |
| ORI-002.5 | Consent audit trail (`parental_consent_audit` table — parent IP + UA at click; service-role-only RLS) | P1 | Table exists; RPC inserts row on each consent event; CSSF/CNPD-defensible record |
| ORI-002.6 | Resend parental consent button on `PendingConsent.jsx` (rate-limited server-side) | P2 | 1 send / 10 min, 5 / day cap; button hidden when last send <10 min ago |

**Sub-item — tier-gate**

| Sub-ID | Title | Priority | Acceptance |
|--------|-------|----------|------------|
| ORI-002.4 | Add `tier` (`'free' \| 'pro'`, default `'free'`) + `tier_since` columns; no client-side UPDATE policy (service-role only); Coach edge function reads tier before any LLM call | P1 | Free user calling `coach` Edge Function gets scripted hint, not LLM response; Pro user gets LLM; localStorage tampering cannot escalate tier |

**Sub-items — Track B: per-user analytics ("follow the users")**

| Sub-ID | Title | Priority | Acceptance |
|--------|-------|----------|------------|
| ORI-002.7 | `events` table + RLS (insert-own; **no SELECT** for authenticated; service-role read only) | P0 | Schema lands with `(user_id, ts desc)` and `(event_type, ts desc)` indexes; authenticated user cannot SELECT any events; PII payload guardrail documented via `comment on column` |
| ORI-002.8 | Event taxonomy v1 in `src/data/eventTaxonomy.js` (~25 event types across Lifecycle / Gameplay / Engagement / AI / Commercial) with PII guard flags | P0 | `track()` rejects unknown types and PII-flagged payload keys |
| ORI-002.9 | Client analytics helper `src/services/analytics.js` (in-mem buffer; flush on `visibilitychange='hidden'` + every 10s; batched INSERT) + key-surface hooks | P0 | Events fire on `signup_started`, `fund_created`, `trivia_attempted`, `coach_invoked` (etc.); MOCK_MODE no-ops; no PII ever sent |
| ORI-002.10 | Aggregation SQL views — `funnel_signup_v1`, `daily_active_users_v1`, `coach_usage_v1` (service-role readable only) | P1 | All three views exist; sample query from Supabase SQL editor returns sensible numbers against seeded dev data |
| ORI-002.11 | Privacy-policy in-app text + extend `export-data` edge fn to include user's events array | P1 | About/Privacy text enumerates event categories + retention window; export JSON includes `events: [...]`; CSSF-style "show me what you collect about my child" answerable mechanically |

**Explicitly NOT in ORI-002 (deferred to other items when raised):**
- Settings localStorage → profiles migration (ALR-002 sub-item 4)
- Coach edge function content beyond the tier check (ALR-002 sub-item 3)
- Moderation layer (ALR-002 sub-item 5)
- Real-time admin dashboard — overkill for v1; SQL views suffice

---

## Open atomic items

| ID | Title | Screen / Area | Priority | Status | PRD ref | Notes |
|----|-------|---------------|----------|--------|---------|-------|
| —  | —     | —             | —        | —      | —       | —     |

> Atomic items not yet seeded. ALR-001 (6 Earn-screen items) and ALR-002 (13 AI-layer items including moderation, NPC strategies, tier-aware Coach, persona generator) queued for triage.
> Sequencing recommendation pending Fabiola's go-ahead: ADR sweep 006–012 → CONTRACTS.md population → atomic-item seed.
