# Live session registry

Worker sessions: **append a row before you start**, **remove it when you finish**.
Orchestrator monitors this file for collisions and posts `ALR-` warnings if two sessions claim overlapping files or screens.

**Status keys:** `CLAIMED` (just started) · `IN-PROGRESS` · `REVIEW` (PR open) · `BLOCKED`

| Session ID | ORI-ID | Branch | Files / Screens | Started (UTC) | Status | Notes |
|------------|--------|--------|-----------------|---------------|--------|-------|
| orchestrator | — | main | `.orinoco/*` | 2026-05-11 | IN-PROGRESS | Standing role — coordination, never edits `src/` |
| earn-owner | ORI-TBD | `ori-tbd-test-harness-mvp` | `test-harness/`, `personas/feedback_rubric.json`, `orinoco-app/supabase/migrations/20260514*` | 2026-05-13 | REVIEW | Test-harness MVP (option B) ready for orchestrator review. Branch pushed-locally, 8 commits ahead of main. No Supabase project touched. See CHANGELOG entry 2026-05-13. |
