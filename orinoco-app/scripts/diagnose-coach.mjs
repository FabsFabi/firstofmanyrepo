#!/usr/bin/env node
// Diagnose-coach — quick eyeball test for the AI Fund Coach.
//
// Calls the deployed `coach` edge function 4× with the SAME representative
// fund but varied (ageBand, playerLevel) combinations. Prints the responses
// side-by-side so you can read them and decide whether the level adaptation
// + prompt structure are producing reads that feel right at each age.
//
// Requirements:
//   - Supabase project provisioned + the `coach` function deployed
//   - ANTHROPIC_API_KEY set as a Supabase secret (otherwise the function
//     returns ok=false with reason "Coach not configured")
//   - VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in orinoco-app/.env.local
//
// Run from orinoco-app/:
//   node scripts/diagnose-coach.mjs
//
// Cost note: 4 calls to Haiku 4.5 with a cached system prompt. First call
// pays full input cost (≈ 1500 cached input tokens); the remaining three hit
// the cache for ~90% input savings. Expect well under €0.01 total.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const env = parseEnv(resolve(process.cwd(), ".env.local"));
const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local");
  console.error("Run from the orinoco-app/ directory.");
  process.exit(1);
}

// Representative Balanced fund — 5 coins across 4 chains, ~+13% live P&L.
// Stays the same across all 4 calls; only ageBand + playerLevel change.
const TEST_FUND = {
  name: "Diagnostic Fund",
  mode: "balanced",
  jurisdiction: "LU",
  jurisdictionLabel: "Luxembourg (MiCA Compliant)",
  allocations: [
    { coinId: "btc",  symbol: "BTC",  chain: "Bitcoin",     pct: 30 },
    { coinId: "eth",  symbol: "ETH",  chain: "Ethereum",    pct: 25 },
    { coinId: "usdc", symbol: "USDC", chain: "Multi-chain", pct: 20 },
    { coinId: "sol",  symbol: "SOL",  chain: "Solana",      pct: 15 },
    { coinId: "link", symbol: "LINK", chain: "Ethereum",    pct: 10 },
  ],
  totalPct: 100,
  stablePct: 20,
  chainCount: 4,
  maxPct: 30,
};

// Four (ageBand, level) combos chosen to exercise both axes:
//   - same fund, different vocabulary register (young vs adult)
//   - same fund, different conceptual depth (level 1 vs level 12)
const COMBOS = [
  { ageBand: "young", playerLevel: 1,  label: "10yo, new          (young  / lvl 1)" },
  { ageBand: "tween", playerLevel: 5,  label: "14yo, mid          (tween  / lvl 5)" },
  { ageBand: "teen",  playerLevel: 12, label: "17yo, advanced     (teen   / lvl 12)" },
  { ageBand: "adult", playerLevel: 8,  label: "25yo, teacher demo (adult  / lvl 8)" },
];

const FN_URL = `${url.replace(/\/$/, "")}/functions/v1/coach`;

console.log("");
console.log(`Coach: ${FN_URL}`);
console.log(`Fund:  ${TEST_FUND.name} — ${TEST_FUND.allocations.length} coins, ` +
            `${TEST_FUND.stablePct}% stable, ${TEST_FUND.chainCount} chains`);
console.log("");

let totalIn = 0;
let totalOut = 0;
let totalCacheRead = 0;
let totalCacheCreate = 0;

for (const combo of COMBOS) {
  const fund = { ...TEST_FUND, ageBand: combo.ageBand, playerLevel: combo.playerLevel };

  console.log("═".repeat(72));
  console.log(`▼ ${combo.label}`);
  console.log("═".repeat(72));

  const started = Date.now();
  let resp;
  try {
    resp = await fetch(FN_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ fund }),
    });
  } catch (e) {
    console.log("  ✗ network error:", e.message);
    console.log("");
    continue;
  }
  const elapsed = Date.now() - started;

  let data;
  try {
    data = await resp.json();
  } catch {
    console.log(`  ✗ non-JSON response (HTTP ${resp.status})`);
    console.log("");
    continue;
  }

  if (data?.ok) {
    console.log("");
    console.log(data.text);
    console.log("");
    const u = data.usage ?? {};
    totalIn += u.input_tokens ?? 0;
    totalOut += u.output_tokens ?? 0;
    totalCacheRead += u.cache_read_input_tokens ?? 0;
    totalCacheCreate += u.cache_creation_input_tokens ?? 0;
    console.log(
      `  ⏱  ${elapsed}ms   ` +
      `in: ${u.input_tokens ?? "?"} (cache_read ${u.cache_read_input_tokens ?? 0}, ` +
      `cache_create ${u.cache_creation_input_tokens ?? 0})   ` +
      `out: ${u.output_tokens ?? "?"}`
    );
  } else {
    console.log(`  ✗ ${data?.reason ?? data?.error ?? "unknown error"}  (HTTP ${resp.status})`);
  }
  console.log("");
}

console.log("═".repeat(72));
console.log("Totals across 4 calls:");
console.log(`  input_tokens:               ${totalIn}`);
console.log(`  output_tokens:              ${totalOut}`);
console.log(`  cache_read_input_tokens:    ${totalCacheRead}  (90% cheaper than uncached)`);
console.log(`  cache_creation_input_tokens:${totalCacheCreate}`);
console.log("");

function parseEnv(file) {
  try {
    const text = readFileSync(file, "utf-8");
    const out = {};
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      out[key] = val;
    }
    return out;
  } catch {
    return {};
  }
}
