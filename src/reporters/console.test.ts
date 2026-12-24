import { expect, it } from "vitest";
import { formatDiagnostics } from "./console.js";

it("prints the source path and line of each issue and a combined total", () => {
  const issues = [
    {
      source: "README.md",
      line: 4,
      column: 1,
      ruleId: "missing-script",
      message: 'Script "dev" is missing from package.json.',
    },
    {
      source: "docs/setup.md",
      line: 7,
      column: 3,
      ruleId: "broken-link",
      message: 'File "docs/guide.md" does not exist.',
    },
  ];
  expect(formatDiagnostics(issues)).toBe(
    [
      'README.md:4 [missing-script] Script "dev" is missing from package.json.',
      'docs/setup.md:7 [broken-link] File "docs/guide.md" does not exist.',
      "2 issues found.",
    ].join("\n"),
  );
});
