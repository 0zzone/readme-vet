import type { Diagnostic } from "../core/types.js";

export function formatDiagnostics(issues: readonly Diagnostic[]): string {
  const lines = issues.map(
    ({ line, ruleId, message }) => `README.md:${line} [${ruleId}] ${message}`,
  );
  lines.push(
    `${issues.length} ${issues.length === 1 ? "issue" : "issues"} found.`,
  );
  return lines.join("\n");
}
