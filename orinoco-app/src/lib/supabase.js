import { createClient } from "@supabase/supabase-js";

// Both env vars must be present to talk to the real backend.
// If either is missing we fall back to MOCK_MODE — in-memory state, no persistence,
// no auth, no AI Coach. That's the default for a fresh `npm install && npm run dev`
// experience and matches the prototype's behaviour.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const MOCK_MODE = !url || !anonKey;

// QA-only "god mode" seed flag — set VITE_GOD_MODE=true in .env.local to swap
// the in-memory player for a maxed-out tester profile (Lvl 99, every
// jurisdiction unlocked, every career tier reached). Forced false when
// Supabase is wired: there's no admin role in the schema yet, and seeding
// real backend data is a separate task.
export const GOD_MODE = MOCK_MODE && import.meta.env.VITE_GOD_MODE === "true";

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
if (typeof window !== "undefined") {
  if (MOCK_MODE) {
    // eslint-disable-next-line no-console
    console.info(
      "[Orinoco] MOCK MODE — set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in .env.local to enable Supabase.",
    );
  } else {
    // eslint-disable-next-line no-console
    console.info("[Orinoco] Supabase wired:", url);
  }
}
