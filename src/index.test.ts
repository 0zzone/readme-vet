import { expect, it, vi } from "vitest";

it("imports the entry point without writing to stdout or stderr", async () => {
  using stdout = vi.spyOn(process.stdout, "write");
  using stderr = vi.spyOn(process.stderr, "write");

  await import("./index.js");

  expect(stdout).not.toHaveBeenCalled();
  expect(stderr).not.toHaveBeenCalled();
});
