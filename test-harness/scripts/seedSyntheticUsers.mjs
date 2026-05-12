#!/usr/bin/env node
// Seeds one Supabase auth user per persona JSON file.
//
// SAFETY:
//   - Refuses to run without SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env
//   - Defaults to dry-run; pass --apply to actually call the admin API
//   - Email pattern <persona_id>@harness.orinoco.test (domain does not resolve — no accidental mail)
//   - Marks each profile synthetic=true so analytics views can filter it out
//   - Pre-grants parental consent (status='approved') so the harness can sign in
//
// Idempotent: re-running matches by email and updates the existing profile in place.
// Passwords are random and written to test-harness/.harness-credentials/<persona_id>.json
// (directory is in .gitignore).

import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const HARNESS_ROOT = path.resolve(path.dirname(__filename), "..");
const REPO_ROOT = path.resolve(HARNESS_ROOT, "..");
const PERSONAS_DIR = path.join(REPO_ROOT, "personas");
const CREDS_DIR = path.join(HARNESS_ROOT, ".harness-credentials");

const EMAIL_DOMAIN = "harness.orinoco.test";

function parseArgs(argv) {
  return {
    dryRun: argv.includes("--dry-run") || !argv.includes("--apply"),
    apply: argv.includes("--apply"),
    only: extractFlag(argv, "--only"),
    help: argv.includes("--help") || argv.includes("-h"),
  };
}

function extractFlag(argv, name) {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : null;
}

function printUsage() {
  console.log(`
Orinoco synthetic-user seeder

Usage:
  npm run seed:dry-run                 # prints what it would do, no API calls
  npm run seed -- --apply              # actually create / update users
  npm run seed -- --apply --only curious_12   # one persona only

Env (from test-harness/.env):
  SUPABASE_URL                  # STAGING project URL, never prod
  SUPABASE_SERVICE_ROLE_KEY     # service_role key (bypasses RLS — keep gitignored)
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printUsage();
    return;
  }

  const personaFiles = listPersonaFiles().filter((f) =>
    args.only ? path.basename(f, ".json") === args.only : true,
  );
  if (personaFiles.length === 0) {
    console.error("No persona files matched. Check /personas/ and the --only flag.");
    process.exit(1);
  }

  console.log(`▸ Found ${personaFiles.length} persona(s):`);
  for (const f of personaFiles) console.log(`    - ${path.basename(f, ".json")}`);
  console.log("");

  if (args.dryRun) {
    console.log("Mode: DRY RUN — no Supabase calls will be made.");
    console.log("      Pass --apply to actually create / update accounts.\n");
    for (const f of personaFiles) {
      const persona = JSON.parse(fs.readFileSync(f, "utf8"));
      console.log(`  Would seed: ${persona.id}`);
      console.log(`    email:    ${emailFor(persona.id)}`);
      console.log(`    name:     ${persona.name}`);
      console.log(`    dob:      ${synthDob(persona.age)}`);
      console.log(`    consent:  approved (pre-granted)`);
      console.log(`    synthetic: true`);
      console.log("");
    }
    return;
  }

  // Apply mode — require env vars.
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("Cannot apply: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing in .env");
    console.error("Refusing to run without explicit staging credentials. Aborting.");
    process.exit(2);
  }
  if (url.includes("prod") || /production/i.test(url)) {
    console.error(`Refusing to seed against URL that looks like production: ${url}`);
    console.error("If this is your staging project, rename it or pass --i-really-mean-it (not implemented).");
    process.exit(2);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  fs.mkdirSync(CREDS_DIR, { recursive: true });

  let created = 0;
  let updated = 0;
  let failed = 0;

  for (const f of personaFiles) {
    const persona = JSON.parse(fs.readFileSync(f, "utf8"));
    const email = emailFor(persona.id);
    const credPath = path.join(CREDS_DIR, `${persona.id}.json`);

    try {
      // Reuse existing creds if we've seeded before; otherwise generate.
      let password;
      if (fs.existsSync(credPath)) {
        password = JSON.parse(fs.readFileSync(credPath, "utf8")).password;
      } else {
        password = generatePassword();
      }

      const existing = await findUserByEmail(supabase, email);
      let userId;
      if (existing) {
        userId = existing.id;
        // Update password in case credentials file was lost / regenerated.
        await supabase.auth.admin.updateUserById(userId, { password });
        updated += 1;
      } else {
        const { data, error } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true, // skip the verification email — harness account
          user_metadata: { name: persona.name },
        });
        if (error) throw new Error(`auth.admin.createUser failed: ${error.message}`);
        userId = data.user.id;
        created += 1;
      }

      // Update the profile row (created by the on_auth_user_created trigger).
      const profileUpdate = {
        name: persona.name,
        dob: synthDob(persona.age),
        parent_consent_status: "approved",
        parent_consent_approved_at: new Date().toISOString(),
        synthetic: true,
      };
      const { error: profileErr } = await supabase
        .from("profiles")
        .update(profileUpdate)
        .eq("id", userId);
      if (profileErr) throw new Error(`profiles.update failed: ${profileErr.message}`);

      // Persist credentials sidecar (gitignored).
      fs.writeFileSync(
        credPath,
        JSON.stringify({ personaId: persona.id, email, password, userId }, null, 2),
      );

      console.log(`  ✓ ${persona.id}  →  ${email}`);
    } catch (err) {
      failed += 1;
      console.error(`  ✗ ${persona.id}: ${err.message}`);
    }
  }

  console.log("");
  console.log(`Done. Created: ${created} · Updated: ${updated} · Failed: ${failed}`);
  console.log(`Credentials written to ${path.relative(process.cwd(), CREDS_DIR)}/`);
  if (failed > 0) process.exit(3);
}

function listPersonaFiles() {
  return fs
    .readdirSync(PERSONAS_DIR)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_") && f !== "feedback_rubric.json")
    .map((f) => path.join(PERSONAS_DIR, f));
}

function emailFor(personaId) {
  return `${personaId}@${EMAIL_DOMAIN}`;
}

function generatePassword() {
  // 24 random base64 chars — comfortably above Supabase's default min length.
  return crypto.randomBytes(18).toString("base64").replace(/[+/=]/g, "x");
}

function synthDob(age) {
  // Birthday on Jan 1, current year minus age. Stable, easy to reason about.
  const now = new Date();
  const year = now.getUTCFullYear() - age;
  return `${year}-01-01`;
}

async function findUserByEmail(supabase, email) {
  // listUsers paginates — for v1 the harness has ≤8 personas so first page is plenty.
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) throw new Error(`auth.admin.listUsers failed: ${error.message}`);
  return data.users.find((u) => u.email === email) ?? null;
}

main().catch((err) => {
  console.error("Seeder crashed:", err);
  process.exit(1);
});
