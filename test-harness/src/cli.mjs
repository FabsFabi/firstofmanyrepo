#!/usr/bin/env node
// Single-run CLI: `npm run harness:run -- --persona <id> --scenario <id>`
// Calls runPersonaScenario once and writes one report. The (b)→(c) cross-product
// orchestrator is a separate ~20-line file added in (c), not this one.

import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { runPersonaScenario } from "./runPersonaScenario.mjs";
import { writeReport } from "./reportWriter.mjs";

const __filename = fileURLToPath(import.meta.url);
const HARNESS_ROOT = path.resolve(path.dirname(__filename), "..");

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--persona") args.persona = argv[++i];
    else if (a === "--scenario") args.scenario = argv[++i];
    else if (a === "--headed") args.headed = true;
    else if (a === "--model") args.model = argv[++i];
    else if (a === "--target-url") args.targetUrl = argv[++i];
    else if (a === "--help" || a === "-h") args.help = true;
  }
  return args;
}

function printUsage() {
  console.log(`
Orinoco harness runner

Usage:
  npm run harness:run -- --persona <id> --scenario <id> [options]

Required:
  --persona <id>        Persona id (filename in /personas/, without .json)
  --scenario <id>       Scenario id (filename in test-harness/scenarios/, without .json)

Options:
  --headed              Show a real browser window instead of running headless
  --model <id>          Override the Anthropic model (default: from .env or Haiku 4.5)
  --target-url <url>    Override HARNESS_TARGET_URL (default: http://localhost:5173)
  -h, --help            Show this help

Examples:
  npm run harness:run -- --persona curious_12 --scenario first_launch_to_first_fund
  npm run harness:run -- --persona regulator_minded --scenario first_launch_to_first_fund --headed
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.persona || !args.scenario) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  const reportsDir = process.env.HARNESS_REPORTS_DIR
    ? path.resolve(process.env.HARNESS_REPORTS_DIR)
    : path.join(HARNESS_ROOT, "reports");

  console.log(`▸ Running ${args.persona} × ${args.scenario}…`);
  const runRecord = await runPersonaScenario(args.persona, args.scenario, {
    headed: args.headed,
    model: args.model,
    targetUrl: args.targetUrl,
  });

  const reportPath = writeReport(runRecord, reportsDir);
  console.log("");
  console.log(`✓ Run complete.`);
  console.log(`  Exit reason:  ${runRecord.exitReason}`);
  console.log(`  Steps taken:  ${runRecord.steps.length}`);
  console.log(`  Claude calls: ${runRecord.claudeCallCount}`);
  console.log(`  Report:       ${path.relative(process.cwd(), reportPath)}`);

  if (runRecord.setupError) {
    console.error(`\n⚠ Harness setup error: ${runRecord.setupError}`);
    process.exit(2);
  }
  if (runRecord.feedbackError) {
    console.error(`\n⚠ Feedback generation failed: ${runRecord.feedbackError}`);
  }
}

main().catch((err) => {
  console.error("Harness crashed:", err);
  process.exit(1);
});
