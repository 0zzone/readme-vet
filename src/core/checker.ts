import { realpathSync } from "node:fs";
import { rules } from "../rules/index.js";
import { readProjectFile } from "../shared/read-file.js";
import { parseScripts } from "./manifest.js";
import { parseReadme } from "./parser.js";
import type { Diagnostic } from "./types.js";

export function checkProject(root: string): Diagnostic[] {
  const readme = parseReadme(readProjectFile(root, "README.md"));
  const scripts = parseScripts(readProjectFile(root, "package.json"));
  const context = { ...readme, scripts, root: realpathSync(root) };

  return rules
    .flatMap((rule) => rule.run(context))
    .sort((a, b) => a.line - b.line || a.column - b.column);
}
