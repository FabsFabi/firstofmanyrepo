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
