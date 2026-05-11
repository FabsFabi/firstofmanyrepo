# Orinoco personas

Source: `orinoco-ai-requirements-v1.md` §4 (test harness) and §5 (persona generator).

This directory holds two kinds of files, both describing fictional Orinoco users.

## 1. Test-harness personas (§4.3)

Eight JSON files used by the Playwright + Claude test harness to drive synthetic playthroughs of the app. Each file conforms to `_schema.json`:

```jsonc
{
  "id": "curious_12",          // matches filename (snake_case)
  "name": "Léa",
  "age": 12,
  "country": "LU",             // ISO code; harness uses this for locale/age-gate paths
  "background": "...",         // 2–4 sentences, no PII, culturally grounded
  "goals_in_session": ["..."], // what they want from a 15-min play
  "behavioral_tendencies": ["..."], // how they navigate UIs
  "breaking_points": ["..."],  // what makes them quit
  "voice_sample": "..."        // one in-character line for the harness narrator
}
```

The eight v1 personas:

| File | Profile | Primary signal |
|---|---|---|
| `curious_12.json` | 12yo, Roblox native, never invested | Coach engagement, jargon tolerance |
| `competitive_15.json` | 15yo gamer, leaderboard-driven | Time-to-leaderboard, risk appetite |
| `cautious_14.json` | 14yo, math-oriented, reads everything | Tooltip coverage, copy clarity |
| `impatient_13.json` | 13yo, low attention span | Onboarding length, modal friction |
| `social_16.json` | 16yo, social-media native | Social affordances (or lack of) |
| `parent_observer.json` | Adult, 40s, watching with their kid | Safety messaging, parental controls |
| `teacher_pilot.json` | Lycée teacher, classroom pilot | Assignment / class features |
| `regulator_minded.json` | EU-compliance professional | Disclaimers, GDPR-K cues |

The harness reads these, walks the persona through the seven scenarios in §4.4, and produces a per-run Markdown report (§4.5).

## 2. Generated personas (§5)

The persona-generator dev utility (§5) produces Markdown files in this directory with a different shape: bio, daily routine, money relationship, draw-to-Orinoco, would-quit-if, would-recommend-if, three sample quotes. Filename convention: `gen_<country>_<age>_<short>.md`.

To promote a generated persona to the test-harness library, add the JSON fields above and rename to `<id>.json`.

## Notes for harness authors

- **No PII.** Names are first-name-only and fictional. No emails, addresses, or schools by name.
- **Luxembourg context.** Names lean Lëtzebuergesch / French / German / Portuguese to mirror real Luxembourg demographics. School levels use the Luxembourg system (6e, 4e, 1e).
- **Goals are concrete and short-horizon.** Each persona's `goals_in_session` is what they'd try in one 15-minute play, not lifetime aspirations.
- **Breaking points drive the harness scoring.** If a run hits a breaking point, log it as a friction event in the report.

## Promotion path

Generated personas (Markdown) → triaged by Fabiola/Peter → if useful for regression tests, enriched with the JSON fields and added to the harness library.
