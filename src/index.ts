import pkg from "../package.json" with { type: "json" };

const help = `Usage: readme-vet [option]

Options:
  -h, --help     Show this help
  -v, --version  Print the version`;

export function runCli(args: readonly string[]) {
  const [option] = args;
  if (args.length > 1) {
    return { exitCode: 2, message: "Expected at most one option. Use --help." };
  }

  switch (option) {
    case undefined:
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
