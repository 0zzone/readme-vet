import type { MarkdownTarget } from "../../core/parser.js";
import type { Diagnostic } from "../../core/types.js";
import { resolvePath } from "../../shared/resolve-path.js";

interface Context {
  root: string;
  baseDir: string;
  targets: readonly MarkdownTarget[];
}

function describeFailure(
  kind: "missing" | "directory" | "invalid",
  path: string,
): string {
  const name = JSON.stringify(path);
  switch (kind) {
    case "missing":
      return `Image ${name} does not exist.`;
    case "directory":
      return `Image ${name} points to a directory.`;
    case "invalid":
      return `Invalid local image path ${name}.`;
  }
}

export const missingImage = {
  id: "missing-image",
  run({ root, baseDir, targets }: Context): Diagnostic[] {
    const issues: Diagnostic[] = [];
    for (const { kind, url, line, column } of targets) {
      if (kind !== "image") continue;

      const target = resolvePath(root, url, baseDir);
      if (!target || target.kind === "file") continue;

      issues.push({
        ruleId: missingImage.id,
        line,
        column,
        message: describeFailure(target.kind, target.path),
      });
    }
    return issues;
  },
};
