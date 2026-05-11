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

## 2026-05-11 — ORI-000 — Initial scaffold of coordination layer
- **Branch:** main (bootstrap commit)
- **Files:** `.gitignore`, `CLAUDE.md`, `.orinoco/PROTOCOL.md`, `.orinoco/BACKLOG.md`, `.orinoco/SESSIONS.md`, `.orinoco/CHANGELOG.md`, `.orinoco/DECISIONS.md`, `.orinoco/ALERTS.md`, `.orinoco/CONTRACTS.md`
- **Session:** orchestrator
- **Notes:** Git initialized at `Application Orinoco/` (option B — captures code + PRD + prototype together for audit). `.orinoco/` coordination directory created. Locked decisions migrated into ADR-001…ADR-004 from prior memory.
