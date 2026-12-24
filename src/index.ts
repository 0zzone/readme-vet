import pkg from "../package.json" with { type: "json" };
import { checkProject } from "./core/checker.js";
import { formatDiagnostics } from "./reporters/console.js";

const help = `Usage: readme-vet [--all | <file> | <directory>]

Check local links and images in Markdown. Defaults to the root README.md.
Only the root README.md is checked for scripts when package.json exists.

Targets:
  <file>         Check one Markdown file (e.g. AGENTS.md)
  <directory>    Check .md files recursively (e.g. docs/)

Options:
      --all      Check .md files recursively from the project root
  -h, --help     Show this help
  -v, --version  Print the version`;

export function runCli(args: readonly string[]) {
  const [arg] = args;
  if (args.length > 1) {
    return {
      exitCode: 2,
      message: "Expected at most one option or path. Use --help.",
    };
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
    const issues = checkProject(process.cwd(), target);
    return {
      exitCode: issues.length ? 1 : 0,
      message: formatDiagnostics(issues),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { exitCode: 2, message: `readme-vet: ${message}` };
  }
}
