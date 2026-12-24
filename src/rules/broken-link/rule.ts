import type { MarkdownTarget } from "../../core/parser.js";
import type { Diagnostic } from "../../core/types.js";
import { resolvePath } from "../../shared/resolve-path.js";

interface Context {
  root: string;
  baseDir: string;
  targets: readonly MarkdownTarget[];
}

export const brokenLink = {
  id: "broken-link",
  run({ root, baseDir, targets }: Context): Diagnostic[] {
    const issues: Diagnostic[] = [];
    for (const { kind, url, line, column } of targets) {
      if (kind !== "link") continue;

      const target = resolvePath(root, url, baseDir);
      if (!target || target.kind === "file" || target.kind === "directory")
        continue;

      const path = JSON.stringify(target.path);
      const message =
        target.kind === "invalid"
          ? `Invalid local path ${path}.`
          : `File ${path} does not exist.`;

      issues.push({ ruleId: brokenLink.id, line, column, message });
    }
    return issues;
  },
};
