# Changelog

Append-only. **Newest at the top.** One entry per completed backlog item.

Format per entry:
```
## YYYY-MM-DD — ORI-NNN — <one-line summary>
- **Branch:** ori-NNN-short-slug
- **Commits:** <first-sha>..<last-sha>
- **Files:** <comma-separated>
- **PRD ref:** §X.Y
- **Session:** <session label>
- **Notes:** any caveats, follow-ups, deviations
```

---

## 2026-05-13 — ORI-TBD — Test-harness MVP (option B): seeder + runner + one scenario
- **Branch:** `ori-tbd-test-harness-mvp` (not merged — ready for review)
- **Commits:** `cf9a032`..`e57fbec` (8 commits, `git log --oneline ori-tbd-test-harness-mvp ^main`)
- **Files added:**
  - `orinoco-app/supabase/migrations/20260514000000_synthetic_user_flag.sql` — `profiles.synthetic` column + partial index for filtering real users
  - `personas/feedback_rubric.json` — shared 6-axis rubric (1–5) + output_contract used by Claude
  - `test-harness/scenarios/first_launch_to_first_fund.json` — the one scenario for (b)
  - `test-harness/package.json`, `.env.example`, `.gitignore`, `README.md` — separate Node 20+ ESM package
  - `test-harness/src/{browserDriver,claudeDriver,reportWriter,runPersonaScenario,cli}.mjs`
  - `test-harness/scripts/seedSyntheticUsers.mjs`
- **PRD ref:** PRD §13 (open questions on AI) + `orinoco-ai-requirements-v1.md` §4 (test harness) + §4.3 (persona schema) + §4.5 (report format)
- **Session:** earn-owner (Peter-redirected from Earn work for this milestone; pending orchestrator ORI promotion)
- **Notes:** Implements the (b) deliverable from the ALR-002/ALR-003 sequencing discussion. All inputs are data files — personas (delivered earlier), scenarios, rubric — and the runner is a pure `runPersonaScenario(personaId, scenarioId)` function, so scaling to (c) is a ~20-line cross-product orchestrator on top of the same runner with no changes to driver/runner/writer. Claude calls use Haiku 4.5 per resolved ADR-003 with `output_config.format` JSON schemas for both per-step decisions and end-of-run rubric. Seeder defaults to dry-run; refuses to run without `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, and refuses if URL contains "prod"/"production". Migration is additive; safe to roll to prod ahead of any seed run. No Supabase project has been touched. Branch ready for orchestrator review.

---

## 2026-05-11 — ORI-001 — Pre-coordination snapshot
- **Branch:** main (cutover snapshot, no feature branch — see protocol §2)
- **Commit:** `9887d12`
- **Files:** 44 changed (17 modified + 27 new); see commit body for full list
- **PRD ref:** n/a (capture commit; PRD compliance review queued as follow-up)
- **Session:** orchestrator
- **Author:** Fabiola Orihuela
- **Notes:** Captures parallel-session work done during scaffolding window so the audit trail starts honest from one cutover. Per-session attribution within is intentionally lost (option C, accepted trade). From the **next** commit forward, the protocol applies — feature branches, `SESSIONS.md` registration, `ALERTS.md` proposals for shared contracts.
- **Followups (orchestrator queue):** ADR-006 i18n · ADR-007 Settings-via-Header-avatar · ADR-008 Coach model lock (Haiku vs spec's Sonnet 4) · ADR-009 GDPR edge functions · populate `CONTRACTS.md` Supabase + design-token tables · seed `BACKLOG.md` · promote ALR-001 to ORI-NNN items.

---

## 2026-05-11 — ORI-000 — Initial scaffold of coordination layer
- **Branch:** main (root commit)
- **Commit:** `4c3f140`
- **Files:** `.gitignore`, `CLAUDE.md`, `.orinoco/PROTOCOL.md`, `.orinoco/BACKLOG.md`, `.orinoco/SESSIONS.md`, `.orinoco/CHANGELOG.md`, `.orinoco/DECISIONS.md`, `.orinoco/ALERTS.md`, `.orinoco/CONTRACTS.md` (+ 58 pre-existing project files captured by the root commit)
- **Session:** orchestrator
- **Author:** Fabiola Orihuela (global git identity set 2026-05-11)
- **Notes:** Git initialized at `Application Orinoco/` (option B — captures code + PRD + prototype together for audit). `.orinoco/` coordination directory created. Locked decisions migrated into ADR-001…ADR-005 from prior memory + this decision.
