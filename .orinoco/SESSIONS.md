# Live session registry

Worker sessions: **append a row before you start**, **remove it when you finish**.
Orchestrator monitors this file for collisions and posts `ALR-` warnings if two sessions claim overlapping files or screens.

**Status keys:** `CLAIMED` (just started) · `IN-PROGRESS` · `REVIEW` (PR open) · `BLOCKED`

| Session ID | ORI-ID | Branch | Files / Screens | Started (UTC) | Status | Notes |
|------------|--------|--------|-----------------|---------------|--------|-------|
| orchestrator | — | main | `.orinoco/*` | 2026-05-11 | IN-PROGRESS | Standing role — coordination, never edits `src/` |
| earn-owner (aka Developper2) | **ORI-010** | `ori-tbd-test-harness-mvp` | `test-harness/`, `personas/feedback_rubric.json`, `orinoco-app/supabase/migrations/20260514*` | 2026-05-13 | REVIEW-PASSED | Test-harness MVP — orchestrator review **approved** for merge (CHANGELOG 2026-05-11 ORI-010 entry). ORI-NNN assigned: **ORI-010**. ⚠ **Cloud state correction** (supersedes earlier "No Supabase project touched" note): this session did connect Supabase project `ahqsmleufyrrhoywsmqr` (eu-west-1) and apply the 4 tracked migrations + deploy `coach` / `delete-account` / `export-data` edge functions. Detail + orchestrator response in **ALR-007** (ACK, closed). Merge action queued — Fabiola's call. |
| Creation Application | ORI-002 | `ori-002-auth-and-supabase-wiring` | `supabase/migrations/2026051[5+]*.sql` · `supabase/functions/send-parental-consent-email/` (new) · `supabase/functions/coach/index.ts` (tier check) · `supabase/functions/export-data/index.ts` (events) · `src/state/AuthContext.jsx` · `src/state/PlayerContext.jsx` (track hooks) · `src/services/analytics.js` (new) · `src/data/eventTaxonomy.js` (new) · `src/App.jsx` (consent-gate routing) · `src/pages/auth/PendingConsent.jsx` (resend btn) | 2026-05-11 | CLAIMED | Epic ORI-002 — 11 sub-items from ALR-003 (auth gaps + tier + per-user analytics). Worker preparing branch + commits. **⚠ Collision risk** noted with future ALR-001 Earn-screen owner: shared files `PlayerContext.jsx`, `Earn.jsx`, `CoachModal.jsx`. Mitigation: land ORI-002 first; ALR-001 rebases on top. |
