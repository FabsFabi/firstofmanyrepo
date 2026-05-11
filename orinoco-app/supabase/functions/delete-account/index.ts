// Account deletion — PRD §8.4 GDPR right-to-deletion.
//
// The client (Settings page → deleteAccount action) invokes this with the
// user's JWT in the Authorization header. We:
//   1. Verify the JWT and extract the user id.
//   2. Use the service role to call auth.admin.deleteUser(userId).
//
// All the user's domain data — profile, funds, holdings, transactions, badges,
// trivia attempts — tears down through the ON DELETE CASCADE chain that
// 20260511000000_initial_schema.sql wires off of auth.users.id. So the single
// admin.deleteUser call is sufficient.
//
// Deployment:
//   supabase functions deploy delete-account
//
// The runtime auto-provides SUPABASE_URL, SUPABASE_ANON_KEY, and
// SUPABASE_SERVICE_ROLE_KEY — no `supabase secrets set` step needed.
//
// Local test:
//   supabase functions serve delete-account
//   curl -X POST http://localhost:54321/functions/v1/delete-account \
//     -H "Authorization: Bearer <user-jwt>"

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
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ ok: false, error: "Server is not fully configured" }, 500);
  }

  // Verify the requesting user by calling getUser with their JWT.
  const asUser = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await asUser.auth.getUser();
  if (userErr || !userData?.user) {
    return json({ ok: false, error: "Unauthorized" }, 401);
  }
  const userId = userData.user.id;

  // Service-role client — bypasses RLS and unlocks the auth admin API.
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error: deleteErr } = await admin.auth.admin.deleteUser(userId);
  if (deleteErr) {
    console.error("admin.deleteUser failed:", deleteErr);
    return json({ ok: false, error: deleteErr.message }, 500);
  }

  return json({ ok: true });
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}
