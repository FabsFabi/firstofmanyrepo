import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { GOD_MODE, MOCK_MODE, supabase } from "../lib/supabase.js";
import { useAuth } from "./AuthContext.jsx";
import { setLanguage } from "../i18n/index.js";
import { ageBand } from "../lib/age.js";

// Player state — source of truth for the simulation.
// MOCK_MODE: pure in-memory, identical to the prototype.
// Real mode: hydrate from Supabase on sign-in; writes go to Postgres through the
//            same actions so consumer code doesn't change.

const INITIAL_MOCK_PLAYER = {
  name: "Player 1",
  dob: "2010-06-15",      // 15 yrs old as of mid-2026 — tween band
  ageBand: "tween",
  level: 3,
  xp: 340,
  xpNext: 500,
  balance: 5000,
  monthlyIncome: 800,
  job: "Junior Analyst",
  funds: [
    {
      id: "mock-fund-1",
      name: "My First Fund",
      country: "LU",
      type: "balanced",
      // priceAtPurchase per holding seeds a ~+10% P&L when live prices arrive,
      // matching the static value/invested ratio below for visual continuity.
      coins: [
        { id: "btc",  pct: 35, priceAtPurchase: 61060 },
        { id: "eth",  pct: 25, priceAtPurchase: 3170 },
        { id: "usdc", pct: 20, priceAtPurchase: 1.00 },
        { id: "sol",  pct: 10, priceAtPurchase: 160 },
        { id: "link", pct: 10, priceAtPurchase: 17.00 },
      ],
      invested: 2400,
      value: 2680,
      created: "2 weeks ago",
    },
  ],
  badges: ["First Fund", "Diversifier", "HODL 7 days"],
  history: [
    { type: "invest", amount: 800, fund: "My First Fund",            date: "Apr 1" },
    { type: "earn",   amount: 200, source: "Trivia: Blockchain basics", date: "Mar 28" },
    { type: "earn",   amount: 150, source: "Trivia: What is DeFi?",     date: "Mar 25" },
    { type: "invest", amount: 600, fund: "My First Fund",            date: "Mar 15" },
  ],
  parentConsentStatus: "not_required",
  language: "en",
  timezone: null,
  emailSummaryEnabled: true,
};

// QA seed for MOCK_MODE only — gated by VITE_GOD_MODE=true (see .env.example).
// Skips the missing level-up engine so testers can reach every level-gated screen:
//   - all six jurisdictions selectable on Create Fund Step 1
//   - every career tier on the Bank screen reads unlocked
//   - MyFunds renders ≥ 6 funds, one per jurisdiction
// Shared priceAtPurchase baselines below current static COINS prices so all
// seeded funds show modest live-P&L gains.
const GM_BASELINES = {
  btc: 60000, eth: 3100, sol: 155, ada: 0.56, dot: 9.20, avax: 39,
  link: 17.50, matic: 0.62, uni: 11.20, atom: 8.80, usdc: 1.00, arb: 1.15,
};
const _h = (id, pct) => ({ id, pct, priceAtPurchase: GM_BASELINES[id] });

const GOD_MODE_MOCK_PLAYER = {
  name: "Admin Tester",
  dob: "1990-01-01",      // ~36 yrs old — adult band; matches the QA / teacher demo persona
  ageBand: "adult",
  level: 99,
  xp: 0,
  xpNext: 500,
  balance: 100000,
  monthlyIncome: 5000,
  job: "Fund Director",
  funds: [
    {
      id: "gm-fund-lu",
      name: "Luxembourg Core",
      country: "LU",
      type: "balanced",
      coins: [_h("btc", 30), _h("eth", 25), _h("usdc", 20), _h("sol", 15), _h("link", 10)],
      invested: 5000,
      value: 5000,
      created: "3 weeks ago",
    },
    {
      id: "gm-fund-sg",
      name: "Singapore Growth",
      country: "SG",
      type: "balanced",
      coins: [_h("btc", 25), _h("eth", 20), _h("usdc", 20), _h("avax", 15), _h("ada", 10), _h("atom", 10)],
      invested: 4000,
      value: 4000,
      created: "2 weeks ago",
    },
    {
      id: "gm-fund-ae",
      name: "Desert Alpha",
      country: "AE",
      type: "aggressive",
      coins: [_h("btc", 60), _h("sol", 40)],
      invested: 3000,
      value: 3000,
      created: "10 days ago",
    },
    {
      id: "gm-fund-ch",
      name: "Alpine Balanced",
      country: "CH",
      type: "balanced",
      coins: [_h("eth", 30), _h("btc", 25), _h("usdc", 20), _h("dot", 15), _h("arb", 10)],
      invested: 4500,
      value: 4500,
      created: "1 week ago",
    },
    {
      id: "gm-fund-de",
      name: "Frankfurt Defensive",
      country: "DE",
      type: "balanced",
      coins: [_h("usdc", 30), _h("btc", 20), _h("eth", 20), _h("matic", 15), _h("uni", 15)],
      invested: 5500,
      value: 5500,
      created: "5 days ago",
    },
    {
      id: "gm-fund-us",
      name: "Stars & Stripes Aggressive",
      country: "US",
      type: "aggressive",
      coins: [_h("btc", 50), _h("eth", 30), _h("sol", 20)],
      invested: 2500,
      value: 2500,
      created: "3 days ago",
    },
  ],
  language: "en",
  timezone: "Europe/Luxembourg",
  emailSummaryEnabled: true,
  badges: ["First Fund", "Diversifier", "HODL 7 days", "Globe Trotter", "Senior Analyst"],
  history: [
    { type: "invest", amount: 2500, fund: "Stars & Stripes Aggressive", date: "May 8" },
    { type: "earn",   amount: 300,  source: "Trivia: What is an ETF?",   date: "May 7" },
    { type: "invest", amount: 5500, fund: "Frankfurt Defensive",         date: "May 6" },
    { type: "earn",   amount: 250,  source: "Trivia: Diversification",   date: "May 4" },
    { type: "invest", amount: 4500, fund: "Alpine Balanced",             date: "May 4" },
    { type: "invest", amount: 3000, fund: "Desert Alpha",                date: "May 1" },
    { type: "earn",   amount: 200,  source: "Trivia: Stablecoins",       date: "Apr 30" },
    { type: "invest", amount: 4000, fund: "Singapore Growth",            date: "Apr 27" },
    { type: "earn",   amount: 150,  source: "Trivia: Bitcoin halving",   date: "Apr 24" },
    { type: "invest", amount: 5000, fund: "Luxembourg Core",             date: "Apr 20" },
  ],
  parentConsentStatus: "not_required",
};

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const { session, isAuthed } = useAuth();
  const [player, setPlayer] = useState(
    MOCK_MODE ? (GOD_MODE ? GOD_MODE_MOCK_PLAYER : INITIAL_MOCK_PLAYER) : null,
  );
  const [loading, setLoading] = useState(!MOCK_MODE);

  // ── Hydrate from Supabase on sign-in ────────────────────────────────────
  useEffect(() => {
    if (MOCK_MODE) return;
    if (!isAuthed) {
      setPlayer(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      const fresh = await loadPlayer(session.user.id);
      if (!cancelled) {
        setPlayer(fresh);
        // Sync the UI language to what the server says — overrides any
        // localStorage value so two devices stay aligned for the same account.
        if (fresh?.language) setLanguage(fresh.language);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthed, session?.user?.id]);

  // ── Actions ─────────────────────────────────────────────────────────────

  const grantTriviaReward = useCallback(
    async ({ reward, xp, source, questionId, correct = true }) => {
      // Compute the new values up-front so the optimistic update and the DB write
      // see the same numbers. Not atomic across tabs — fine for MVP single-tab use.
      const delta = correct ? reward : 0;
      const xpDelta = correct ? xp : 0;
      let newBalance = 0;
      let newXp = 0;
      setPlayer((p) => {
        if (!p) return p;
        newBalance = p.balance + delta;
        newXp = p.xp + xpDelta;
        return {
          ...p,
          balance: newBalance,
          xp: newXp,
          history: [
            { type: "earn", amount: delta, source, date: today() },
            ...p.history,
          ].slice(0, 20),
        };
      });

      if (MOCK_MODE || !session?.user?.id) return;

      try {
        const userId = session.user.id;
        const writes = [
          supabase.from("trivia_attempts").insert({
            user_id: userId,
            question_id: String(questionId ?? source ?? "unknown"),
            correct,
            reward: delta,
            xp: xpDelta,
          }),
        ];
        if (correct) {
          writes.push(
            supabase.from("transactions").insert({
              user_id: userId,
              type: "earn",
              amount: reward,
              source,
            }),
            supabase
              .from("profiles")
              .update({ balance: newBalance, xp: newXp })
              .eq("id", userId),
          );
        }
        await Promise.all(writes);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn("Trivia write failed (kept local state):", err?.message ?? err);
      }
    },
    [session?.user?.id],
  );

  const launchFund = useCallback(
    async ({ name, country, type, coins, invested, xpGain }) => {
      // Each coin should already arrive with priceAtPurchase from the caller
      // (CreateFund reads it from useCoins()). If it's missing — e.g. CoinGecko
      // was offline at launch — we accept the fund anyway with a null baseline;
      // liveFundValue will fall back to invested for that slice.
      const fundDraft = {
        name,
        country,
        type,
        coins: coins.map((c) => ({
          id: c.id,
          pct: c.pct,
          priceAtPurchase: c.priceAtPurchase ?? null,
        })),
        invested,
        value: invested,
        created: "Just now",
      };

      // Optimistic local update.
      setPlayer((p) =>
        p
          ? {
              ...p,
              balance: p.balance - invested,
              xp: p.xp + xpGain,
              funds: [...p.funds, { ...fundDraft, id: tempId() }],
              history: [
                { type: "invest", amount: invested, fund: name, date: today() },
                ...p.history,
              ].slice(0, 20),
            }
          : p,
      );

      if (MOCK_MODE || !session?.user?.id) return;

      try {
        // 1) Insert fund row.
        const { data: fundRow, error: fundErr } = await supabase
          .from("funds")
          .insert({
            user_id: session.user.id,
            name,
            jurisdiction: country,
            mode: type,
            invested,
            value: invested,
          })
          .select()
          .single();
        if (fundErr) throw fundErr;

        // 2) Insert holdings (with price snapshot per coin).
        if (coins.length > 0) {
          await supabase.from("holdings").insert(
            coins.map((c) => ({
              fund_id: fundRow.id,
              coin_id: c.id,
              allocation_pct: c.pct,
              invested_amount: (invested * c.pct) / 100,
              price_at_purchase: c.priceAtPurchase ?? null,
            })),
          );
        }

        // 3) Transaction record.
        await supabase.from("transactions").insert({
          user_id: session.user.id,
          type: "invest",
          amount: invested,
          source: name,
          fund_id: fundRow.id,
        });

        // 4) Profile balance + xp.
        await supabase
          .from("profiles")
          .update({
            balance: (player?.balance ?? 0) - invested,
            xp: (player?.xp ?? 0) + xpGain,
          })
          .eq("id", session.user.id);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn("Fund launch write failed (kept local state):", err?.message ?? err);
      }
    },
    [session?.user?.id, player?.balance, player?.xp],
  );

  // ── Profile mutation ───────────────────────────────────────────────────
  // Editable: name + preferences (language, timezone, email_summary_enabled).
  // Email/DOB are auth-managed and changed through AuthContext.changeEmail /
  // a separate DOB-verification flow we haven't built yet.
  const updateProfile = useCallback(
    async (patch) => {
      // Apply the patch optimistically.
      setPlayer((p) => (p ? { ...p, ...patch } : p));

      // Language change also flips i18n + persists to localStorage immediately,
      // so the UI re-renders even before the DB write returns.
      if (patch.language) setLanguage(patch.language);

      if (MOCK_MODE || !session?.user?.id) return { ok: true };

      // Map our camelCase shape to the DB column names.
      const dbPatch = {};
      if (patch.name !== undefined)                  dbPatch.name = patch.name;
      if (patch.language !== undefined)              dbPatch.language = patch.language;
      if (patch.timezone !== undefined)              dbPatch.timezone = patch.timezone;
      if (patch.emailSummaryEnabled !== undefined)   dbPatch.email_summary_enabled = patch.emailSummaryEnabled;
      if (Object.keys(dbPatch).length === 0) return { ok: true };

      const { error } = await supabase
        .from("profiles")
        .update(dbPatch)
        .eq("id", session.user.id);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },
    [session?.user?.id],
  );

  // ── Export-my-data (GDPR §8.4) ─────────────────────────────────────────
  // Calls the `export-data` edge function which returns a JSON blob of every
  // table row the user owns. The client triggers a download immediately.
  const downloadMyData = useCallback(async () => {
    if (MOCK_MODE) {
      // Snapshot the in-memory player so MOCK mode still produces a file.
      triggerJsonDownload(
        { mockMode: true, exportedAt: new Date().toISOString(), player },
        "orinoco-export-mock.json",
      );
      return { ok: true };
    }
    try {
      const { data, error } = await supabase.functions.invoke("export-data");
      if (error) return { ok: false, error: error.message };
      if (!data?.ok) return { ok: false, error: data?.error ?? "Export failed" };
      triggerJsonDownload(
        data.payload,
        `orinoco-export-${new Date().toISOString().slice(0, 10)}.json`,
      );
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e?.message ?? "Network error" };
    }
  }, [player]);

  // ── Account deletion (GDPR right-to-deletion, PRD §8.4) ────────────────
  // Routes through the `delete-account` edge function, which uses the service
  // role to call auth.admin.deleteUser(). The DB cascade chain (profiles →
  // funds → holdings/transactions/etc., all ON DELETE CASCADE) tears down the
  // user's data automatically. After success we sign out so AuthContext clears
  // the session and the app routes back to sign-in.
  const deleteAccount = useCallback(async () => {
    if (MOCK_MODE) {
      return {
        ok: false,
        error: "Account deletion requires Supabase to be wired (see README §5).",
      };
    }
    try {
      const { data, error } = await supabase.functions.invoke("delete-account");
      if (error) return { ok: false, error: error.message };
      if (!data?.ok) return { ok: false, error: data?.error ?? "Deletion failed" };
      await supabase.auth.signOut();
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e?.message ?? "Network error" };
    }
  }, []);

  const value = useMemo(
    () => ({
      player,
      loading,
      setPlayer, // still exposed for legacy callers
      grantTriviaReward,
      launchFund,
      updateProfile,
      deleteAccount,
      downloadMyData,
    }),
    [player, loading, grantTriviaReward, launchFund, updateProfile, deleteAccount, downloadMyData],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return ctx;
}

// ── Loader: pulls everything we need to render the app into the in-memory shape. ───
async function loadPlayer(userId) {
  const [{ data: profile }, { data: funds }, { data: history }, { data: badges }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).single(),
      supabase.from("funds").select("*, holdings(*)").eq("user_id", userId),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase.from("badges_earned").select("badge_id").eq("user_id", userId),
    ]);

  return {
    name: profile?.name ?? "Player 1",
    level: profile?.level ?? 1,
    xp: profile?.xp ?? 0,
    xpNext: profile?.xp_next ?? 200,
    balance: Number(profile?.balance ?? 0),
    monthlyIncome: Number(profile?.monthly_income ?? 0),
    job: profile?.job ?? "Student Intern",
    parentConsentStatus: profile?.parent_consent_status ?? "not_required",
    language: profile?.language ?? "en",
    timezone: profile?.timezone ?? null,
    emailSummaryEnabled: profile?.email_summary_enabled ?? true,
    dob: profile?.dob ?? null,
    ageBand: profile?.dob ? ageBand(profile.dob) : "teen",
    funds: (funds ?? []).map((f) => ({
      id: f.id,
      name: f.name,
      country: f.jurisdiction,
      type: f.mode,
      coins: (f.holdings ?? []).map((h) => ({
        id: h.coin_id,
        pct: Number(h.allocation_pct),
        priceAtPurchase:
          h.price_at_purchase != null ? Number(h.price_at_purchase) : null,
      })),
      invested: Number(f.invested),
      value: Number(f.value),
      created: relativeTime(f.created_at),
    })),
    badges: (badges ?? []).map((b) => b.badge_id),
    history: (history ?? []).map((t) => ({
      type: t.type,
      amount: Number(t.amount),
      source: t.source,
      fund: t.source, // legacy alias
      date: shortDate(t.created_at),
    })),
  };
}

function today() {
  return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function shortDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function relativeTime(iso) {
  if (!iso) return "Just now";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

function tempId() {
  return `temp-${Math.random().toString(36).slice(2)}`;
}

// Push a JSON blob as a download via an off-DOM anchor.
function triggerJsonDownload(payload, filename) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Defer revocation so Safari can read the URL before we kill it.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
