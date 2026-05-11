# Project Orinoco — Session Coordination Protocol

**Owner:** the orchestrator session (the one Peter designated to run coordination).
**Audience:** every other Claude session spawned inside this working directory.
**Goal:** prevent collisions, keep traceability for audits, and keep PRD/prototype as the
single source of truth.

---

## 1. Files in this directory

| File | Purpose | Who writes |
|---|---|---|
| `PROTOCOL.md` | These rules | Orchestrator only |
| `BACKLOG.md` | Prioritized task list (ORI-NNN), with PRD refs and acceptance | Orchestrator only |
| `SESSIONS.md` | Live registry of which session is working on what right now | Every session |
| `CHANGELOG.md` | Append-only completion log, with commit SHAs | Every session, on finish |
| `DECISIONS.md` | Architecture decision records (ADR-NNN) | Orchestrator only |
| `ALERTS.md` | Conflicts, blockers, proposals to change locked artifacts | Anyone may append |
| `CONTRACTS.md` | Shared interfaces: Supabase schema, Edge Function signatures, design tokens, copy rules | Orchestrator only |

---

## 2. Session lifecycle (every worker session must follow)

### On start
1. Read `BACKLOG.md`, `SESSIONS.md`, `CONTRACTS.md`, and any OPEN items in `ALERTS.md`.
2. Read the PRD section listed in your backlog item's "PRD ref" column.
3. Read the prototype section if the backlog item touches UI.

### Claim work
4. Pick or be assigned a backlog item (status `TODO`).
5. Append a row to `SESSIONS.md` with: your session ID, the ORI-ID, branch name, files/screens, started-at timestamp.
6. Create a branch: `git checkout -b ori-NNN-short-slug` off `main`.

### Work
7. Commit small. Each commit message starts with the ORI-ID:
   `ORI-003: scaffold Coin Market layout`.
8. If you need a shared contract that doesn't exist (Supabase column, edge function signature, token), **stop** and append to `ALERTS.md` with prefix `PROPOSE:`. Do not invent it unilaterally.
9. If you hit a blocker, append to `ALERTS.md` with prefix `BLOCKER:` — don't silently work around it.

### Finish
10. Push the branch. Open a PR (or mark "ready for review" in `SESSIONS.md`).
11. Append a row to `CHANGELOG.md`: timestamp, ORI-ID, commit SHA range, files touched, one-line summary.
12. Remove your row from `SESSIONS.md`.

---

## 3. Hard rules

- **No direct commits to `main`.** Always feature-branch.
- **Worker sessions never edit `BACKLOG.md`, `CONTRACTS.md`, or `DECISIONS.md`.** Propose changes via `ALERTS.md` prefixed `PROPOSE:`; orchestrator promotes accepted proposals.
- **PRD is canonical** (`Orinoco_PRD_v0.2.docx`). **Prototype is the visual spec** (`orinoco-ecosystem.jsx`). When in conflict, PRD wins on behavior, prototype wins on look.
- **Edtech, not fintech.** No trading affordances. No buy/sell copy. Educational tone.
- **AI Coach output is always wrapped** with: *"This is a simulation. Not financial advice."*
- **Tailwind port = port, not redesign.** Tokens move from the prototype's `T` object to `tailwind.config.js`.
- **GDPR.** Age gate, parental consent under 16, EU hosting (Supabase EU region).

---

## 4. ID conventions

- Backlog items: `ORI-001`, `ORI-002`, …
- ADRs: `ADR-001`, `ADR-002`, …
- Alerts: `ALR-001`, `ALR-002`, …
- Branch names: `ori-NNN-short-slug` (lowercase, hyphens)
- Commit prefix: `ORI-NNN: <imperative summary>`
- Tag releases: `v0.MAJOR.MINOR` (start at v0.1.0 once first screen is wired)

---

## 5. What the orchestrator does for you

- Maintains `BACKLOG.md` from the PRD; assigns priorities and acceptance criteria.
- Watches `SESSIONS.md` for overlap and posts `ALR-NNN` warnings when two sessions touch the same files or screens.
- Promotes `PROPOSE:` items into `CONTRACTS.md` or `DECISIONS.md` after review.
- Maintains `CONTRACTS.md` so worker sessions never re-invent a schema or token.
- Reviews PRs against the PRD section listed in the backlog item.
- Cuts releases and tags.

---

## 6. Audit trail

Three independent records, by design:
1. **Git history** — what changed in code, when, by which session (commit `Author`/`Co-Authored-By`).
2. **`CHANGELOG.md`** — human-readable narrative of completed work, linked to commits.
3. **`DECISIONS.md`** — why the architecture is what it is, dated.

A regulator or school asking "did the code at launch match PRD v0.2 §6.2?" should be answerable by checking out the release tag and reading the three records above.
