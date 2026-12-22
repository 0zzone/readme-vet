import { expect, it } from "vitest";
import { parseScripts } from "./manifest.js";

it("returns only the scripts from the manifest", () => {
  const source = '{"name":"example","scripts":{"start":"node .","test":""}}';
  expect(parseScripts(source)).toEqual({ start: "node .", test: "" });
});

it("accepts a manifest without scripts", () => {
  expect(parseScripts("{}")).toEqual({});
});

it("distinguishes malformed JSON from an invalid manifest", () => {
  expect(() => parseScripts("{")).toThrow("Invalid JSON in package.json.");
  expect(() => parseScripts("[]")).toThrow(
    "Expected an object in package.json.",
  );
});

it.each([null, [], { dev: 42 }])("rejects invalid scripts %j", (scripts) => {
  expect(() => parseScripts(JSON.stringify({ scripts }))).toThrow(
    "Expected scripts in package.json to be an object of strings.",
  );
});
