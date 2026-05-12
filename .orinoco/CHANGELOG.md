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
