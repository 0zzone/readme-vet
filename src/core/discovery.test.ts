import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { discoverMarkdown } from "./discovery.js";

let sandbox: string;
let root: string;
beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), "readme-vet-discovery-"));
  root = join(sandbox, "repo");
  mkdirSync(root);
});
afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

function write(path: string, contents = "") {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

it("lists project-relative Markdown paths in stable order without a root README", () => {
  write("docs/z.MD");
  write("docs/a/guide.Md");
  write("docs/a.mdx");
  write("docs/a.md");
  write(".github/pull_request_template.md");
  write(".claude/notes.md");
  write(".agents/skills/release/SKILL.md");
  write("AGENTS.md");
  write("node_modules/pkg/README.md");
  write("docs/node_modules/pkg/README.md");
  write("docs/.git/hidden.md");

  expect(discoverMarkdown(root, ".")).toEqual([
    ".agents/skills/release/SKILL.md",
    ".claude/notes.md",
    ".github/pull_request_template.md",
    "AGENTS.md",
    "docs/a.md",
    "docs/a/guide.Md",
    "docs/z.MD",
  ]);
  expect(discoverMarkdown(root, "./docs/a/")).toEqual(["docs/a/guide.Md"]);
  expect(discoverMarkdown(root, "AGENTS.md")).toEqual(["AGENTS.md"]);
});

it("matches ignore patterns from the project root even for scoped scans", () => {
  write("vendor/root.md");
  write("native/vendor/notify/README.md");
  write("native/guide.md");
  write("src/rules/broken-link/fixtures/invalid.md");
  write("src/rules/missing-image/fixtures/valid.md");

  const fixtures = "src/rules/*/fixtures/";
  expect(discoverMarkdown(root, ".", ["vendor/", fixtures])).toEqual([
    "native/guide.md",
  ]);
  expect(discoverMarkdown(root, ".", ["/vendor/", fixtures])).toEqual([
    "native/guide.md",
    "native/vendor/notify/README.md",
  ]);
  expect(discoverMarkdown(root, "native/vendor/notify", ["vendor/"])).toEqual(
    [],
  );
  expect(discoverMarkdown(root, "src/rules", [fixtures])).toEqual([]);
});

it("keeps CLI exclusions independent of root and nested .gitignore rules", () => {
  write(".gitignore", "*.tmp.md\n");
  write("docs/.gitignore", "!keep.tmp.md\nprivate/\n");
  write("docs/keep.tmp.md");
  write("docs/skip.tmp.md");
  write("docs/private/notes.md");
  write("docs/guide.md");
  expect(
    discoverMarkdown(root, "docs", ["keep.tmp.md", "!skip.tmp.md"]),
  ).toEqual(["docs/guide.md"]);
});

it("applies ancestor and nested ignore rules only in their own scope", () => {
  write(".gitignore", "/docs/drafts/\n*.tmp.md\n");
  write("docs/.gitignore", "/api/private/\n!keep.tmp.md\n");
  write("docs/api/.gitignore", "generated/\n!generated/keep.md\n");
  write("docs/drafts/intro.md");
  write("docs/api/private/auth.md");
  write("docs/api/generated/keep.md");
  write("docs/api/skip.tmp.md");
  write("docs/api/keep.tmp.md");
  write("api/private/auth.md");
  write("api/keep.tmp.md");

  expect(discoverMarkdown(root, ".")).toEqual([
    "api/private/auth.md",
    "docs/api/keep.tmp.md",
  ]);
  expect(discoverMarkdown(root, "docs/api")).toEqual(["docs/api/keep.tmp.md"]);
  expect(discoverMarkdown(root, "docs/drafts")).toEqual([]);
  expect(discoverMarkdown(root, "docs/drafts/intro.md")).toEqual([
    "docs/drafts/intro.md",
  ]);
});

it("keeps applying file rules inside a directory restored by a nested exception", () => {
  write(".gitignore", "generated/\n*.tmp.md\n");
  write("docs/.gitignore", "!generated/\n");
  write("docs/generated/guide.md");
  write("docs/generated/skip.tmp.md");
  write("other/generated/skip.md");

  expect(discoverMarkdown(root, ".")).toEqual(["docs/generated/guide.md"]);
});

it("treats directory names literally and anchors nested patterns at the right level", () => {
  write("docs/[draft]/.gitignore", "# Notes\r\n/intro.md\r\ncache/  \r\n");
  write("docs/[draft]/intro.md");
  write("docs/[draft]/v2/intro.md");
  write("docs/[draft]/v2/cache/index.md");
  expect(discoverMarkdown(root, "docs")).toEqual(["docs/[draft]/v2/intro.md"]);
});

it("distinguishes an empty scan from invalid or excluded inputs", () => {
  write("docs/readme.txt");
  write("../repo-other/guide.md");
  write(".git/config.md");
  write("docs/node_modules/lib.md");
  expect(discoverMarkdown(root, "docs")).toEqual([]);
  for (const target of [
    "",
    "missing.md",
    "docs/readme.txt",
    "../repo-other/guide.md",
    ".git/config.md",
    "docs/node_modules",
  ]) {
    expect(() => discoverMarkdown(root, target)).toThrow();
  }
});

it("skips directory symlinks and rejects them in explicit paths", () => {
  write("../outside/secret.md");
  write("docs/index.md");
  symlinkSync(join(sandbox, "outside"), join(root, "external"), "junction");
  symlinkSync(join(root, "docs"), join(root, "alias"), "junction");
  symlinkSync(root, join(root, "docs/loop"), "junction");

  expect(discoverMarkdown(root, ".")).toEqual(["docs/index.md"]);
  for (const target of ["external", "external/secret.md", "alias/index.md"]) {
    expect(() => discoverMarkdown(root, target)).toThrow();
  }
});

it.skipIf(process.platform === "win32")(
  "skips symlinked Markdown and never reads a symlinked .gitignore",
  () => {
    write("../ignore", "*.md");
    write("guide.md");
    symlinkSync("../ignore", join(root, ".gitignore"));
    symlinkSync("guide.md", join(root, "alias.md"));
    expect(discoverMarkdown(root, ".")).toEqual(["guide.md"]);
    expect(() => discoverMarkdown(root, "alias.md")).toThrow();
  },
);
