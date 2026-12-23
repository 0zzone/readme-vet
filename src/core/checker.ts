import { lstatSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { rules } from "../rules/index.js";
import { readProjectFile } from "../shared/read-file.js";
import { parseScripts } from "./manifest.js";
import { parseReadme } from "./parser.js";
import type { Diagnostic } from "./types.js";

function manifestIsAbsent(root: string): boolean {
  try {
    lstatSync(join(root, "package.json"));
    return false;
  } catch (error) {
    // Let the required-file reader handle every error other than absence.
    return error instanceof Error && "code" in error && error.code === "ENOENT";
  }
}

export function checkProject(root: string): Diagnostic[] {
  const readme = parseReadme(readProjectFile(root, "README.md"));
  const hasManifest = !manifestIsAbsent(root);
  const scripts = hasManifest
    ? parseScripts(readProjectFile(root, "package.json"))
    : {};
  const context = { ...readme, scripts, root: realpathSync(root) };

  return rules
    .filter((rule) => hasManifest || rule.id !== "missing-script")
    .flatMap((rule) => rule.run(context))
    .sort((a, b) => a.line - b.line || a.column - b.column);
}
