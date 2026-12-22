import pkg from "../package.json" with { type: "json" };
import { checkProject } from "./core/checker.js";
import { formatDiagnostics } from "./reporters/console.js";

const help = `Usage: readme-vet [option]

Check npm and pnpm run commands in README.md against package.json.

Options:
  -h, --help     Show this help
  -v, --version  Print the version`;

export function runCli(args: readonly string[]) {
  const [option] = args;
  if (args.length > 1) {
    return { exitCode: 2, message: "Expected at most one option. Use --help." };
  }

  switch (option) {
    case undefined: {
      try {
        const issues = checkProject(process.cwd());
        return {
          exitCode: issues.length ? 1 : 0,
          message: formatDiagnostics(issues),
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { exitCode: 2, message: `readme-vet: ${message}` };
      }
    }
    case "-h":
    case "--help":
      return { exitCode: 0, message: help };
    case "-v":
    case "--version":
      return { exitCode: 0, message: pkg.version };
    default:
      return {
        exitCode: 2,
        message: `Unknown option ${JSON.stringify(option)}. Use --help.`,
      };
  }
}
