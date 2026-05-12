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

## 2026-05-12 — ORI-010 — DONE: test-harness MVP merged into main
- **Branch:** `ori-tbd-test-harness-mvp` → merged via no-ff merge commit
- **Merge commit:** `cab34e2` (parents `76e98e1` + `9913639`)
- **Files:** 1,506 insertions across 14 files — `test-harness/*`, `personas/feedback_rubric.json`, `orinoco-app/supabase/migrations/20260514000000_synthetic_user_flag.sql`. Conflict resolution on `.orinoco/CHANGELOG.md` + `.orinoco/SESSIONS.md` per the option-A path recommended in the review.
- **Session:** earn-owner (originator) → merged by orchestrator turn (acting as Fabiola Orihuela)
- **PRD ref:** AI spec §4 (synthetic test users / dev harness)
- **ADR ref:** ADR-011 (Track D — independent)
- **Notes:** Closes ORI-010. Remaining 6 scenarios (from AI spec §4.4) tracked separately as ORI-022 (P3). Cloud-state corrections from this session captured in ALR-007 (RESOLVED).

---

## 2026-05-12 — Orchestrator coordination — ORI-000.5 numbering collision (informational)

Two distinct orchestrator-coordination commits both used the label `ORI-000.5`:
- `76e98e1` — *"orchestrator snapshot — Coach prompt rewrite, god-mode URL toggle, DB hardening migration"* (concurrent orchestrator turn; landed code changes)
- `4f71437` — *"link with Developper2 — ACK ALR-007, downgrade ALR-005, ADR-013"* (this orchestrator turn; coordination-file changes)

Both are legitimate orchestrator-coordination commits with disjoint file scope (one touched application code; the other touched only `.orinoco/`). The collision arose from concurrent orchestrator activity without a single counter. **Going forward:** orchestrator commits should use a monotonically-increasing label across all orchestrator turns (next coordination commit would be `ORI-000.6`). Numbering collisions are documented here rather than rewritten in history.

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

## 2026-05-11 — ORI-010 — REVIEW: test-harness MVP (passed orchestrator audit, awaiting merge)
- **Branch:** `ori-tbd-test-harness-mvp` (10 ORI-TBD commits + 1 misplaced ORI-002 + 1 revert)
- **Reviewer:** orchestrator
- **Work session (originator):** earn-owner
- **PRD ref:** n/a — AI spec §4 (synthetic test users / dev harness)
- **ADR ref:** ADR-011 (Track D: dev tools, independent)
- **Files reviewed (1,507 insertions, 15 files):** `test-harness/{package.json, README.md, .env.example, .gitignore}`, `test-harness/scripts/seedSyntheticUsers.mjs`, `test-harness/src/{browserDriver.mjs, claudeDriver.mjs, cli.mjs, reportWriter.mjs, runPersonaScenario.mjs}`, `test-harness/scenarios/first_launch_to_first_fund.json`, `personas/feedback_rubric.json`, `orinoco-app/supabase/migrations/20260514000000_synthetic_user_flag.sql`, plus this branch's edits to `.orinoco/SESSIONS.md` (+1 line) and `.orinoco/CHANGELOG.md` (+16 lines).

### Verdict: ✅ Approved for merge

Strong delivery on AI spec §4 MVP scope. Architecture is the right shape for scaling to 8×7 = 56 runs without rewrite — the runner is a pure function `runPersonaScenario(personaId, scenarioId) → RunRecord`; personas, scenarios, and the rubric are data.

### What passes

| Area | Finding |
|---|---|
| **CONTRACTS §2 GDPR-K** | ✅ Synthetic personas — no real PII anywhere. Email pattern uses `.test` TLD (RFC 6761, doesn't resolve). The `claudeDriver` sends `snapshot.visibleTextSummary` + `snapshot.interactables` of the *synthetic* user's session only — no path to real-user data. |
| **ADR-008 model lock** | ✅ `claudeDriver` defaults to `claude-haiku-4-5-20251001` (env-overridable via `ANTHROPIC_MODEL`). Header comment explicitly cites ADR-003 / the Sonnet-4-vs-Haiku decision. |
| **Migration safety** | ✅ `20260514000000_synthetic_user_flag.sql` is additive, default false, partial index on real-users, comment documents the analytics-filter requirement. Safe to apply to prod ahead of synthetic users existing. README explicitly says "apply to STAGING first, then prod." |
| **Service-role isolation** | ✅ Seeder requires `SUPABASE_SERVICE_ROLE_KEY` from `.env` (gitignored); creds written to `.harness-credentials/` (gitignored). |
| **Operational safety** | ✅ Seeder dry-runs by default; `--apply` required; idempotent (matches by email). README warns explicitly: "never point at a project that has real-user data." |
| **Structured output** | ✅ `output_config: { format: { type: 'json_schema', schema: ACTION_SCHEMA } }` — typed object back, no regex parsing. |
| **Caching** | ✅ `cache_control: { type: 'ephemeral' }` on system prompt. Noted that Haiku 4.5's 4096-token minimum may silently no-op for short prompts; acceptable. |
| **ADR-011 Track D independence** | ✅ Touches no production application code (only adds a profile column + the harness package). Cannot block Tracks A/B/C. |

### What's partial / followups

| # | Item | Severity |
|---|---|---|
| F-1 | Only **1 of 7 scenarios** delivered (`first_launch_to_first_fund.json`). AI spec §4.4 specifies seven. README explicitly acknowledges this as "v1; (c) adds 6 more". → **New backlog item ORI-022** to ship the remaining six. | warn |
| F-2 | No unit tests on the harness itself (acceptable for dev tooling MVP; protocol does not require for Track D). → No action. | info |
| F-3 | Branch's internal CHANGELOG / SESSIONS edits reference `ORI-TBD`; the formal ID `ORI-010` is now assigned. → Cosmetic only; the merge commit message will tie them. | info |
| F-4 | Misplaced commit pair (`e3fbdd1` + `9913639`) from ALR-004 still in branch history. → **Recommend KEEP** for audit honesty (ALR-004 is the permanent record; the pair is its evidence). | info |

### Merge action — your call

Two options for landing this branch on `main`:

- **Option A (recommended):** `git checkout main && git merge --no-ff ori-tbd-test-harness-mvp`. Creates an explicit merge commit. Expect conflicts on `.orinoco/SESSIONS.md` and `.orinoco/CHANGELOG.md` (both branches added lines). Orchestrator resolves: keep main's lines, append harness's lines in date order. Preserves per-commit history of the 10 ORI-TBD commits + the misplaced/revert pair.
- **Option B:** `git merge --squash` — collapses to a single commit. Loses per-commit attribution for the harness work. Smaller `git log`. Not recommended given the audit framing.

After merge: append ORI-010 completion entry to CHANGELOG (separate from this REVIEW entry), flip BACKLOG ORI-010 REVIEW → DONE, remove earn-owner row from SESSIONS, tag the merge commit if cutting a milestone release.

---

## 2026-05-11 — ORI-002 — Epic opened: auth completion + tier-gate + per-user analytics
- **Branch:** main (orchestrator coordination commit)
- **Commit:** `f395f29`
- **Files:** `.orinoco/BACKLOG.md`, `.orinoco/ALERTS.md`, `.orinoco/SESSIONS.md`
- **PRD ref:** §11 (GDPR + age gate); §9b (Pro/Free split) · AI spec §6 (GDPR-K), §9b (tier enforcement)
- **Session:** orchestrator
- **Author:** Fabiola Orihuela
- **Notes:** Promoted ALR-003 (filed by `earn-owner` 2026-05-11) into ORI-002 epic with 11 sub-items (ORI-002.1..ORI-002.11). Assigned to session `Creation Application` on branch `ori-002-auth-and-supabase-wiring`. Sub-item completion entries will be added by the worker as each sub-item lands.
- **⚠ Recovery from process error:** the epic-open commit originally landed on `ori-tbd-test-harness-mvp` (earn-owner's REVIEW branch) as `e3fbdd1` because the orchestrator did not verify branch before commit. Recovery: cherry-picked to main as `f395f29` (with one trivial SESSIONS.md merge resolution — both worker rows kept); reverted on harness branch as `9913639` to keep audit trail honest. No work lost. See ALR-004 (self-reported, RESOLVED).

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
