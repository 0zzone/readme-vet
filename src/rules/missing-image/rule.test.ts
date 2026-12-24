import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { parseReadme } from "../../core/parser.js";
import { missingImage } from "./rule.js";

let root: string;
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), "readme-vet-images-")));
  mkdirSync(join(root, "assets"));
  writeFileSync(join(root, "assets/logo dark.svg"), "<svg/>");
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function check(markdown: string) {
  const { targets } = parseReadme(markdown);
  return missingImage.run({ root, baseDir: ".", targets });
}

function fixture(name: string) {
  return readFileSync(
    new URL(`./fixtures/${name}.md`, import.meta.url),
    "utf8",
  );
}

it("accepts local files and ignores non-image links and unsupported images", () => {
  expect(check(fixture("valid"))).toEqual([]);
});

it("skips placeholders in image paths but still checks static paths", () => {
  const markdown = [
    "![Chart](images/{{version}}.png)",
    "![Logo]({{assets}}/logo.svg)",
    "![Icon](icon.svg#{{symbol}})",
  ].join("\n");
  expect(check(markdown)).toMatchObject([
    { line: 3, message: 'Image "icon.svg" does not exist.' },
  ]);
});

it("distinguishes missing files, directories and malformed paths", () => {
  expect(check(fixture("invalid"))).toEqual([
    {
      ruleId: "missing-image",
      line: 3,
      column: 5,
      message: 'Image "assets/missing logo.png" does not exist.',
    },
    {
      ruleId: "missing-image",
      line: 4,
      column: 1,
      message: 'Image "assets" points to a directory.',
    },
    {
      ruleId: "missing-image",
      line: 5,
      column: 1,
      message: 'Invalid local image path "bad%ZZ.png".',
    },
  ]);
});

it("reports a linked image at the image marker only", () => {
  expect(check("[![Badge](missing.png)](docs)")).toEqual([
    {
      ruleId: "missing-image",
      line: 1,
      column: 2,
      message: 'Image "missing.png" does not exist.',
    },
  ]);
});

it("ignores an image reached through an outside directory link", () => {
  symlinkSync(join(root, ".."), join(root, "outside"), "junction");
  expect(check("![Logo](outside/missing.png)")).toEqual([]);
});
