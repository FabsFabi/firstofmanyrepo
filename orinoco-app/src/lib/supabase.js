import { createClient } from "@supabase/supabase-js";

// ── Mode detection ──────────────────────────────────────────────────────────
// Three ways to land in MOCK + GOD playground mode:
//   1. URL flag — append ?god  (or  #god)  to the URL. Highest priority, works
//      even when Supabase env vars are set. Lets the wired app and the
//      playground coexist on the same dev server.
//   2. .env.local — VITE_GOD_MODE=true with Supabase env vars unset.
//   3. .env.local — Supabase env vars unset (regular MOCK MODE, not god mode).
//
// The URL flag is sticky: once activated, we persist a localStorage marker so
// reloads stay in playground mode until you explicitly leave via ?nogod.
const PLAYGROUND_KEY = "orinoco-playground";

function readPlaygroundFromUrl() {
  if (typeof window === "undefined") return null;
  const q = window.location.search + "&" + window.location.hash.replace(/^#/, "&");
  if (/[?&#]nogod\b/.test(q)) return false;
  if (/[?&#]god\b/.test(q)) return true;
  return null;
}

const urlFlag = readPlaygroundFromUrl();
let playground;
if (urlFlag === true) {
  playground = true;
  if (typeof window !== "undefined") localStorage.setItem(PLAYGROUND_KEY, "1");
} else if (urlFlag === false) {
  playground = false;
  if (typeof window !== "undefined") localStorage.removeItem(PLAYGROUND_KEY);
} else {
  playground = typeof window !== "undefined" && localStorage.getItem(PLAYGROUND_KEY) === "1";
}

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Playground forces MOCK_MODE on regardless of env. Otherwise we go MOCK only
// when both Supabase env vars are missing.
export const MOCK_MODE = playground || !url || !anonKey;

// Playground also forces GOD_MODE on. Otherwise GOD_MODE follows the env var.
export const GOD_MODE = playground || (MOCK_MODE && import.meta.env.VITE_GOD_MODE === "true");

export const supabase = MOCK_MODE
  ? null
  : createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });

// Console hint so it's obvious which mode you're in during dev.
// Also flips a body data attribute so CSS can style the playground distinctly.
if (typeof window !== "undefined") {
  if (GOD_MODE) {
    document.body.setAttribute("data-mode", "playground");
    // eslint-disable-next-line no-console
    console.info(
      "%c[Orinoco] PLAYGROUND MODE",
      "color: #c44ef0; font-weight: bold;",
      "— all features unlocked, no persistence. Leave with ?nogod.",
    );
  } else if (MOCK_MODE) {
    document.body.setAttribute("data-mode", "mock");
    // eslint-disable-next-line no-console
    console.info(
      "[Orinoco] MOCK MODE — set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in .env.local to enable Supabase.",
    );
  } else {
    document.body.setAttribute("data-mode", "wired");
    // eslint-disable-next-line no-console
    console.info("[Orinoco] Supabase wired:", url);
  }
}
