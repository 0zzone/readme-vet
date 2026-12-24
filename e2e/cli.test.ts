import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, it } from "vitest";
import pkg from "../package.json" with { type: "json" };

const cli = fileURLToPath(new URL("../dist/cli/cli.js", import.meta.url));
let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "readme-vet-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function run(...args: string[]) {
  const { status, stdout, stderr, error } = spawnSync(
    process.execPath,
    [cli, ...args],
    {
      cwd: root,
      encoding: "utf8",
    },
  );
  if (error) throw error;
  return { status, stdout, stderr };
}

it("shows help without a project", () => {
  expect(run("--help")).toEqual({
    status: 0,
    stdout: expect.stringContaining("Usage: readme-vet"),
    stderr: "",
  });
});

it("prints the package version without a project", () => {
  expect(run("--version")).toEqual({
    status: 0,
    stdout: `${pkg.version}\n`,
    stderr: "",
  });
});

it("checks a skill directory without a root README or manifest", () => {
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs/release.md"), "[Unscanned](missing.md)");
  mkdirSync(join(root, ".agents/skills/release"), { recursive: true });
  writeFileSync(
    join(root, ".agents/skills/release/SKILL.md"),
    [
      "[Release guide](../../../docs/release.md)",
      "[Checklist](references/checklist.md)",
      "![Workflow](assets/workflow.png)",
    ].join("\n"),
  );
  expect(run(".agents/skills/")).toEqual({
    status: 1,
    stdout: [
      '.agents/skills/release/SKILL.md:2 [broken-link] File ".agents/skills/release/references/checklist.md" does not exist.',
      '.agents/skills/release/SKILL.md:3 [missing-image] Image ".agents/skills/release/assets/workflow.png" does not exist.',
      "2 issues found.",
      "",
    ].join("\n"),
    stderr: "",
  });
});

it("selects one file or reports all issues in file and source order", () => {
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs/setup.Md"), "![Logo](logo.svg) [API](api.md)");
  writeFileSync(join(root, "AGENTS.md"), "# Tools\n\n[Install](install.md)");
  const first = 'AGENTS.md:3 [broken-link] File "install.md" does not exist.';
  expect(run("AGENTS.md")).toEqual({
    status: 1,
    stdout: `${first}\n1 issue found.\n`,
    stderr: "",
  });
  expect(run("--all")).toEqual({
    status: 1,
    stdout: [
      first,
      'docs/setup.Md:1 [missing-image] Image "docs/logo.svg" does not exist.',
      'docs/setup.Md:1 [broken-link] File "docs/api.md" does not exist.',
      "3 issues found.",
      "",
    ].join("\n"),
    stderr: "",
  });
  writeFileSync(join(root, "docs/logo.svg"), "");
  writeFileSync(join(root, "docs/api.md"), "");
  expect(run("docs/")).toEqual({
    status: 0,
    stdout: "0 issues found.\n",
    stderr: "",
  });
});

it("checks only static paths in a release template", () => {
  const template = ".github/RELEASE_TEMPLATE.md";
  mkdirSync(join(root, ".github"));
  writeFileSync(
    join(root, template),
    [
      "[Download]({{assets}}/app-{{version}}.zip)",
      "[All release assets]({{release}})",
      "![Chart](images/{{version}}.png)",
      "[Guide](guide.md)",
    ].join("\n"),
  );

  expect(run(template)).toEqual({
    status: 1,
    stdout:
      '.github/RELEASE_TEMPLATE.md:4 [broken-link] File ".github/guide.md" does not exist.\n1 issue found.\n',
    stderr: "",
  });

  writeFileSync(join(root, ".github/guide.md"), "# Guide");
  expect(run(template)).toEqual({
    status: 0,
    stdout: "0 issues found.\n",
    stderr: "",
  });
});

it("skips vendored documents without hiding broken links in project docs", () => {
  mkdirSync(join(root, "docs"));
  mkdirSync(join(root, "native/vendor/notify"), { recursive: true });
  writeFileSync(join(root, "docs/guide.md"), "[Setup](setup.md)");
  writeFileSync(
    join(root, "native/vendor/notify/README.md"),
    "[Upgrade](docs/UPGRADING.md)",
  );
  const setup =
    'docs/guide.md:1 [broken-link] File "docs/setup.md" does not exist.';
  expect(run("--all")).toEqual({
    status: 1,
    stdout: [
      setup,
      'native/vendor/notify/README.md:1 [broken-link] File "native/vendor/notify/docs/UPGRADING.md" does not exist.',
      "2 issues found.",
      "",
    ].join("\n"),
    stderr: "",
  });

  const args = ["--all", "--ignore", "vendor/"];
  expect(run(...args)).toEqual({
    status: 1,
    stdout: `${setup}\n1 issue found.\n`,
    stderr: "",
  });
  writeFileSync(join(root, "docs/setup.md"), "# Setup");
  expect(run(...args)).toEqual({
    status: 0,
    stdout: "0 issues found.\n",
    stderr: "",
  });
});

it("combines directory exclusions and still checks links into excluded directories", () => {
  for (const dir of ["docs/drafts", "docs/legacy"]) {
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, "notes.md"), "[Broken](missing.md)");
  }
  writeFileSync(join(root, "docs/guide.md"), "[Old guide](legacy/old.md)");
  expect(
    run("docs/", "--ignore", "drafts/", "--ignore", "docs/legacy/"),
  ).toEqual({
    status: 1,
    stdout:
      'docs/guide.md:1 [broken-link] File "docs/legacy/old.md" does not exist.\n1 issue found.\n',
    stderr: "",
  });
});

it("applies root and nested ignore rules while scanning hidden directories", () => {
  writeFileSync(join(root, ".gitignore"), "*.tmp.md\n/.claude/drafts/\n");
  for (const dir of [".git", ".claude/node_modules", ".claude/drafts"]) {
    mkdirSync(join(root, dir), { recursive: true });
    writeFileSync(join(root, dir, "skip.md"), "[Broken](missing.md)");
  }
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, ".github/skip.tmp.md"), "[Broken](missing.md)");
  writeFileSync(join(root, ".claude/.gitignore"), "!keep.tmp.md\n");
  writeFileSync(join(root, ".claude/keep.tmp.md"), "![Logo](logo.png)");
  writeFileSync(
    join(root, ".github/pull_request_template.MD"),
    "[Code](CODE_OF_CONDUCT.md)",
  );
  writeFileSync(join(root, "CODE_OF_CONDUCT.md"), "# Code of conduct");

  const logo =
    '.claude/keep.tmp.md:1 [missing-image] Image ".claude/logo.png" does not exist.';
  expect(run("--all")).toEqual({
    status: 1,
    stdout: [
      logo,
      '.github/pull_request_template.MD:1 [broken-link] File ".github/CODE_OF_CONDUCT.md" does not exist.',
      "2 issues found.",
      "",
    ].join("\n"),
    stderr: "",
  });
  expect(run(".claude/")).toEqual({
    status: 1,
    stdout: `${logo}\n1 issue found.\n`,
    stderr: "",
  });
  expect(run(".github/skip.tmp.md")).toEqual({
    status: 1,
    stdout:
      '.github/skip.tmp.md:1 [broken-link] File ".github/missing.md" does not exist.\n1 issue found.\n',
    stderr: "",
  });
});

it("skips symlinks during discovery and rejects an explicit path through one", ({
  onTestFinished,
}) => {
  const outside = mkdtempSync(join(tmpdir(), "readme-vet-outside-"));
  onTestFinished(() => rmSync(outside, { recursive: true, force: true }));
  writeFileSync(join(outside, "guide.md"), "[Broken](missing.md)");
  mkdirSync(join(root, "docs"));
  symlinkSync(outside, join(root, "external"), "junction");
  writeFileSync(
    join(root, "docs/start.md"),
    "[Guide](../external/missing.md) ![Logo](../external/logo.png)",
  );

  expect(run("--all")).toEqual({
    status: 0,
    stdout: "0 issues found.\n",
    stderr: "",
  });
  expect(run("external/guide.md")).toEqual({
    status: 2,
    stdout: "",
    stderr: expect.stringContaining("external"),
  });
});

it("checks scripts only in the root README and keeps the default scan local to that file", () => {
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "package.json"), "{}");
  writeFileSync(join(root, "README.md"), "~~~sh\nnpm run start\n~~~");
  writeFileSync(
    join(root, "docs/README.md"),
    "~~~sh\npnpm run nested\n~~~\n[API](api.md)",
  );

  const script =
    'README.md:2 [missing-script] Script "start" is missing from package.json.';
  const link =
    'docs/README.md:4 [broken-link] File "docs/api.md" does not exist.';
  const rootOnly = {
    status: 1,
    stdout: `${script}\n1 issue found.\n`,
    stderr: "",
  };
  expect(run()).toEqual(rootOnly);
  expect(run("README.md")).toEqual(rootOnly);
  expect(run("--all")).toEqual({
    status: 1,
    stdout: `${script}\n${link}\n2 issues found.\n`,
    stderr: "",
  });
});

it.each([
  { args: ["missing.md"], message: "Path missing.md does not exist." },
  {
    args: ["notes.txt"],
    message: "Expected a Markdown file or directory at notes.txt.",
  },
  { args: ["../"], message: "Expected a path inside the project." },
  { args: ["--all", "docs/"], message: "Expected at most one option or path." },
  { args: ["--all", "--ignore"], message: "--ignore requires a pattern" },
  { args: ["--ignore", "vendor/"], message: "--all or a directory" },
  { args: ["notes.md", "--ignore", "*.md"], message: "--all or a directory" },
])("reports invalid input $args on stderr", ({ args, message }) => {
  writeFileSync(join(root, "notes.txt"), "");
  writeFileSync(join(root, "notes.md"), "");
  expect(run(...args)).toEqual({
    status: 2,
    stdout: "",
    stderr: expect.stringContaining(message),
  });
});

it("reports both installation errors and passes after fixing the script and guide", () => {
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({ scripts: { start: "touch marker" } }),
  );
  const path = join(root, "README.md");
  const source =
    "# Installation\n\n```bash\nnpm run dev\n```\n\n[Guide](./docs/setup.md)\n";
  writeFileSync(path, source);
  const failure = {
    status: 1,
    stdout:
      'README.md:4 [missing-script] Script "dev" is missing from package.json.\nREADME.md:7 [broken-link] File "docs/setup.md" does not exist.\n2 issues found.\n',
    stderr: "",
  };
  expect(run()).toEqual(failure);
  expect(run()).toEqual(failure);

  writeFileSync(path, source.replace("run dev", "run start"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs/setup.md"), "# Guide");
  expect(run()).toEqual({ status: 0, stdout: "0 issues found.\n", stderr: "" });
  expect(existsSync(join(root, "marker"))).toBe(false);
});

it("never runs shell commands and treats an absent scripts field as empty", () => {
  writeFileSync(join(root, "package.json"), "{}");
  writeFileSync(
    join(root, "README.md"),
    [
      "~~~sh",
      "npm run nope || node -e \"require('fs').writeFileSync('marker','')\"",
      "pnpm run build:docs # build locally",
      "~~~",
    ].join("\n"),
  );
  expect(run()).toEqual({
    status: 1,
    stdout:
      'README.md:3 [missing-script] Script "build:docs" is missing from package.json.\n1 issue found.\n',
    stderr: "",
  });
  expect(existsSync(join(root, "marker"))).toBe(false);
});

it("checks local paths without a package manifest and skips script checking", () => {
  writeFileSync(
    join(root, "README.md"),
    "[Guide](guide.md)\n![Logo](logo.svg)\n\n~~~sh\nnpm run dev\n~~~\n",
  );

  expect(run()).toEqual({
    status: 1,
    stdout: [
      'README.md:1 [broken-link] File "guide.md" does not exist.',
      'README.md:2 [missing-image] Image "logo.svg" does not exist.',
      "2 issues found.",
      "",
    ].join("\n"),
    stderr: "",
  });

  writeFileSync(join(root, "guide.md"), "# Guide");
  writeFileSync(join(root, "logo.svg"), "<svg/>");
  expect(run()).toEqual({ status: 0, stdout: "0 issues found.\n", stderr: "" });
});

it("reports a missing README or an invalid manifest on stderr with code 2", () => {
  expect(run()).toEqual({
    status: 2,
    stdout: "",
    stderr: expect.stringContaining("README.md"),
  });
  writeFileSync(join(root, "README.md"), "# Demo");
  for (const manifest of [
    "{",
    "null",
    '{"scripts": []}',
    '{"scripts":{"dev":42}}',
  ]) {
    writeFileSync(join(root, "package.json"), manifest);
    expect(run()).toEqual({
      status: 2,
      stdout: "",
      stderr: expect.stringContaining("package.json"),
    });
  }
});

it("reports a non-regular manifest on stderr with code 2", () => {
  writeFileSync(join(root, "README.md"), "# Demo");
  mkdirSync(join(root, "package.json"));
  expect(run()).toEqual({
    status: 2,
    stdout: "",
    stderr: expect.stringContaining("package.json must be a regular file"),
  });
});

it("orders issues from different rules by line and column", () => {
  writeFileSync(join(root, "package.json"), "{}");
  writeFileSync(
    join(root, "README.md"),
    [
      "[First](z.md) [Second](a.md)",
      "~~~bash",
      "pnpm run build",
      "~~~",
      "[Last](%GG.md)",
    ].join("\n"),
  );
  expect(run()).toEqual({
    status: 1,
    stdout: [
      'README.md:1 [broken-link] File "z.md" does not exist.',
      'README.md:1 [broken-link] File "a.md" does not exist.',
      'README.md:3 [missing-script] Script "build" is missing from package.json.',
      'README.md:5 [broken-link] Invalid local path "%GG.md".',
      "4 issues found.",
      "",
    ].join("\n"),
    stderr: "",
  });
});

it("reports a missing linked image once and passes when its file exists", () => {
  writeFileSync(join(root, "package.json"), "{}");
  writeFileSync(
    join(root, "README.md"),
    "[![Logo](assets/logo.svg)](./assets/)\n",
  );
  mkdirSync(join(root, "assets"));

  expect(run()).toEqual({
    status: 1,
    stdout:
      'README.md:1 [missing-image] Image "assets/logo.svg" does not exist.\n1 issue found.\n',
    stderr: "",
  });

  writeFileSync(join(root, "assets/logo.svg"), "<svg/>");
  expect(run()).toEqual({ status: 0, stdout: "0 issues found.\n", stderr: "" });
});
