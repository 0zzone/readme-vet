import { expect, it, vi } from "vitest";
import pkg from "../package.json" with { type: "json" };
import { runCli } from "./index.js";

it("imports the entry point without writing to stdout or stderr", async () => {
  vi.resetModules();
  using stdout = vi.spyOn(process.stdout, "write");
  using stderr = vi.spyOn(process.stderr, "write");

  await import("./index.js");

  expect(stdout).not.toHaveBeenCalled();
  expect(stderr).not.toHaveBeenCalled();
});

it.each(["-h", "--help"])("shows usage for %s", (flag) => {
  const help = runCli([flag]);
  expect(help.exitCode).toBe(0);
  expect(help.message).toContain("Usage: readme-vet");
  expect(help.message).toContain("--all");
  expect(help.message).toContain("--ignore <pattern>");
  expect(help.message).toContain("README.md");
});

it.each(["-v", "--version"])("prints the package version for %s", (flag) => {
  expect(runCli([flag])).toEqual({ exitCode: 0, message: pkg.version });
});

it.each(["", "  ", "--ignore", "--all", "-h"])(
  "rejects %j as a missing ignore pattern",
  (value) => {
    expect(runCli(["--all", "--ignore", value])).toMatchObject({
      exitCode: 2,
      message: expect.stringContaining("--ignore requires a pattern"),
    });
  },
);

it("rejects unknown and extra arguments", () => {
  expect(runCli(["--unknown"])).toEqual({
    exitCode: 2,
    message: 'Unknown option "--unknown". Use --help.',
  });
  expect(runCli(["--help", "--unknown"]).exitCode).toBe(2);
});
