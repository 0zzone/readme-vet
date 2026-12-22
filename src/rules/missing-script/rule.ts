import type { ShellLine } from "../../core/parser.js";
import type { Diagnostic } from "../../core/types.js";

interface Context {
  shellBlocks: readonly (readonly ShellLine[])[];
  scripts: Readonly<Record<string, string>>;
}

interface ScriptCall {
  name: string;
  line: number;
  column: number;
}

function cleanCommand(text: string): string {
  const withoutPrompt = text.replace(/^\$\s+/, "");
  return withoutPrompt.replace(/\s+#.*$/, "");
}

function changesDirectory(command: string): boolean {
  return /(?:^|[;&|]\s*)(?:cd|pushd|popd)(?:\s|$)/.test(command);
}

function continuesOnNextLine(command: string): boolean {
  // A trailing pipe also covers the || operator.
  return (
    command.endsWith("\\") || command.endsWith("&&") || command.endsWith("|")
  );
}

function extractScriptName(command: string): string | undefined {
  const name = /^(?:npm|pnpm)\s+run\s+([\w:.-]+)$/.exec(command)?.[1];
  return name?.startsWith("-") ? undefined : name;
}

function extractScriptCalls(block: readonly ShellLine[]): ScriptCall[] {
  const calls: ScriptCall[] = [];
  let previousCommand = "";

  for (const { text, line, column } of block) {
    const command = cleanCommand(text);
    if (command.startsWith("#")) continue;

    // After a directory change, the root package.json may no longer apply.
    if (changesDirectory(command)) break;

    if (!continuesOnNextLine(previousCommand)) {
      const name = extractScriptName(command);
      if (name) calls.push({ name, line, column });
    }

    previousCommand = command;
  }

  return calls;
}

export const missingScript = {
  id: "missing-script",
  run({ shellBlocks, scripts }: Context): Diagnostic[] {
    const issues: Diagnostic[] = [];
    const calls = shellBlocks.flatMap(extractScriptCalls);

    for (const { name, line, column } of calls) {
      if (Object.hasOwn(scripts, name)) continue;

      issues.push({
        ruleId: missingScript.id,
        line,
        column,
        message: `Script "${name}" is missing from package.json.`,
      });
    }

    return issues;
  },
};
