import { lstatSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { rules } from "../rules/index.js";
import { readProjectFile } from "../shared/read-file.js";
import { discoverMarkdown } from "./discovery.js";
import { parseScripts } from "./manifest.js";
import { parseReadme } from "./parser.js";
import type { ProjectDiagnostic } from "./types.js";

function manifestIsAbsent(root: string): boolean {
  try {
    lstatSync(join(root, "package.json"));
    return false;
  } catch (error) {
    // Let the required-file reader handle every error other than absence.
    return error instanceof Error && "code" in error && error.code === "ENOENT";
  }
}

function checkDocument(root: string, source: string): ProjectDiagnostic[] {
  const document = parseReadme(readProjectFile(root, source));
  const checkScripts = source === "README.md" && !manifestIsAbsent(root);
  const scripts = checkScripts
    ? parseScripts(readProjectFile(root, "package.json"))
    : {};
  const context = { ...document, scripts, root, baseDir: dirname(source) };

  return rules
    .filter((rule) => checkScripts || rule.id !== "missing-script")
    .flatMap((rule) => rule.run(context))
    .sort((a, b) => a.line - b.line || a.column - b.column)
    .map((issue) => ({ ...issue, source }));
}

export function checkProject(
  root: string,
  target?: string,
  ignorePatterns?: readonly string[],
): ProjectDiagnostic[] {
  const project = realpathSync(root);
  const sources =
    target === undefined
      ? ["README.md"]
      : discoverMarkdown(project, target, ignorePatterns);
  return sources.flatMap((source) => checkDocument(project, source));
}
