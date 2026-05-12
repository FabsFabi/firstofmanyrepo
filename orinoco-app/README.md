# Orinoco — MVP web build

> Educational crypto fund simulation. Luxembourg-first, ages 10–18.
> Build your first fund — not your first trade.

Phase 1 (Web MVP) build per `Orinoco_PRD_v0.2.docx` §10.2. The original prototype
at [`../orinoco-ecosystem.jsx`](../orinoco-ecosystem.jsx) is the **visual spec**;
this project is its port to the locked production stack and the foundation for the
backend, auth, and AI Coach.

## Stack

| Layer | Choice | Locked? |
|---|---|---|
| Frontend framework | React 18 with Vite | ✅ |
| Styling | Tailwind CSS | ✅ |
| PWA shell | `vite-plugin-pwa` | ✅ |
| State | React Context (`Auth`, `Player`) | ✅ for MVP |
| Backend | **Supabase** (Postgres + Auth + Edge Functions) | ✅ (2026-05-11) |
| AI Coach | **Claude Haiku 4.5** via Supabase Edge Function | ✅ for Layer 1 |
| Market data | **CoinGecko** free tier, 60s polling | ✅ |
| Analytics | PostHog | proposed |

## Two run modes

**MOCK MODE** (default): no env vars set → runs entirely in-memory, like the prototype.
Useful for visual development and demos.

**WIRED MODE**: env vars set → real Supabase auth, real Postgres persistence,
real AI Coach call.

The app auto-detects which mode you're in.

## Quick start (MOCK MODE — instant)

```bash
# Requires Node 18+. If you don't have it:
#   winget install OpenJS.NodeJS.LTS    (Windows)
#   brew install node                    (macOS)
cd orinoco-app
npm install
npm run dev      # http://localhost:5173
```

You'll see a thin "MOCK MODE" banner at the top of the app. Everything works,
nothing persists.

### God-mode seed (QA only)

Until the level-up engine ships, the default mock seed is locked at Lvl 3 — so
Singapore / UAE / Switzerland / Germany / US jurisdictions, and the Fund
Associate / Portfolio Manager / Fund Director career tiers, can't be reached
by clicking through the UI. Set the dev-only flag below to swap in a maxed
seed (Lvl 99, €100k cash, one fund per jurisdiction, every career tier
unlocked, and `parentConsentStatus: "not_required"`):

```bash
# .env.local
VITE_GOD_MODE=true
```

The banner appends `· GOD MODE` so it's obvious the app is in QA mode.

Constraints:
- MOCK_MODE only. The flag is a no-op when Supabase is wired — `loadPlayer()`
  always reads from Postgres, and there's no admin role in the schema. Admin
  seeding in WIRED MODE is a separate task.
- Don't ship `VITE_GOD_MODE=true` to production builds. The README's
  `.env.example` defaults it to `false`.

## Full setup (WIRED MODE)

### 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) → New project. Pick the EU region
   (PRD §8.4: GDPR — EU-hosted data).
2. Wait ~2 minutes for provisioning.
3. Project Settings → API. Copy these into `.env.local`:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** → `VITE_SUPABASE_ANON_KEY`

```bash
cp .env.example .env.local
# then edit .env.local
```

### 2. Apply the schema

Open the Supabase dashboard → SQL Editor → paste the contents of
`supabase/migrations/20260511000000_initial_schema.sql` → Run.

This creates the seven tables from PRD §8.3 (`profiles`, `funds`, `holdings`,
`transactions`, `trivia_attempts`, `badges_earned`, `coin_market_cache`), the
auth trigger that auto-creates a profile on sign-up, and the
`grant_parental_consent` RPC the parent-consent flow calls.

Alternative — via the [Supabase CLI](https://supabase.com/docs/guides/local-development):

```bash
supabase link --project-ref <your-ref>
supabase db push
```

### 3. Deploy the edge functions

```bash
# AI Fund Coach (needs an Anthropic key).
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
supabase functions deploy coach

# Account deletion (no secrets — uses the runtime's auto-provided service role).
supabase functions deploy delete-account

# Data export (no secrets — runs as the user via their JWT, RLS scopes rows).
supabase functions deploy export-data
```

Get an Anthropic API key from [console.anthropic.com](https://console.anthropic.com).
The key NEVER lives in the frontend — it stays as a Supabase secret read only by
the `coach` function.

The `coach` function uses **Claude Haiku 4.5** (`claude-haiku-4-5-20251001`)
with prompt caching on the system prompt — cheapest model that still produces a
fluent plain-English read. At MVP volumes the cost should be well under 1 cent
per coach request.

**Output structure.** Every Coach read is three short paragraphs followed by a
disclaimer:

1. *Observation + why it matters* — the single most striking thing about the
   fund's composition, with a reason that goes beyond restating the allocation
   bar. Driven by derived signals (`concentrationBand`, `stablecoinBand`,
   `chainBand`, `largeCapCorrelation`) computed in the edge function.
2. *Benchmark to professional practice* — descriptive only, never prescriptive.
   "Real fund managers typically…" not "you should…". Never peer data (we have
   none yet) — always professional-practice references.
3. *Teachable hint* — one small thing to notice or try next time.

Then verbatim: *"This is a simulation. Not financial advice."*

**Age-band adaptation.** The frontend computes a coarse band from the player's
DOB (`young` 10–12 / `tween` 13–15 / `teen` 16–18 / `adult` 19+) and sends only
that band — never the date or exact age (AI requirements §1.4 GDPR-K). The
prompt treats *age band* and *level* as independent axes:
- **Age band → vocabulary register.** A `young` player gets short sentences and
  every term explained; an `adult` gets full vocabulary and a peer-to-peer tone.
- **Level → conceptual depth.** Levels 1–3 stay on basics (diversification);
  levels 10+ get effective-exposure math and cross-chain dynamics.

So a young player at level 12 receives sophisticated *concepts* in simple
*language*; an adult at level 1 receives basic *concepts* in adult *language*.

**Diagnostic.** Want to see what the Coach actually produces across age bands
before users do?

```bash
cd orinoco-app
node scripts/diagnose-coach.mjs
```

That hits the deployed `coach` function 4× with the same representative
balanced fund but varied `(ageBand, playerLevel)` combos — 10yo new / 14yo mid
/ 17yo advanced / 25yo teacher-demo — and prints the responses side-by-side
with token counts. Reads under a euro to run. Use it to spot reads that feel
shallow at the top end before doing the heavier Layer 2 (tool use) work.

The `delete-account` function calls `auth.admin.deleteUser()` using the service
role. The DB cascade chain (profiles → funds → holdings/transactions/etc., all
`ON DELETE CASCADE`) tears down the user's data automatically — see the
[initial migration](supabase/migrations/20260511000000_initial_schema.sql).

### 4. Configure auth

Supabase dashboard → Authentication → Providers → Email. Make sure
"Enable email signups" is on. If you want email confirmation (recommended),
leave "Confirm email" on too — Supabase ships the email templates by default.

### 5. Run

```bash
npm run dev
```

Sign up. The age gate (PRD §13) blocks anyone under 13. Players aged 13–15 get
flagged for parental consent: the profile sits in `pending` until the parent's
email link is clicked. The parent lands at `/parent-consent?token=...`, the page
calls `grant_parental_consent(token)`, the profile flips to `approved`, and the
child can sign in.

> ⚠ **Parent email delivery is not yet wired.** The migration generates the
> `parent_consent_token` but no email is sent. For now you can flip a pending
> account manually:
> ```sql
> update profiles set parent_consent_status='approved'
> where id = '<user-uuid>';
> ```
> Wiring the email send (Supabase Auth template or a custom edge function) is
> the next compliance task.

## Project layout

```
orinoco-app/
├─ index.html                       Vite entry
├─ vite.config.js                   + vite-plugin-pwa
├─ tailwind.config.js               design tokens — single source of truth
├─ postcss.config.js
├─ .env.example                     copy → .env.local, fill in
├─ public/
│  ├─ favicon.svg
│  └─ icons/icon-{192,512}.svg
├─ supabase/
│  ├─ config.toml                   Supabase CLI config
│  ├─ migrations/                   schema → applied via SQL editor or `db push`
│  └─ functions/
│     ├─ coach/                     AI Coach edge function (Deno + Anthropic SDK)
│     ├─ delete-account/            GDPR right-to-deletion (auth.admin.deleteUser)
│     └─ export-data/               GDPR right-of-access (per-user JSON export)
└─ src/
   ├─ main.jsx                      Auth + Player providers
   ├─ App.jsx                       auth gate + layout + page routing
   ├─ index.css                     Tailwind directives + base
   ├─ lib/
   │  ├─ supabase.js                client init + MOCK_MODE detector
   │  └─ age.js                     PRD §13 age gate (13 / 16 thresholds)
   ├─ state/
   │  ├─ AuthContext.jsx            session + signUp/signIn/signOut + age gate
   │  └─ PlayerContext.jsx          player state, hydrates from Postgres, writes through
   ├─ services/
   │  ├─ coach.js                   client for the `coach` edge function
   │  └─ market.js                  CoinGecko adapter + internal/CG id mapping
   ├─ hooks/
   │  ├─ useMarketData.js           60s polling, error-tolerant
   │  └─ useCoins.js                augmented coin universe + liveFundValue helper
   ├─ data/                         coins, countries, trivia, navigation, careerLadder
   ├─ components/
   │  ├─ Header.jsx, BottomNav.jsx, MockModeBanner.jsx, CoachModal.jsx
   │  └─ Card, Tag, Button, SectionTitle, Sparkline, HoldMeter
   └─ pages/
      ├─ Dashboard.jsx              §6.1
      ├─ Market.jsx                 §6.2  (list + coin fiche)
      ├─ CreateFund.jsx             §6.3  (jurisdiction → strategy → allocation, live rules)
      ├─ MyFunds.jsx                §6.4  (per-fund "Ask Coach" button)
      ├─ Bank.jsx                   §6.5  (career ladder + auto-invest)
      ├─ Earn.jsx                   §6.6  (trivia)
      ├─ Settings.jsx               profile + sign-out + account deletion
      └─ auth/
         ├─ SignIn.jsx
         ├─ SignUp.jsx              age gate at form level
         ├─ PendingConsent.jsx      under-16 waiting state
         └─ ParentConsent.jsx       /parent-consent?token=... landing
```

## What's wired

- **Auth** — email/password sign-up with DOB-based age gate, sign-in, sign-out.
- **Persistence** — profiles, funds, holdings, transactions, trivia attempts, badges
  all flow through Postgres in WIRED MODE.
- **Parental consent** — schema + RPC + parent landing page wired; email delivery
  is the one stub left (see §5 above).
- **AI Fund Coach Layer 1** — edge function with prompt caching + safety filter;
  client service; bottom-sheet modal accessible from each MyFunds card.
- **Settings page** — reached from the Header avatar. Six sections:
  - **Profile** — display-name editing (writes through to `profiles.name`),
    email, level + job, parental-consent status (when applicable).
  - **Preferences** — language (EN / FR / DE / LB / ES), timezone (curated
    EU-heavy list + auto-detect), weekly-summary opt-in (flag captured; email
    delivery is a future task).
  - **Security** — change password (Supabase `updateUser({ password })`),
    change email (sends a confirmation link to old + new addresses).
  - **Account** — export my data (downloads a JSON via the `export-data` edge
    function — PRD §8.4 GDPR right-of-access), sign out, delete account.
    Deletion calls the `delete-account` edge function which
    `auth.admin.deleteUser()`s the user — cascade chain removes every domain
    row in a single transaction (PRD §8.4 GDPR right-to-deletion).
  - **Parental controls** — placeholder until Phase 2 parent dashboard ships.
  - **About** — version, simulation disclaimer.
- **Internationalisation** — `i18next` + `react-i18next`. Five locales bundled:
  EN (default), FR, DE, LB (Lëtzebuergesch), ES. Chrome (Header, BottomNav,
  banners, Boot, Settings) is fully translated; per-page editorial copy (coin
  descriptions, country descriptions, trivia text) stays English for now and
  will be translated separately. Locale persists to `localStorage` and (when
  wired) to `profiles.language` so two devices stay in sync.
- **Live market data** — CoinGecko `/coins/markets` poll every 60s (PRD §6.2),
  with sparkline + 24h change. Falls back to the static `src/data/coins.js`
  snapshot if the API is unreachable. Dashboard portfolio value and per-fund
  P&L are mark-to-market against the live tick.
- **Accurate P&L baseline** — every holding stores `price_at_purchase` (the
  live price at the moment the fund was launched). Mark-to-market math uses
  this snapshot, not the static `COINS` table. Migration:
  `20260512000000_holding_price_at_purchase.sql`.
- **Fund sizing** — Create Fund lets the player choose how much to invest (min €100,
  capped at available cash). Each row in the allocation list shows the live euro
  amount alongside the percentage.
- **All six MVP screens** — full visual port from the prototype with live Balanced
  rule validation, XP scaling on fund launch, trivia rotation, allocation bar
  rounding correction.
- **PWA** — manifest + service worker via `vite-plugin-pwa`.
- **MOCK_MODE fallback** — the app boots and runs without any env vars.

## What's still not wired

- **Parent email delivery** — the consent token is generated but no email goes
  out yet. Either configure a Supabase email template that calls
  `auth.users.invite`-style, or build a tiny edge function that sends via Resend /
  Postmark / Mailgun.
- **Server-side market cache** — the `coin_market_cache` table exists but isn't
  written to yet. Wire a small scheduled edge function that fetches CoinGecko
  every 60s and upserts; the client can then read from cache instead of CG
  directly (avoids public-API rate limits at scale).
- **AI Coach Layers 2–4** — Phase 2+. Layer 2 adds tools
  (`get_coin_volatility`, `get_correlation_matrix`, `get_historical_drawdown`);
  Layer 3 reads player level for tone adaptation; Layer 4 streams inline.
- **Tournaments, multi-jurisdiction, parent cockpit, Time Machine** — Phase 2 per
  PRD §10.3.

## Design tokens

Prototype's `T` object → `tailwind.config.js theme.extend`:

| Token | Tailwind | Hex |
|---|---|---|
| bg | `bg-night` | `#06060e` |
| surface | `bg-surface` | `#0c0c18` |
| card | `bg-card` | `#101020` |
| border | `border-line` | `#1e1e3a` |
| borderActive | `border-line-hi` | `#e8b430` |
| gold | `text-gold` / `bg-gold` | `#e8b430` |
| green | `text-green` | `#2ecc71` |
| red | `text-red` | `#e74c3c` |
| body text | `text-body` | `#d8d5ce` |
| dim text | `text-mute` | `#6a6880` |
| ink | `text-ink` | `#f0efe8` |

Don't introduce new colours without updating `tailwind.config.js` and a one-line
rationale.

## Compliance notes (PRD §8.4)

- **No buy/sell language anywhere** in product copy — Market is a learning surface,
  not a trading affordance.
- **AI Coach disclaimer** — every response must end on the line
  *"This is a simulation. Not financial advice."* The edge function's system
  prompt enforces this and a server-side filter blocks responses that contain
  forbidden phrases.
- **Edtech positioning, not fintech** — no custody, no payment rails, no path to
  real investing. The product never sees real money.
- **GDPR + parental consent** — EU-hosted Supabase region; under-16 sign-ups
  gated server-side via `parent_consent_status`.
