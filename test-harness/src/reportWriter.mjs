// Markdown report writer.
// Takes a structured RunRecord produced by runPersonaScenario and emits a single
// Markdown file under HARNESS_REPORTS_DIR. The shape stays stable so a future
// (c)-mode aggregator can parse many reports without code changes.

import fs from "node:fs";
import path from "node:path";

export function writeReport(runRecord, reportsDir) {
  fs.mkdirSync(reportsDir, { recursive: true });
  const stamp = new Date(runRecord.startedAt).toISOString().replace(/[:.]/g, "-");
  const filename = `${stamp}__${runRecord.personaId}__${runRecord.scenarioId}.md`;
  const filePath = path.join(reportsDir, filename);

  const md = renderMarkdown(runRecord);
  fs.writeFileSync(filePath, md, "utf8");
  return filePath;
}

function renderMarkdown(r) {
  const lines = [];
  lines.push(`# Harness run — ${r.personaId} × ${r.scenarioId}`);
  lines.push("");
  lines.push(`- **Started:** ${r.startedAt}`);
  lines.push(`- **Ended:**   ${r.endedAt}`);
  lines.push(`- **Duration:** ${Math.round((Date.parse(r.endedAt) - Date.parse(r.startedAt)) / 1000)}s`);
  lines.push(`- **Steps taken:** ${r.steps.length}`);
  lines.push(`- **Exit reason:** ${r.exitReason}`);
  lines.push(`- **Claude calls:** ${r.claudeCallCount}`);
  lines.push(`- **Success criteria met:** ${r.successCriteriaMet ? "yes" : "no"}`);
  lines.push("");

  lines.push("## Step-by-step");
  lines.push("");
  if (r.steps.length === 0) {
    lines.push("_(no steps — persona quit before acting or the harness failed to start)_");
  } else {
    r.steps.forEach((s, i) => {
      lines.push(`### Step ${i + 1} · \`${s.action}\`${s.target ? ` → \`${s.target}\`` : ""}`);
      lines.push("");
      lines.push(`- **Screen:** ${s.snapshot?.screen ?? "?"}`);
      lines.push(`- **Persona reasoning:** ${s.rationale}`);
      if (s.friction_flags && s.friction_flags.length > 0) {
        lines.push(`- **Friction flags:** ${s.friction_flags.map((f) => `\`${f}\``).join(", ")}`);
      }
      if (s.executionResult && !s.executionResult.ok) {
        lines.push(`- **⚠ Execution failed:** ${s.executionResult.error}`);
      }
      lines.push(`- **Dwell:** ${s.executionResult?.dwellMs ?? 0}ms`);
      lines.push("");
    });
  }

  if (r.feedback) {
    lines.push("## Feedback");
    lines.push("");

    if (r.feedback.ratings) {
      lines.push("### Ratings (1–5)");
      lines.push("");
      lines.push("| Axis | Score | Rationale |");
      lines.push("|---|---|---|");
      for (const [axis, val] of Object.entries(r.feedback.ratings)) {
        const score = typeof val === "object" ? val.score : val;
        const rationale = typeof val === "object" ? val.rationale ?? "" : "";
        lines.push(`| ${axis} | ${score} | ${escapeCell(rationale)} |`);
      }
      lines.push("");
    }

    if (r.feedback.per_screen && r.feedback.per_screen.length > 0) {
      lines.push("### Per-screen ratings");
      lines.push("");
      lines.push("| Screen | Clarity | Appeal | Friction | Trust | Safety | Comment |");
      lines.push("|---|---|---|---|---|---|---|");
      for (const s of r.feedback.per_screen) {
        const ra = s.ratings ?? {};
        lines.push(
          `| ${s.screen} | ${ra.clarity ?? "—"} | ${ra.appeal ?? "—"} | ${ra.friction ?? "—"} | ${ra.trustworthiness ?? "—"} | ${ra.safety_feel ?? "—"} | ${escapeCell(s.comment ?? "")} |`,
        );
      }
      lines.push("");
    }

    if (r.feedback.freeform) {
      lines.push("### Freeform");
      lines.push("");
      const ff = r.feedback.freeform;
      if (ff.standout_moment) lines.push(`- **Standout moment:** ${ff.standout_moment}`);
      if (ff.dealbreaker) lines.push(`- **Dealbreaker:** ${ff.dealbreaker}`);
      if (ff.would_recommend_to) lines.push(`- **Would recommend to:** \`${ff.would_recommend_to}\``);
      lines.push("");
    }

    if (r.feedback.retrospective) {
      lines.push("### Retrospective (in character)");
      lines.push("");
      lines.push("> " + r.feedback.retrospective.replace(/\n/g, "\n> "));
      lines.push("");
    }
  }

  lines.push("---");
  lines.push(`_Harness run for Orinoco · model: ${r.model} · harness v${r.harnessVersion}_`);
  return lines.join("\n");
}

function escapeCell(s) {
  return String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
}
