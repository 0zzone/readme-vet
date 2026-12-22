import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseReadme } from "../../core/parser.js";
import { missingScript } from "./rule.js";

function check(markdown: string, scripts: Record<string, string> = {}) {
  const { shellBlocks } = parseReadme(markdown);
  return missingScript.run({ shellBlocks, scripts });
}

function fixture(name: string) {
  return readFileSync(
    new URL(`./fixtures/${name}.md`, import.meta.url),
    "utf8",
  );
}

it("checks the root only until a directory change in each block", () => {
  expect(
    check(fixture("valid"), { start: "node .", "build:docs": "" }),
  ).toEqual([]);
});

it("keeps the script name and position before a trailing comment and across CRLF blocks", () => {
  const markdown = fixture("invalid").replace(/\r?\n/g, "\r\n");
  expect(check(markdown)).toEqual([
    {
      ruleId: "missing-script",
      line: 4,
      column: 1,
      message: 'Script "docker-prepare" is missing from package.json.',
    },
    {
      ruleId: "missing-script",
      line: 8,
      column: 3,
      message: 'Script "test:unit" is missing from package.json.',
    },
  ]);
});

it.each(["npm", "pnpm"])(
  "checks explicit %s run commands against own script keys",
  (manager) => {
    const result = check(
      `~~~sh\n$ ${manager} run test:ci.foo_bar-2\n${manager} run constructor\n~~~`,
      {
        "test:ci.foo_bar-2": "test",
      },
    );
    expect(result.map((item) => item.message)).toEqual([
      'Script "constructor" is missing from package.json.',
    ]);
  },
);

it("ignores examples, comments, options, variables, and compound commands", () => {
  const source = [
    "~~~bash",
    "# npm run dev",
    "npm run dev -- --port 3000",
    "pnpm run --silent start",
    "npm run $TASK",
    "npm run start && touch marker",
    "npm run demo#suffix",
    "pnpm dev",
    "~~~",
    "~~~js",
    'const command = "npm run dev";',
    "~~~",
  ].join("\n");
  expect(check(source)).toEqual([]);
});

it("resumes checks at the next block after cd", () => {
  const results = check(
    "~~~sh\n$ cd app\nnpm run dev\n~~~\n~~~bash\nnpm run dev\n~~~",
  );
  expect(results.map((r) => r.line)).toEqual([6]);
});

it.each(["&&", "||", "|", "\\"])(
  "skips a command continued with %s and checks the next standalone line",
  (operator) => {
    const markdown = [
      "~~~bash",
      `npm install ${operator}`,
      "# still part of the same command",
      "npm run dev",
      "pnpm run lint",
      "~~~",
    ].join("\n");

    expect(check(markdown).map((issue) => issue.line)).toEqual([5]);
  },
);
