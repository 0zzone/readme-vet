import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import ignore from "ignore";

const markdown = /\.md$/i;
const excluded = new Set([".git", "node_modules"]);

// Keep .gitignore rules in one matcher so a nested exception can restore a directory
// excluded by an ancestor. Patterns without an internal slash match at any depth.
function scopedPattern(prefix: string, line: string): string {
  const negative = line.startsWith("!");
  const pattern = negative ? line.slice(1) : line;
  const anchored = pattern.replace(/\/ *$/, "").includes("/");
  const glob = anchored ? pattern.replace(/^\//, "") : `**/${pattern}`;
  return `${negative ? "!" : ""}/${prefix}${glob}`;
}

function withIgnoreFile(root: string, prefix: string, parent: ignore.Ignore) {
  const file = join(root, prefix, ".gitignore");
  if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) return parent;

  const rules = ignore({ ignoreCase: false }).add(parent);
  const contents = readFileSync(file, "utf8");
  if (!prefix) return rules.add(contents);

  const literal = prefix.replace(/[\\*?[]/g, "\\$&");
  for (const line of contents.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith("#") || line.trimEnd() === "!")
      continue;
    rules.add({ pattern: scopedPattern(literal, line) });
  }
  return rules;
}

// A file is an explicit selection. Only directory scans apply .gitignore.
export function discoverMarkdown(
  root: string,
  target: string,
  ignorePatterns: readonly string[] = [],
): string[] {
  const local = relative(root, resolve(root, target));
  if (
    !target ||
    isAbsolute(local) ||
    local === ".." ||
    local.startsWith(`..${sep}`)
  ) {
    throw new Error("Expected a path inside the project.");
  }

  // Validate ancestors before inspecting any descendants, including ignore files.
  const parts = local ? local.split(sep) : [];
  const directories = [""];
  let prefix = "";
  for (const [index, part] of parts.entries()) {
    const path = prefix + part;
    if (excluded.has(part)) throw new Error(`Cannot scan ${path}.`);
    const info = lstatSync(join(root, path), { throwIfNoEntry: false });
    if (!info) throw new Error(`Path ${path} does not exist.`);
    if (info.isFile() && index === parts.length - 1 && markdown.test(path)) {
      if (ignorePatterns.length) {
        throw new Error("--ignore requires --all or a directory.");
      }
      return [path];
    }
    if (!info.isDirectory()) {
      throw new Error(`Expected a Markdown file or directory at ${path}.`);
    }
    prefix = `${path}/`;
    directories.push(prefix);
  }

  // A nested .gitignore exception must not undo an explicit CLI exclusion.
  const cliRules = ignorePatterns.length
    ? ignore({ ignoreCase: false }).add(ignorePatterns)
    : undefined;
  function isIgnored(path: string, rules: ignore.Ignore): boolean {
    return rules.ignores(path) || cliRules?.ignores(path) === true;
  }

  let rules = ignore({ ignoreCase: false });
  for (const directory of directories) {
    if (directory && isIgnored(directory, rules)) return [];
    rules = withIgnoreFile(root, directory, rules);
  }

  const files: string[] = [];
  function visit(directory: string, rules: ignore.Ignore) {
    const entries = readdirSync(join(root, directory), { withFileTypes: true });
    for (const entry of entries) {
      if (excluded.has(entry.name)) continue;
      const path = directory + entry.name;
      if (entry.isDirectory()) {
        const child = `${path}/`;
        if (!isIgnored(child, rules)) {
          visit(child, withIgnoreFile(root, child, rules));
        }
      } else if (
        entry.isFile() &&
        markdown.test(path) &&
        !isIgnored(path, rules)
      ) {
        files.push(path);
      }
    }
  }
  visit(prefix, rules);
  return files.sort();
}
