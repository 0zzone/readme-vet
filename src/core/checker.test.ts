import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { checkProject } from "./checker.js";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "readme-vet-checker-"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

it("resolves links and images from a skill while allowing links outside the scan directory", () => {
  const skill = ".agents/skills/release/SKILL.md";
  mkdirSync(join(root, ".agents/skills/release"), { recursive: true });
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs/release.md"), "[Unscanned](missing.md)");
  writeFileSync(
    join(root, skill),
    [
      "[Release guide](../../../docs/release.md)",
      "[Checklist](references/checklist.md)",
      "![Workflow](assets/workflow.png)",
    ].join("\n"),
  );

  const issues = checkProject(root, ".agents/skills/");
  expect(issues.map((issue) => issue.source)).toEqual([skill, skill]);
  expect(
    issues.map(({ line, ruleId, message }) => [line, ruleId, message]),
  ).toEqual([
    [
      2,
      "broken-link",
      'File ".agents/skills/release/references/checklist.md" does not exist.',
    ],
    [
      3,
      "missing-image",
      'Image ".agents/skills/release/assets/workflow.png" does not exist.',
    ],
  ]);
  expect(checkProject(root, skill)).toEqual(issues);

  const release = join(root, ".agents/skills/release");
  mkdirSync(join(release, "references"));
  mkdirSync(join(release, "assets"));
  writeFileSync(join(release, "references/checklist.md"), "");
  writeFileSync(join(release, "assets/workflow.png"), "");
  expect(checkProject(root, ".agents/skills/")).toEqual([]);
});

it("uses the root manifest only for the root README", () => {
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "package.json"), "invalid");
  writeFileSync(
    join(root, "docs/README.md"),
    "~~~sh\nnpm run nested\n~~~\n[Guide](guide.md)",
  );
  writeFileSync(join(root, "README.md"), "~~~sh\nnpm run start\n~~~");

  expect(checkProject(root, "docs").map((issue) => issue.message)).toEqual([
    'File "docs/guide.md" does not exist.',
  ]);
  writeFileSync(join(root, "package.json"), "{}");
  expect(checkProject(root, ".").map((issue) => issue.ruleId)).toEqual([
    "missing-script",
    "broken-link",
  ]);
  expect(checkProject(root).map((issue) => issue.ruleId)).toEqual([
    "missing-script",
  ]);
});

it("returns all three rules' diagnostics in README order", () => {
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

it("keeps path diagnostics when the package manifest is absent", () => {
  writeFileSync(
    join(root, "README.md"),
    "[Guide](guide.md)\n![Logo](logo.svg)\n\n~~~sh\nnpm run dev\n~~~\n",
  );

  expect(checkProject(root).map(({ ruleId, line }) => [ruleId, line])).toEqual([
    ["broken-link", 1],
    ["missing-image", 2],
  ]);
});
