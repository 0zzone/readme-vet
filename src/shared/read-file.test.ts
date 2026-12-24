import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { readProjectFile } from "./read-file.js";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "readme-vet-input-"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

it("preserves UTF-8 content and line endings", () => {
  const text = "# Démo\r\n";
  writeFileSync(join(root, "README.md"), text);
  expect(readProjectFile(root, "README.md")).toBe(text);
});

it("reports the missing filename and system error code", () => {
  expect(() => readProjectFile(root, "package.json")).toThrow(
    "Cannot read package.json (ENOENT).",
  );
});

it("rejects a directory in place of the README", () => {
  mkdirSync(join(root, "README.md"));
  expect(() => readProjectFile(root, "README.md")).toThrow(
    "README.md must be a regular file.",
  );
});

it("refuses to read outside the root through parent paths or directory symlinks", () => {
  const project = join(root, "repo");
  mkdirSync(project);
  writeFileSync(join(root, "outside.md"), "outside");
  symlinkSync(root, join(project, "docs"), "junction");
  expect(() => readProjectFile(project, "../outside.md")).toThrow();
  expect(() => readProjectFile(project, "docs/outside.md")).toThrow();
});

it.skipIf(process.platform === "win32")(
  "does not follow a symlink in place of the manifest",
  () => {
    writeFileSync(join(root, "other.json"), "{}");
    symlinkSync("other.json", join(root, "package.json"));
    expect(() => readProjectFile(root, "package.json")).toThrow(
      "package.json must be a regular file.",
    );
  },
);
