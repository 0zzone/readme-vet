import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { rules } from "../rules/index.js";
import { parseReadme } from "./parser.js";

function readFile(root: string, name: string): string {
  const path = join(root, name);
  try {
    if (lstatSync(path).isFile()) return readFileSync(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      throw new Error(`Cannot read ${name} (${error.code}).`);
    }
    throw error;
  }
  throw new Error(`${name} must be a regular file.`);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScripts(value: unknown): value is Record<string, string> {
  return (
    isObject(value) &&
    Object.values(value).every((item) => typeof item === "string")
  );
}

function parseScripts(source: string): Record<string, string> {
  let manifest: unknown;
  try {
    manifest = JSON.parse(source);
  } catch {
    throw new Error("Invalid JSON in package.json.");
  }
  if (!isObject(manifest))
    throw new Error("Expected an object in package.json.");
  if (!Object.hasOwn(manifest, "scripts")) return {};
  if (!isScripts(manifest.scripts)) {
    throw new Error(
      "Expected scripts in package.json to be an object of strings.",
    );
  }
  return manifest.scripts;
}

export function checkProject(root: string) {
  const readme = parseReadme(readFile(root, "README.md"));
  const scripts = parseScripts(readFile(root, "package.json"));
  const context = { ...readme, scripts, root: realpathSync(root) };
  return rules
    .flatMap((rule) => rule.run(context))
    .sort((a, b) => a.line - b.line || a.column - b.column);
}
