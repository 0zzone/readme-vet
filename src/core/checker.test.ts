import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { checkProject } from "./checker.js";

it("returns all three rules' diagnostics in README order", ({
  onTestFinished,
}) => {
  const root = mkdtempSync(join(tmpdir(), "readme-vet-checker-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, "package.json"), '{"scripts":{"build":"tsc"}}');
  const readme = [
    "![Logo](logo.svg) [Guide](guide.md)",
    "~~~sh",
    "npm run build",
    "npm run dev",
    "~~~",
  ];
  writeFileSync(join(root, "README.md"), readme.join("\n"));

  const issues = checkProject(root);
  expect(
    issues.map(({ ruleId, line, column }) => [ruleId, line, column]),
  ).toEqual([
    ["missing-image", 1, 1],
    ["broken-link", 1, 19],
    ["missing-script", 4, 1],
  ]);
});

it("keeps path diagnostics when the package manifest is absent", ({
  onTestFinished,
}) => {
  const root = mkdtempSync(join(tmpdir(), "readme-vet-checker-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(
    join(root, "README.md"),
    "[Guide](guide.md)\n![Logo](logo.svg)\n\n~~~sh\nnpm run dev\n~~~\n",
  );

  expect(checkProject(root).map(({ ruleId, line }) => [ruleId, line])).toEqual([
    ["broken-link", 1],
    ["missing-image", 2],
  ]);
});
