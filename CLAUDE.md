# Project Orinoco

Edtech crypto-fund simulation, Luxembourg launch, ages 10–18.
**Commercial:** Orinoco · **Internal:** Project Arcade · **Tagline:** "Build your first fund."
**Stack:** React 18 + Vite + Tailwind PWA · **Backend:** Supabase · **AI Coach:** Anthropic Claude Haiku 4.5.

## Before doing anything in this repo

This is a **multi-session project**. Read `.orinoco/PROTOCOL.md` first — it defines how
sessions coordinate so two Claudes don't collide on the same file.

Quick reference of `.orinoco/` files:

| File | Read it to learn | Write it when |
|---|---|---|
| `PROTOCOL.md` | The rules below in full | Never (orchestrator owns it) |
| `BACKLOG.md` | What to work on, with PRD refs | Never (orchestrator owns it) |
| `SESSIONS.md` | Who's touching what right now | You start or finish a task |
| `CONTRACTS.md` | Schemas, signatures, design tokens | Never (propose via ALERTS.md) |
| `DECISIONS.md` | Locked architecture decisions | Never (propose new ADRs via ALERTS.md) |
| `CHANGELOG.md` | What shipped and when | You finish a task |
| `ALERTS.md` | Open blockers, conflicts, proposals | You hit a blocker or want to propose a change |

## Canonical artifacts

- **PRD:** [Orinoco_PRD_v0.2.docx](Orinoco_PRD_v0.2.docx) — v0.2, May 2026, "Prototype approved — moving to buildable spec". Canonical for gameplay, screens, compliance.
- **AI Capabilities spec:** [orinoco-ai-requirements-v1.md](orinoco-ai-requirements-v1.md) (also as `.docx`) — peer to the PRD, canonical for the four AI capabilities (Coach, NPCs, synthetic test users, persona generator), the GDPR-K data contract, the Free/Pro tier model, moderation, and cost ceilings. **Model recommendation overridden by ADR-008.**
- **Prototype (visual spec):** [orinoco-ecosystem.jsx](orinoco-ecosystem.jsx) — single-file React component, mock data, all 6 MVP screens. Authoritative for visual decisions; design tokens move to `tailwind.config.js theme.extend` without value changes.
- **App target:** [orinoco-app/](orinoco-app/) — React + Vite build

## Non-negotiables (apply to every commit)

- **Edtech, not fintech.** No custody, no payment rails, no real money.
- **Funds-not-bets.** No trading affordances on the Market screen. No buy/sell copy.
  Use "allocate", "rebalance", "simulate".
- **AI Coach output is always wrapped** with: *"This is a simulation. Not financial advice."*
- **Tailwind port preserves the prototype look exactly** — it is not a redesign.
  Design tokens (the `T` object in the prototype) move to `tailwind.config.js theme.extend`.
- **GDPR compliance.** EU-hosted, age gate, parental consent under 16.
- **Educational tone.** No recommendations, no rankings, no FOMO copy.

## Working agreement

- Branch per backlog item: `ori-NNN-short-slug` off `main`.
- Commit prefix: `ORI-NNN: <imperative summary>`.
- Small commits. No direct commits to `main`.
- Never edit `.orinoco/BACKLOG.md`, `.orinoco/CONTRACTS.md`, or `.orinoco/DECISIONS.md` from a worker session — propose changes in `.orinoco/ALERTS.md` with prefix `PROPOSE:`.
