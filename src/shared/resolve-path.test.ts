import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { resolvePath } from "./resolve-path.js";

let sandbox: string;
let root: string;
beforeEach(() => {
  sandbox = realpathSync(mkdtempSync(join(tmpdir(), "readme-vet-paths-")));
  root = join(sandbox, "repo");
  mkdirSync(root);
});
afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

it("removes queries and fragments before decoding the filename once", () => {
  writeFileSync(join(root, "guide #1%20.md"), "");
  expect(resolvePath(root, "./guide%20%231%2520.md?raw=1#%ZZ")).toEqual({
    kind: "file",
    path: "guide #1%20.md",
  });
});

it.each([
  "../outside",
  "%2e%2e/other",
  "%2Fabsolute",
  "C%3A%5Ctemp",
  "https://example.com",
  "//example.com",
  "#anchor",
])("ignores %s", (url) => {
  expect(resolvePath(root, url)).toBeUndefined();
});

it.each(["%00bad", "%GG", "%E0%A4%A"])(
  "reports invalid local path %s",
  (url) => {
    expect(resolvePath(root, url)).toEqual({ kind: "invalid", path: url });
  },
);

it("follows internal directory links and ignores external ones, even for missing descendants", () => {
  const outside = join(sandbox, "repo-other");
  const docs = join(root, "docs");
  mkdirSync(outside);
  mkdirSync(docs);
  writeFileSync(join(docs, "setup.md"), "");
  symlinkSync(docs, join(root, "guide"), "junction");
  symlinkSync(outside, join(docs, "external"), "junction");
  expect(resolvePath(root, "guide/setup.md")).toEqual({
    kind: "file",
    path: "guide/setup.md",
  });
  expect(resolvePath(root, "guide/missing.md")?.kind).toBe("missing");
  expect(resolvePath(root, "guide/external/missing.md")).toBeUndefined();
});

it.skipIf(process.platform === "win32")(
  "handles dangling symlinks and cycles without crashing",
  () => {
    symlinkSync("../absent", join(root, "escape"));
    symlinkSync("absent", join(root, "internal"));
    symlinkSync("cycle", join(root, "cycle"));
    expect(resolvePath(root, "escape")).toBeUndefined();
    expect(resolvePath(root, "internal")?.kind).toBe("missing");
    expect(resolvePath(root, "cycle")?.kind).toBe("invalid");
  },
);
