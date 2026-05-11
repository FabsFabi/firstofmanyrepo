# Orinoco — AI Capabilities Requirements v1

**Project:** Orinoco NxG / Code name: Project Arcade
**Document purpose:** Specification to extend the existing 6-screen React prototype (`microcrypto-ecosystem.jsx`) with four AI capabilities, all powered by the Anthropic API.
**Scope:** All four capabilities built in parallel. One API integration, four configurations.

---

## 0. The four capabilities at a glance

| # | Capability | Where it lives | Who sees it | Latency profile |
|---|---|---|---|---|
| 1 | **AI Coach** | In-product (3 access points) | The player | Synchronous (<2s) |
| 2 | **AI NPCs** (rival fund managers) | In-product (leaderboard + feed) | The player | Async / batched |
| 3 | **Synthetic test users** | Dev harness (not in app) | Fabiola / dev team | Batched / overnight |
| 4 | **Persona generator** | Dev utility (not in app) | Fabiola / Peter | One-off |

Capabilities 1 and 2 ship inside the React app. Capabilities 3 and 4 are separate Node scripts that hit the same API. No conflict between them; they share the foundation in §1.

---

## 1. Shared foundation (build this first, used by all four)

### 1.1 API integration
- Endpoint: `https://api.anthropic.com/v1/messages`
- Model: `claude-sonnet-4-20250514` (good balance of cost/quality for in-product use; can upgrade Coach to Opus later if needed)
- Max tokens: 1000 default, override per use case
- For the React app: never expose the API key in client code. Route all calls through a thin backend proxy (Vercel function, Cloudflare Worker, or similar) that holds the key and adds rate limiting per user.

### 1.2 Voice bible
A shared system prompt prefix used by Coach and NPCs (test users and persona generator don't need it). Stored as a constant.

```
You are part of Orinoco NxG, a crypto fund simulation platform for players
aged 10–17. This is a learning environment with no real money at stake.

Voice principles:
- Plain language, no jargon without explanation
- Treat the player as smart and capable
- Curiosity over caution; teach by asking, not lecturing
- Never moralize about money, success, or failure
- Luxembourg/EU cultural context (metric, EUR, GDPR-aware)

Hard rules:
- Never provide real financial advice. All discussion is about the simulation.
- Never use language inappropriate for a 10-year-old.
- Never reference real ongoing political events, religion, or personal identity.
- If a player appears distressed about real-world money/family, suggest they
  talk to a trusted adult and exit the topic.
```

Each capability adds its own role-specific prompt on top of this.

### 1.3 Safety / moderation layer
- All AI outputs that will be shown to a player pass through a pre-display moderation check before rendering.
- Implementation options (pick one in build): OpenAI Moderation API (free), Anthropic constitutional check (prompt-based), or a regex+keyword filter as MVP fallback.
- If moderation flags an output, swap with a safe fallback message ("Let me think about that differently...") and log the incident.

### 1.4 Data privacy (GDPR-K, EU minors)
- The platform serves minors in the EU. Assume strictest interpretation of GDPR + national equivalents (Luxembourg, France, Germany).
- **Never send to the Anthropic API:** real name, email, address, school, parent info, IP, exact age, or any free-text the player types about themselves outside the simulation.
- **Safe to send:** game state (portfolio, trades, level, XP, fund composition), simulated market data, the player's in-game pseudonym.
- Add a parental consent screen on first launch + a clear "AI features can be turned off" pathway.

---

## 2. Capability 1 — AI Coach

### 2.1 Three access points (all three ship; user controls in settings)

**A. Floating bubble** (default: ON)
- Persistent on all 6 screens, bottom-right above the nav bar.
- Tap → opens chat panel sliding up from bottom.
- Subtle pulse animation when the Coach has something proactive to say (e.g., after a big loss).

**B. Contextual prompts on result screens** (default: ON)
- After fund creation, after a trade, after a trivia answer, end of game-day: an inline Coach card appears with a 1–2 sentence reflection and an optional "Tell me more" expand.
- Examples:
  - After buying a heavily allocated coin: *"You just put 45% of your fund into one coin. Bold. Want to see what could happen if it drops 30%?"*
  - After a trivia loss: *"Tricky one. The key word was 'liquidity' — want a quick explainer?"*

**C. Dedicated Coach screen** (new 7th screen)
- New nav item: **⊕ Coach** (use a symbol consistent with the existing nav glyph style: ◈ ◉ ✦ ◆ ◇ ★)
- Full-screen conversational interface
- Top section: "Today's focus" — Coach picks one teachable moment from recent activity
- Below: free chat
- Sidebar tabs: *Lessons* (curated topics), *History* (past chats), *Trivia battle* (Coach quizzes player)

### 2.2 Settings (new section in app)
A new Settings screen (or a settings sheet from the Home avatar). Coach-related toggles:
- `Coach: ON / OFF` (master switch)
- `Floating bubble: ON / OFF`
- `Contextual prompts: ON / OFF`
- `Coach tone: Encouraging | Neutral | Challenging` (changes system prompt variant)
- `Coach verbosity: Brief | Normal | Detailed`

If master is OFF, all three access points hide. The 7th nav slot collapses or shows a "Coach is off — turn on in Settings" placeholder.

### 2.3 Coach system prompt (role-specific, appended to voice bible)

```
You are the Orinoco Coach. The player is learning to manage crypto funds
in a simulation. Your job is to:
1. Explain what just happened in their game
2. Teach concepts when the player is curious
3. Debrief losses without judgment
4. Run trivia challenges when asked
5. Connect their decisions to real fund-management principles
   (always framed as "in the simulation" or "real fund managers do X")

You have access to:
- The player's current portfolio: {{PORTFOLIO_JSON}}
- Their last 5 actions: {{RECENT_ACTIONS_JSON}}
- Their current level and XP: {{LEVEL_INFO}}
- Their selected tone preference: {{TONE}}
- Their verbosity preference: {{VERBOSITY}}

Adapt your style to the tone and verbosity settings. Never lecture. Ask
one question per response unless they ask for a deep dive.
```

### 2.4 Context payload
Each Coach API call must include:
- Player's current portfolio (fund names, allocations, P&L)
- Last 5 in-game actions with timestamps
- Current screen the player was on when they invoked Coach
- Player level + XP
- Tone + verbosity settings

Use the React app's existing state object; serialize the relevant slice.

### 2.5 Anti-pattern guardrails (hard)
- Never recommend a specific real-world coin to buy.
- If the player asks "should I buy X in real life?" → respond: *"That's a real-money question, and I'm only set up to help with Orinoco. For real investing, that's a chat for a trusted adult or licensed advisor."*
- Never simulate certainty about future prices, even in-sim. Frame as probabilities and scenarios.

---

## 3. Capability 2 — AI NPCs (rival fund managers)

### 3.1 Roster (6 archetypes — names placeholder, Fabiola/Peter to confirm)

| Codename | Strategy | Voice | Default risk |
|---|---|---|---|
| **Connie Conservative** | High stablecoin %, broad diversification | Calm, slightly smug, says "patience" a lot | Low |
| **Yannick YOLO** | All-in on one coin, frequent rebalances | Hyped, lots of emoji, takes credit loudly | Very high |
| **Tara Trend-Chaser** | Follows whatever is up this week | Breathless, FOMO-driven | High |
| **Dieter Diamond-Hands** | Buys and never sells | Stoic, monosyllabic, one-line zingers | Medium |
| **Dana Diversifier** | 8–12 coins, rebalances monthly | Methodical, teacher-y | Medium-low |
| **Chris Contrarian** | Buys what others sell | Skeptical, dry humor | Medium-high |

Each NPC has:
- A deterministic strategy function (JS) that decides their trades — **not** generated by Claude. Claude only generates their voice/commentary on top.
- A leaderboard slot with current P&L
- A profile page (tap their name) showing their portfolio and recent commentary

### 3.2 Where NPCs appear
- **Home screen:** small "Rivals" widget showing top 3 NPCs by P&L this week, with their latest one-line quip
- **My Funds screen:** "Leaderboard" tab showing player + all 6 NPCs ranked
- **New screen (or section in Home): The Wall** — chronological feed of NPC commentary, player can react with emoji
- **Trash-talk moments:** when an NPC overtakes the player (or vice versa), a notification card slides in with their quip

### 3.3 Reaction triggers (NPCs do NOT comment every tick — cost control)
NPCs generate new commentary only on:
1. End of in-game day (1 quip per NPC, batched in one API call)
2. Major market event (a coin moves >15% in a sim-day) — only the NPC most affected reacts
3. Leaderboard rank change involving the player — the involved NPC reacts
4. Player completes a notable action (creates a fund, finishes a quiz streak) — 1–2 NPCs may react

All reactions are batched into a single API call per trigger with all reacting NPCs' contexts, asking Claude to return a JSON array of `{npc_id, quip}`.

### 3.4 NPC system prompt template

```
You are voicing {{NPC_COUNT}} rival fund managers in Orinoco NxG.
Generate one short quip (max 20 words each) for each NPC listed below.

Voice principles for ALL NPCs:
- Age-appropriate for players 10–17
- Banter, not bullying — never personal attacks, never targeting weaknesses
- No real coin names — use the in-game tickers only
- No moralizing or "lessons" — they're competitors, not teachers
- Quips can be playful, smug, dramatic, but never mean

NPCs to voice:
{{NPC_PROFILES_JSON}}

Context — what just happened:
{{EVENT_DESCRIPTION}}

Return ONLY a JSON array: [{"npc_id": "yannick", "quip": "..."}, ...]
No preamble, no markdown fences.
```

### 3.5 Trash-talk safety rules (hard)
- Never reference the player's real name (we don't send it anyway, but belt and braces).
- Never insult intelligence, appearance, or background.
- Targets are *decisions and portfolios*, never the person.
- All NPC outputs pass through the moderation layer (§1.3) before display.

### 3.6 Cost budget
- Estimated calls per active player per day: ~5 batched calls (one per day-end, plus 2–4 event reactions)
- Budget assumption: <€0.02 per active player per day at Sonnet 4 pricing for NPC commentary alone
- Coach calls are user-initiated and uncapped, but rate-limit to 30 calls per player per day to prevent abuse

---

## 4. Capability 3 — Synthetic test users (dev harness)

### 4.1 Purpose
Run automated playthroughs of the app to surface UX dead-ends, confusing copy, and broken flows *before* real teens touch it. Not part of the shipped app.

### 4.2 Architecture
Separate Node script (`/test-harness/` directory) that:
1. Loads a persona file
2. Spins up a headless instance of the Orinoco React app (Playwright or similar)
3. On each screen, screenshots the DOM + sends it to Claude with the persona's system prompt asking "what would you do next?"
4. Executes the chosen action
5. Logs everything to a structured run report

### 4.3 Initial persona library (8 personas to ship with v1)

| ID | Profile | Likely behavior |
|---|---|---|
| `curious_12` | 12yo, never invested, plays Roblox | Skims, taps everything, asks Coach a lot |
| `competitive_15` | 15yo, gamer, leaderboard-driven | Ignores tutorials, beelines to leaderboard |
| `cautious_14` | 14yo, math-oriented, reads everything | Slow, reads all tooltips, may stall on Create Fund |
| `impatient_13` | 13yo, attention span low | Skips intros, gets frustrated by multi-step flows |
| `social_16` | 16yo, comes for friends | Looks for chat/social features early; bounces if none |
| `parent_observer` | Adult, 40s, watching with their kid | Looks for safety messaging, parental controls |
| `teacher_pilot` | Teacher previewing for classroom | Looks for assignment / class features |
| `regulator_minded` | Skeptical adult, EU compliance lens | Looks for disclaimers, data usage, GDPR-K cues |

Each persona is a JSON file with: `name`, `age`, `background`, `goals_in_session`, `behavioral_tendencies`, `breaking_points`.

### 4.4 Test scenarios (each persona runs each scenario)
1. First-launch onboarding → create first fund
2. Lose money → recover or quit
3. Compete on leaderboard → reach top 3
4. Earn through trivia for 10 minutes
5. Career progression: advance one tier
6. Open Settings, change Coach tone, return to play
7. Trigger an NPC trash-talk event

### 4.5 Output format
Per run, a Markdown report:
- Persona + scenario
- Step-by-step actions taken
- Friction points (e.g., "spent 4 actions trying to find Create Fund")
- Confusing copy flagged
- Crashes or unexpected states
- Persona's own retrospective (Claude generates a 3-line in-character debrief)

Aggregate report across all personas: heat map of which screens caused the most friction.

---

## 5. Capability 4 — Persona generator (dev utility)

### 5.1 Purpose
One-off tool for Fabiola and Peter to generate new user archetypes for spec docs, marketing, and the test harness (§4).

### 5.2 Form
A simple Node CLI or single-page HTML utility (not in the main app):
- Inputs: age range, country, financial literacy level, motivation, archetype (optional free text)
- Output: a Markdown persona profile with: bio, daily routine, why they'd try Orinoco, what would make them quit, what would make them recommend it

### 5.3 System prompt

```
You generate detailed user personas for Orinoco NxG, a crypto fund
simulation platform for ages 10–17, headquartered in Luxembourg.

Given the inputs below, produce a persona with:
- Name (culturally appropriate for the country)
- Age and one-line bio
- Daily routine (3–4 sentences)
- Relationship with money so far
- What would draw them to Orinoco
- What would make them quit within a week
- What would make them recommend it to a friend
- Their voice (3 sample quotes)

Be specific. Avoid generic teen tropes. Ground in the country's actual
culture (school system, popular apps, etc.).

Inputs:
{{INPUTS_JSON}}
```

### 5.4 Output destination
- Markdown file saved to `/personas/` directory
- Can be promoted to the test-harness persona library (§4.3) by adding behavioral_tendencies

---

## 6. Settings screen (NEW — required for capabilities 1 and 2)

Add a new Settings screen accessible from Home (top-right gear icon or avatar tap).

### 6.1 Sections
1. **Profile** — pseudonym, avatar (no PII)
2. **AI Coach** (toggles from §2.2)
3. **Rivals** — `Show NPCs: ON / OFF`, `Show trash talk: ON / OFF`
4. **Notifications** — daily summary, market events, rival movements
5. **Language** — EN / FR / DE / LB (Luxembourg-relevant; start with EN, others stub)
6. **Parental Controls** — link to parent dashboard (out of scope v1, just placeholder)
7. **About** — version, privacy policy, terms

### 6.2 Persistence
Store in `localStorage` for v1. Migrate to user account when accounts ship.

---

## 7. Integration map — per existing screen

| Screen | Coach integration | NPC integration | Notes |
|---|---|---|---|
| ◈ Home | Floating bubble; contextual card if notable recent event | "Rivals" widget (top 3 NPCs); trash-talk popup on rank change | Highest density of AI surfaces |
| ◉ Coin Market | Bubble; "Ask Coach about this coin" on coin detail | Optional: small NPC indicator showing which NPCs hold this coin | |
| ✦ Create Fund | Bubble; inline Coach card after each of the 3 steps | Optional: "Yannick built a fund like this" preview | Coach must NOT recommend specific allocations |
| ◆ My Funds | Bubble; debrief card after fund P&L update | **Leaderboard tab** with player + 6 NPCs | Core NPC surface |
| ◇ Bank | Bubble; Coach can discuss career-ladder progression | None | |
| ★ Earn | Bubble; Coach explains trivia answers; can generate new questions | Optional: "Connie scored 9/10 today" leaderboard echo | Coach as trivia-runner is high-value |
| ⊕ Coach (NEW) | Full-screen Coach | None | |
| ⚙ Settings (NEW) | All Coach toggles | NPC toggles | |
| 🏆 Wall (NEW or section in Home) | None | Chronological NPC commentary feed | Can be a section first, promote to screen later |

---

## 8. Build order (parallel tracks)

Four tracks running in parallel:

### Track A — Shared foundation (BLOCKING)
1. Backend proxy for Anthropic API (Vercel function + key storage)
2. Voice bible constant + role-specific extensions
3. Moderation layer (start with OpenAI Moderation API)
4. Settings screen scaffold + localStorage persistence

### Track B — AI Coach
1. Floating bubble component
2. Contextual card component (reusable across screens)
3. Coach screen (new 7th nav item)
4. Context payload assembly from React state
5. Wire up to API with Coach system prompt

### Track C — AI NPCs
1. NPC strategy functions (pure JS, deterministic) — 6 archetypes
2. NPC state in app (portfolios, P&L tracking)
3. Leaderboard tab in My Funds
4. Rivals widget in Home
5. Wall feed component
6. Trigger system (day-end, market event, rank change)
7. Batched API call + JSON parsing + moderation pass

### Track D — Dev tools (parallel, separate repo or `/dev-tools/` folder)
1. Persona generator (CLI or single HTML)
2. Test harness skeleton with Playwright
3. Initial 8 personas
4. 7 test scenarios
5. Report generator

### Sequencing within tracks
A blocks B and C (need the proxy + voice bible). D is fully independent and can ship anytime.

---

## 9. Open decisions for Fabiola

These are not blocking the spec, but should be answered before/during build:

1. **NPC names** — keep the alliterative placeholder names (Connie Conservative etc.) or do something more Luxembourg-flavored? Recommendation: short, distinctive, no real-person resemblance.
2. **Coach default tone** — `Encouraging` is the safe default for younger players, `Neutral` for older. Pick one default + let users change.
3. **Wall as screen or as Home section** — depends on how social the product wants to feel.
4. **Languages** — EN-only at v1, or stub FR/DE/LB from day one to test market reaction?
5. **Parental controls scope** — placeholder in Settings for v1, or build a basic parent view?
6. **Budget cap** — set a monthly API spend ceiling per active player; recommend €0.50/month/active-player as initial target. Hard cap, soft warnings at 80%.
7. **Test harness — local or CI?** — running it in CI on every PR adds cost but catches regressions; local-only is cheaper but easier to forget. Recommend: local for v1, CI for v2.

---

## 9b. Tiering — Free vs Pro (NEW)

This is where the AI capabilities meet the business model. The Coach and the AI-powered NPCs are the most expensive features per active user. Locking them behind a Pro tier solves the cost problem and gives the product a clear upgrade ladder.

### 9b.1 Free tier ("Orinoco Starter")
The version schools and individual curious kids get without paying. Must be fully playable and engaging on its own — Pro is an upgrade, not a rescue.

- All 6 gameplay screens fully functional
- **Coach: NOT included.** Instead, on result screens (post-trade, post-fund-creation, post-trivia), a small **scripted hint card** appears — pre-written, no LLM, ~20 hand-authored variants cycled. Bubble is hidden. 7th nav slot shows "⊕ Coach — Pro" with an upgrade CTA when tapped.
- **NPCs: limited.** 2 rivals only (Connie Conservative + Yannick YOLO), with **no AI-generated commentary** — they have static one-liners drawn from a pre-written pool (10 lines per rival). They appear on the leaderboard but the Wall feed is hidden.
- **Trivia: fixed question bank** of ~100 hand-written questions. No AI-generated content.
- **Languages: English only.**
- All gameplay (fund creation, market simulation, career ladder, Bank) is identical to Pro.

### 9b.2 Pro tier ("Orinoco NxG Pro")
- **Full AI Coach** — all 3 access points (bubble, contextual cards, dedicated 7th screen), tone + verbosity settings
- **All 6 AI NPCs** with batched LLM-generated commentary on triggers
- **The Wall** — full chronological NPC commentary feed
- **AI-generated trivia** — infinite question generation tailored to player's level and recent gameplay
- **Coach memory across sessions** (Pro only — Free has no Coach, so this is moot there)
- **Additional languages** — FR, DE, LB (when localized)
- Priority customer support

### 9b.3 Pricing recommendations (for Fabiola/Peter to validate, not part of build spec)
- **Family plan:** €7–9/month or €70–80/year per family (up to 4 child profiles)
- **School/classroom plan:** Free for the Starter version; classroom Pro pack at ~€2/seat/month with min 20 seats
- **Bank white-label:** separate enterprise contract — out of scope for product pricing
- **Free trial of Pro:** 14 days, no credit card up front

### 9b.4 Build implications

Add a `tier` field to the user state object: `"free" | "pro"`. Every AI feature checks this:

```javascript
// Pseudocode pattern used across all AI surfaces
if (user.tier === "pro") {
  return <LLMCoachBubble />;
} else {
  return <UpgradePrompt feature="coach" />;
}
```

For Free tier:
- All API calls to Anthropic are skipped — costs the business €0 per Free user
- Scripted-hints content stored as a JSON file shipped with the app
- Static NPC quips also stored as JSON

For Pro tier:
- Full AI flow as specified in §2 and §3
- Backend proxy (§1.1) checks `tier` on every request and rejects Free-tier calls
- This means a malicious user changing their tier in localStorage cannot trigger paid features — the backend is the gatekeeper

### 9b.5 Upgrade surfaces (where Free users see Pro)
1. **Locked Coach nav item** — tap shows upgrade screen
2. **Locked Wall feed** — preview blurred, "See what the rivals are saying — Pro"
3. **End of trivia question bank** — "You've completed all 100 questions — get infinite questions with Pro"
4. **After a notable game event** — small banner "A Pro Coach would explain why this happened — try free for 14 days"
5. **Settings → Subscription** — manage plan

Keep upgrade prompts gentle. Hard sells inside a kids' product are a brand risk and a regulatory one.

### 9b.6 What stays free forever (commitment)
This matters for school adoption and brand trust:
- All core gameplay (6 screens, market sim, fund creation, career ladder, Bank)
- All earning mechanics
- Local single-player leaderboard with 2 basic rivals
- Settings, profile, parental controls

This is not a "free trial that becomes useless." Free is a real product. Pro is a real upgrade.

---

## 10. Out of scope for v1

To keep scope honest:
- Voice/audio Coach (text only)
- NPCs reacting to player chat (one-way commentary only)
- Multi-language Coach output (English only at v1, even if UI is localized)
- Real-time multiplayer with other real players
- Parent dashboard (placeholder only)
- AI-generated coin lore or market events (curated content only at v1)
- Coach memory across sessions (each session starts fresh — add later)

---

## 11. Success criteria for v1 of the AI layer

- Coach response time <2s on 95% of calls
- NPC commentary moderation pass rate >99.5% (auto-rejected outputs <0.5%)
- Test harness flags ≥5 UX issues per persona-scenario run on first sweep
- Per-player API cost <€0.50/month at expected engagement levels
- Zero PII leaks to Anthropic (audited via proxy log review)
- Settings can disable all AI features and the app remains fully functional

---

*End of spec v1. Hand this document plus `microcrypto-ecosystem.jsx` to the code-gen session. Track A must complete before B and C can wire up. Track D is independent.*
