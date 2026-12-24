import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { parseReadme } from "../../core/parser.js";
import { brokenLink } from "./rule.js";

let root: string;
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "readme-vet-links-")));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function checkFixture(name: string) {
  const file = new URL(`./fixtures/${name}.md`, import.meta.url);
  const { targets } = parseReadme(readFileSync(file, "utf8"));
  return brokenLink.run({ root, baseDir: ".", targets });
}

it("accepts files and folders and ignores images and unsupported targets", () => {
  mkdirSync(join(root, "examples"));
  writeFileSync(join(root, "guide.md"), "");
  expect(checkFixture("valid")).toEqual([]);
});

it("reports each broken link at its original line and column", () => {
  expect(checkFixture("invalid")).toEqual([
    {
      ruleId: "broken-link",
      line: 3,
      column: 1,
      message: 'File "docs/setup.md" does not exist.',
    },
    {
      ruleId: "broken-link",
      line: 4,
      column: 5,
      message: 'File "hello world.md" does not exist.',
    },
    {
      ruleId: "broken-link",
      line: 4,
      column: 46,
      message: 'Invalid local path "bad%ZZ.md".',
    },
  ]);
});
