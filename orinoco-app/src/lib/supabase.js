import { createClient } from "@supabase/supabase-js";

// Both env vars must be present to talk to the real backend.
// If either is missing we fall back to MOCK_MODE — in-memory state, no persistence,
// no auth, no AI Coach. That's the default for a fresh `npm install && npm run dev`
// experience and matches the prototype's behaviour.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const MOCK_MODE = !url || !anonKey;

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
