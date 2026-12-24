import type { ProjectDiagnostic } from "../core/types.js";

export function formatDiagnostics(
  issues: readonly ProjectDiagnostic[],
): string {
  const lines = issues.map(
    ({ source, line, ruleId, message }) =>
      `${source}:${line} [${ruleId}] ${message}`,
  );
  lines.push(
    `${issues.length} ${issues.length === 1 ? "issue" : "issues"} found.`,
  );
  return lines.join("\n");
}
