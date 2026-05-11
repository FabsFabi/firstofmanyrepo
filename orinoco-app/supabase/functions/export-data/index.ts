// Data export — PRD §8.4 GDPR right-of-access.
//
// Returns a JSON dump of every row the calling user owns across:
//   profiles, funds (+ nested holdings), transactions, trivia_attempts,
//   badges_earned.
//
// Authentication: we don't need the service role — calling Postgres with the
// user's JWT lets RLS scope each query to their own rows automatically.
//
// Deployment:
//   supabase functions deploy export-data

import { createClient } from "npm:@supabase/supabase-js@2.46.1";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return json({ ok: false, error: "Method not allowed" }, 405);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return json({ ok: false, error: "Missing Authorization header" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) {
    return json({ ok: false, error: "Server is not fully configured" }, 500);
  }

  // Acting-as-user client. RLS narrows every query to their own rows.
  const client = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  // Confirm the request is actually authenticated.
  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData?.user) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }

  const userId = userData.user.id;

  const [
    { data: profile, error: profileErr },
    { data: funds,        error: fundsErr },
    { data: transactions, error: txErr },
    { data: trivia,       error: triviaErr },
    { data: badges,       error: badgesErr },
  ] = await Promise.all([
    client.from("profiles").select("*").eq("id", userId).maybeSingle(),
    client.from("funds").select("*, holdings(*)").eq("user_id", userId),
    client.from("transactions").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    client.from("trivia_attempts").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    client.from("badges_earned").select("*").eq("user_id", userId).order("earned_at", { ascending: false }),
  ]);

  const firstError = profileErr ?? fundsErr ?? txErr ?? triviaErr ?? badgesErr;
  if (firstError) {
    console.error("export-data query failed:", firstError);
    return json({ ok: false, error: firstError.message }, 500);
  }

  return json({
    ok: true,
    payload: {
      exportedAt: new Date().toISOString(),
      schemaVersion: 1,
      user: { id: userId, email: userData.user.email },
      profile,
      funds: funds ?? [],
      transactions: transactions ?? [],
      triviaAttempts: trivia ?? [],
      badges: badges ?? [],
    },
  });
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}
