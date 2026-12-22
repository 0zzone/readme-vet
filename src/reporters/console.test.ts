import { expect, it } from "vitest";
import { formatDiagnostics } from "./console.js";

it("prints each issue with its original line and a plural total", () => {
  const issues = [
    {
      line: 4,
      column: 1,
      ruleId: "missing-script",
      message: 'Script "dev" is missing from package.json.',
    },
    {
      line: 7,
      column: 3,
      ruleId: "missing-script",
      message: 'Script "build" is missing from package.json.',
    },
  ];
  expect(formatDiagnostics(issues)).toBe(
    [
      'README.md:4 [missing-script] Script "dev" is missing from package.json.',
      'README.md:7 [missing-script] Script "build" is missing from package.json.',
      "2 issues found.",
    ].join("\n"),
  );
});
