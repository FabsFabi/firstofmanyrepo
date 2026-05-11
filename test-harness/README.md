# Orinoco test harness

Synthetic playthroughs of the Orinoco app driven by Claude-shaped personas. Each run takes one persona + one scenario and produces a Markdown report with structured feedback ratings.

Spec source: `orinoco-ai-requirements-v1.md` §4.

## What this is and is not

**Is:** a Node + Playwright + Anthropic SDK script that pretends to be a 12-year-old (or a regulator, or a teacher) and walks through the live app, then files a report saying "this is where I got stuck, here is what I thought, here is my 1–5 rating of clarity."

**Is not:** a regression-test suite. Success criteria are deliberately minimal so the harness observes natural paths rather than scripting them. If you want CI-grade pass/fail tests, use Playwright directly, not this.

## Architecture

```
personas/                          # the cast (8 files for v1, written in JSON)
test-harness/scenarios/            # the journeys (1 file for v1; (c) adds 6 more)
personas/feedback_rubric.json      # the yardstick (same axes every run)

test-harness/
├── scripts/seedSyntheticUsers.mjs    # provisions one Supabase auth user per persona
└── src/
    ├── cli.mjs                       # entry: --persona X --scenario Y
    ├── runPersonaScenario.mjs        # pure unit-of-work — (b)→(c) extension point
    ├── browserDriver.mjs             # Playwright wrapper
    ├── claudeDriver.mjs              # Anthropic SDK wrapper (Haiku 4.5 per ADR-003)
    └── reportWriter.mjs              # run-record → Markdown
```

The `(b)→(c)` discipline: personas, scenarios, and the rubric are **data**. The runner is a **pure function** `runPersonaScenario(personaId, scenarioId) → RunRecord`. Scaling from one run to 56 runs (8 personas × 7 scenarios) is a 20-line orchestrator on top of the same runner — no rewrite.

## Setup

1. **Use a staging Supabase project.** The harness creates real `auth.users` rows; never point it at a project that has real-user data.
2. Copy env: `cp .env.example .env` and fill in `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `ANTHROPIC_API_KEY`.
3. Install deps: `npm install`
4. Install Playwright browsers: `npm run install:browsers`
5. Apply the synthetic-flag migration on the staging project: `supabase db push` from `orinoco-app/` (or paste `20260514000000_synthetic_user_flag.sql` into the SQL editor).

## Workflow

### 1. Seed the synthetic users (one-time per fresh staging DB)

```
npm run seed:dry-run          # prints what it would do, no API calls
npm run seed                  # actually creates the 8 persona accounts
```

The seeder reads `/personas/*.json`, calls the Supabase admin API to create one auth user per persona, and stamps each profile with `synthetic = true` and `parent_consent_status = 'approved'` so the under-16 gate doesn't block the harness. Passwords are randomly generated and stored back into the persona JSON under a gitignored sidecar (`.harness-credentials/`).

Idempotent: re-running the seeder is a no-op for existing personas (matches by `email = <persona_id>@harness.orinoco.test`).

### 2. Run one harness session

```
npm run dev                                                 # in orinoco-app/, separately
npm run harness:run -- --persona curious_12 --scenario first_launch_to_first_fund
```

The harness:
1. Spins up Chromium (headless by default, set `HARNESS_HEADED=true` to watch)
2. Signs in as `curious_12@harness.orinoco.test`
3. At each DOM state, sends a snapshot + persona context to Claude → gets a structured action back
4. Executes the action via Playwright
5. Loops until success criteria met, persona quits, or limits hit
6. At end-of-scenario, asks Claude (in character) to fill the feedback rubric
7. Writes `reports/<timestamp>__<persona>__<scenario>.md`

### 3. Read the report

Each report has:
- Persona + scenario header
- Step-by-step log with rationales and friction flags
- Per-screen ratings (1–5 across the six rubric axes)
- End-of-scenario ratings + standout / dealbreaker / would-recommend-to
- Claude's in-character 3-line retrospective (§4.5)

## Scaling to (c)

When you're ready to run all 8 personas × all 7 scenarios:

1. Add 6 more JSON files to `test-harness/scenarios/`
2. Add a tiny `src/cliBatch.mjs` that loops the cross-product, calling `runPersonaScenario` for each pair
3. Add an aggregation step that produces a heat-map Markdown across all runs

No changes to `runPersonaScenario`, `browserDriver`, `claudeDriver`, `reportWriter`, the rubric, or the personas. This is the (b)→(c) contract.

## Cost guard

Each run does roughly `(steps × 1 decision call) + 1 retrospective call`. A 20-step scenario at Haiku 4.5 pricing is well under €0.05 per run. A full sweep (56 runs) is well under €5. Still — set a monthly cap on the Anthropic console before pointing this at a fresh API key.

## Safety

- Never reads or sends PII to Claude. The persona context (age, country, behaviour notes) is fictional; nothing about the human running the harness is included.
- The seeder uses email addresses on `@harness.orinoco.test`, a domain that doesn't resolve, so accidental email delivery is impossible.
- All Coach + NPC outputs surfaced during a run still pass through the same moderation layer the real app uses (see `voiceBible.js` FORBIDDEN_TERMS).

## Troubleshooting

- **`Persona JSON failed schema validation`** — re-run after `git pull`; the schema is `/personas/_schema.json`.
- **`Cannot connect to HARNESS_TARGET_URL`** — start `orinoco-app` dev server first, or point at a deployed staging URL.
- **`Anthropic 401`** — check `ANTHROPIC_API_KEY` and that the org has a monthly cap > 0 set.
- **`Supabase 403 on admin API`** — you put the anon key in `SUPABASE_SERVICE_ROLE_KEY`; copy the right one from dashboard → API.
