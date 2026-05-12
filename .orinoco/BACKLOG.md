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

### ORI-006 — AI NPC system (Track C: 6 deterministic rivals + LLM commentary)

- **Status:** TODO
- **Priority:** P1 (Pro tier feature; doesn't block MVP gameplay; required for AI spec §3 Capability 2)
- **Owner:** unclaimed
- **Branch:** `ori-006-npc-system` (when claimed)
- **Source:** promotes ALR-002 items 6–10
- **PRD ref:** —
- **AI spec ref:** §3 (NPCs), §7 (integration map), §11 (success criteria — moderation pass-rate)
- **Dependencies:** ORI-004 (moderation layer) — NPCs MUST pass through moderation before display
- **Tier:** Pro-only (Free shows 2 static NPCs from `npcs.js` `staticQuipFor`); enforced server-side per ADR-010
- **Scope note:** strategy functions are pure JS (deterministic given a seed) — Claude generates voice/commentary only, never the trades themselves. Per AI spec §3.1.

**Sub-items**

| Sub-ID | Title | Priority | Acceptance |
|--------|-------|----------|------------|
| ORI-006.1 | 6 deterministic NPC strategy functions in `src/services/npcStrategies.js` | P1 | One pure-JS fn per NPC id (`connie`, `yannick`, `tara`, `dieter`, `dana`, `chris`); given a market snapshot + prior portfolio + seed, returns new allocation; reproducible across runs |
| ORI-006.2 | NPC state slice in PlayerContext (per-NPC portfolio + cumulative sim P&L) | P1 | Game-day tick advances each NPC's portfolio; state persists to localStorage v1 (later: profiles table) |
| ORI-006.3 | Rivals widget on Dashboard (top-3 NPCs by week-to-date P&L) | P1 | Free tier shows 2 NPCs with static quips; Pro shows up to 3 with batched LLM quips |
| ORI-006.4 | Leaderboard tab on My Funds + Wall feed | P1 | Player + 6 NPCs ranked by sim P&L; Wall = chronological commentary feed; section on Dashboard first, graduates to its own screen later |
| ORI-006.5 | Batched NPC commentary edge function `npc-commentary` | P1 | Triggers: day-end, market shock >15%, rank change with player, notable player action; one batched API call per trigger with reacting NPCs; expects JSON array back; **every quip passes moderation** before display; falls back to `staticQuipFor` on failure |

---

## Open atomic items

| ID | Title | Screen / Area | Priority | Status | Source | PRD / AI-spec ref | Notes |
|----|-------|---------------|----------|--------|--------|-------------------|-------|
| ORI-003 | Wire Coach edge fn to use voiceBible / coachPersonas / npcs constants | `supabase/functions/coach/index.ts` | P0 | TODO | ALR-002 #3 | AI spec §1.2, §2.3 | Refactor inline `SYSTEM_PROMPT` → assembled via `buildCoachSystemPrompt({voiceBible, tone, verbosity})`. Tone + verbosity passed in from PlayerContext settings (depends on ORI-005). |
| ORI-004 | Build moderation layer + `ai_proxy_audit` table (ADR-012 mandate) | `supabase/functions/_shared/moderation.ts` (new) · new migration | P0 | TODO | ALR-002 #5 + ADR-012 + CONTRACTS §3.5/§3.6 | AI spec §1.3, §3.5 | MVP: regex/keyword filter seeded from `voiceBible.js` `FORBIDDEN_TERMS` + length cap. On flag → safe fallback text (Coach: "Let me think about that differently…"; NPC: `staticQuipFor`) **plus** insert row into `ai_proxy_audit`. v2 upgrade: OpenAI Moderation API. |
| ORI-005 | AI settings in PlayerContext + Settings screen wiring | `src/state/PlayerContext.jsx` · `src/pages/Settings.jsx` | P1 | TODO | ALR-002 #4 | AI spec §2.2, §6 | Persist `coachOn`, `floatingBubble`, `contextualPrompts`, `coachTone`, `coachVerbosity`, `npcsOn`, `trashTalkOn` to localStorage v1; mirror to `profiles` row (or new `profile_ai_preferences`) post-MVP. Coach toggles disabled in UI for Free tier. |
| ORI-007 | Reference AI requirements doc in `CLAUDE.md` canonical artifacts | root `CLAUDE.md` | P2 | TODO | ALR-002 #2 | — | Add `orinoco-ai-requirements-v1.docx` (+ `.md`) to the canonical-artifacts table so future sessions read it as a peer to the PRD. |
| ORI-008 | Free-tier scripted-hints content pool (~20 hand-authored variants) | `src/data/scriptedHints.json` (new) | P1 | TODO | ALR-002 #13 + ADR-010 | AI spec §9b.1 | Editorial work, likely Fabiola. Cycled on result screens (post-trade, post-fund-creation, post-trivia) for Free tier in place of LLM Coach. |
| ORI-009 | Persona generator CLI (Track D — dev utility) | `dev-tools/persona-generator/` (new) | P3 | TODO | ALR-002 #11 | AI spec §5 | Node CLI or single-page HTML. Inputs: age, country, financial-literacy level, motivation, optional archetype. Emits `personas/gen_<country>_<age>_<short>.md`. Independent of Tracks A/B/C. |
| ORI-010 | Test harness skeleton (Track D — dev utility) | `test-harness/` | P2 | REVIEW-PASSED | ALR-002 #12 + earn-owner branch | AI spec §4 | **Reviewed 2026-05-11 — approved for merge** (see CHANGELOG ORI-010 REVIEW entry). Awaiting Fabiola's merge call (Option A `--no-ff` recommended). MVP scope: persona loader, Playwright wrapper, Claude SDK wrapper, runner, seeder, reportWriter, 1 scenario, feedback rubric, synthetic-user migration. Flip to DONE when merge lands. |
| ORI-022 | Ship remaining 6 test-harness scenarios (AI spec §4.4) | `test-harness/scenarios/` | P3 | TODO | ORI-010 review followup F-1 | AI spec §4.4 | Six scenarios still needed: `lose_money_recover_or_quit`, `compete_to_top_3`, `earn_via_trivia_10min`, `career_progression_one_tier`, `change_coach_tone`, `trigger_npc_trash_talk`. Last one depends on NPC system landing (ORI-006). |
| ORI-023 | Enable Supabase Auth leaked-password protection (HaveIBeenPwned) | Supabase dashboard → Auth settings | P1 | TODO | Supabase security advisor (CONTRACTS gap G-11) | — | One-click toggle in Supabase dashboard Auth → Password security. Blocks passwords known to be in public breaches. Fabiola enables; orchestrator records the date in CHANGELOG when done. No code change. |
| ORI-024 | Cloud-state baseline document (operational reference) | `.orinoco/CONTRACTS.md` + a new short `OPERATIONS.md` (proposed) | P2 | TODO | ALR-007 followup | — | One-page snapshot: project ID, region, current edge-function versions + SHAs, applied migration list, Netlify deploy URL (when wired), secret rotation cadence. Updated each time `OPS:`-prefixed work lands. Keeps the cloud state auditable from `.orinoco/` without API calls. |
| ORI-011 | Daily €1,000 trivia-reward cap (PRD §6.6 acceptance) | `src/state/PlayerContext.jsx` · `src/pages/Earn.jsx` | P1 | TODO | ALR-001 #1 | PRD §6.6 | Cap derived from `history` (today's date); `grantTriviaReward` refuses payout once hit. UI shows remaining headroom + disables answer buttons when capped. |
| ORI-012 | Persist `earnedToday` + `streak` outside component state | `src/state/PlayerContext.jsx` · `src/pages/Earn.jsx` | P1 | TODO | ALR-001 #2 | PRD §6.6 | Move to PlayerContext (filter `history` to today). Streak derives from consecutive-day-played dates, not hardcoded `5`. Fixes the visible UX bug where counters reset on tab switch. |
| ORI-013 | Expand trivia question pool to ~50 questions across 5 difficulty tiers | `src/data/trivia.js` | P1 | TODO | ALR-001 #3 | PRD §6.6 (no repeat within 20 attempts) | Editorial work (likely Fabiola). Schema addition: each entry gains `difficulty: 1..5`. CONTRACTS update needed once schema confirmed. |
| ORI-014 | Fix "Earn Money" copy drift to policy-compliant title | `src/pages/Earn.jsx` · `orinoco-ecosystem.jsx` | P2 | TODO | ALR-001 #4 | CONTRACTS §1 | Suggested replacement: "Earn" or "Earn Rewards". Subtitle "earn cash and XP" borderline — `cash` is in-app currency so likely acceptable; copy review. |
| ORI-015 | Replace hardcoded hex inline styles with theme tokens | `src/pages/Earn.jsx` (lines 90–95) | P3 | TODO | ALR-001 #5 | CONTRACTS §6 | Drop inline `style={{ background: '#2ecc71', ... }}`; let existing Tailwind classes drive. Depends on tokens landing in `tailwind.config.js` (CONTRACTS §6 still TBD). |
| ORI-016 | Per-question history label uses stable id, not text | `src/pages/Earn.jsx` (line 30) | P3 | TODO | ALR-001 #6 | — | Switch `source: \`Trivia: ${shortQ(t.q)}\`` to `id` or short slug once questions have stable ids (depends on ORI-013). |
| ORI-017 | Rate-limit Coach Edge Function to 30 calls/player/day | `supabase/functions/coach/index.ts` · new migration for counter table | P1 | TODO | CONTRACTS §3.3 + AI spec §3.6 + gap G-4 | AI spec §3.6 | Per-user counter; reset on UTC midnight; on cap → return `{ ok: false, reason: 'Daily limit reached' }` (200) plus client-side disclosure. Depends on ORI-020 (JWT auth) for the userId. |
| ORI-018 | Monthly per-player API cost ceiling (€0.50 soft / €0.60 hard) | `supabase/functions/coach/index.ts` + future NPC fn · `ai_proxy_audit` aggregate | P1 | TODO | CONTRACTS §3.9 + AI spec §9 open decision #6 + gap G-7 | AI spec §11 | Sum `tokens × model_rate` per user per month from `ai_proxy_audit`; soft warning to Coach response at 80%; hard reject at 100%. Depends on ORI-004 (audit table) and ORI-020 (auth). |
| ORI-020 | Extract `userId` from gateway-verified JWT on Coach Edge Function (resolves ALR-005 WARN, gap G-1) | `supabase/functions/coach/index.ts` | ~~P0~~ P1 | TODO | ALR-005 + CONTRACTS §3.1 | — | **Scope revised 2026-05-12** — gateway already does JWT verification (`verify_jwt: true`); the function code needs to *read* `Authorization: Bearer <jwt>` and extract `auth.uid()` for the tier/rate/cost downstream checks. Still a precondition for ORI-002.4, ORI-017, ORI-018. Reject malformed JWT with 401. |
| ORI-021 | Implement `stripPii()` shared helper (resolves ALR-006 BLOCKER, gap G-3) | `supabase/functions/_shared/stripPii.ts` (new) · wire into Coach edge fn | P0 | TODO | ALR-006 + CONTRACTS §2 | AI spec §1.4 + §11 | Hard-coded blacklist matching CONTRACTS §2 (real name, email, address, school, parent info, IP, exact age, free-text fields). Unit-test every forbidden field gets dropped. Combine with `ai_proxy_audit` (ORI-004) so the strip is observable in production. |

> **Resolved (no backlog item needed):**
> - ALR-002 #1 (Sonnet vs Haiku reconciliation) → **ADR-008** locks Haiku 4.5 with explicit override and revisit clause.
> - ALR-001 collisions with ORI-002 (sub-items 2.7–2.9 touch `Earn.jsx`, `PlayerContext.jsx`) — mitigation: ORI-002 lands first; ORI-011..ORI-016 rebase on top.

> **Coming next (from CONTRACTS §11 audit, blocker-class):**
> - ORI-NNN: enforce JWT auth check on Coach edge function (G-1)
> - ORI-NNN: implement `stripPii()` shared helper (G-3)
> - Plus G-4..G-10 (rate limit, audit log, monthly cost cap, origin tightening) — to be filed as alerts then triaged.
