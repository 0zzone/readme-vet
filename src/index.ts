import pkg from "../package.json" with { type: "json" };
import { checkProject } from "./core/checker.js";
import { formatDiagnostics } from "./reporters/console.js";

const help = `Usage: readme-vet [<file>]
       readme-vet (--all | <directory>) [--ignore <pattern>]...

Check local links and images in Markdown. Defaults to the root README.md.
Only the root README.md is checked for scripts when package.json exists.

Targets:
  <file>                  Check one Markdown file (e.g. AGENTS.md)
  <directory>             Check .md files recursively (e.g. docs/)

Options:
      --all               Check .md files recursively from the project root
      --ignore <pattern>  Skip documents matching a root .gitignore pattern
                          Repeat for multiple patterns. Quote wildcards.
  -h, --help              Show this help
  -v, --version           Print the version

Examples:
  readme-vet --all --ignore 'src/rules/*/fixtures/'
  readme-vet docs/ --ignore drafts/ --ignore docs/legacy/`;

export function runCli(args: readonly string[]) {
  const ignorePatterns: string[] = [];
  let arg: string | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--ignore") {
      const pattern = args[++i];
      if (!pattern?.trim() || pattern.startsWith("-")) {
        return {
          exitCode: 2,
          message: "--ignore requires a pattern. Use --help.",
        };
      }
      ignorePatterns.push(pattern);
    } else if (arg === undefined) {
      arg = args[i];
    } else {
      return {
        exitCode: 2,
        message: "Expected at most one option or path. Use --help.",
      };
    }
  }

  if (ignorePatterns.length && arg === undefined) {
    return { exitCode: 2, message: "--ignore requires --all or a directory." };
  }
  if (arg === "-h" || arg === "--help") return { exitCode: 0, message: help };
  if (arg === "-v" || arg === "--version")
    return { exitCode: 0, message: pkg.version };
  if (arg?.startsWith("-") && arg !== "--all") {
    return {
      exitCode: 2,
      message: `Unknown option ${JSON.stringify(arg)}. Use --help.`,
    };
  }

  try {
    const target = arg === "--all" ? "." : arg;
    const issues = checkProject(process.cwd(), target, ignorePatterns);
    return {
      exitCode: issues.length ? 1 : 0,
      message: formatDiagnostics(issues),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { exitCode: 2, message: `readme-vet: ${message}` };
  }
}
