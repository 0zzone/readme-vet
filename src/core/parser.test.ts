import { expect, it } from "vitest";
import { parseReadme } from "./parser.js";

it("preserves the locations from the installation example", () => {
  const markdown = [
    "# Installation",
    "",
    "```bash",
    "npm run dev",
    "```",
    "",
    "[Guide](./docs/setup.md)",
  ].join("\n");

  expect(parseReadme(markdown)).toEqual({
    shellBlocks: [[{ text: "npm run dev", line: 4, column: 1 }]],
    targets: [{ kind: "link", url: "./docs/setup.md", line: 7, column: 1 }],
  });
});

it.each(["\n", "\r\n"])(
  "keeps shell blocks separate with %j endings",
  (eol) => {
    const markdown = [
      "> ~~~sh",
      "> cd frontend",
      ">",
      ">   $ pnpm run build:docs  ",
      "> ~~~",
      "",
      "```shell",
      "npm run dev # local",
      "```",
    ].join(eol);

    expect(parseReadme(markdown).shellBlocks).toEqual([
      [
        { text: "cd frontend", line: 2, column: 3 },
        { text: "$ pnpm run build:docs", line: 4, column: 5 },
      ],
      [{ text: "npm run dev # local", line: 8, column: 1 }],
    ]);
  },
);

it("ignores prose, inline code, unlabeled fences and other languages", () => {
  const markdown = [
    "Run `npm run dev` or npm run test.",
    "```js",
    'const command = "npm run dev";',
    "[Example](./ignored.md)",
    "```",
    "~~~",
    "npm run build",
    "~~~",
  ].join("\n");

  expect(parseReadme(markdown)).toEqual({ shellBlocks: [], targets: [] });
});

it("finds linked images and preserves encoded paths before resolution", () => {
  const { targets } = parseReadme(
    "A [![logo](./logo%20dark.png)](docs/?lang=en#setup)",
  );
  expect(targets).toEqual([
    { kind: "link", url: "docs/?lang=en#setup", line: 1, column: 3 },
    { kind: "image", url: "./logo%20dark.png", line: 1, column: 4 },
  ]);
});

it("ignores references, HTML, external URLs, anchors and absolute paths", () => {
  const markdown = [
    "[Guide][ref] ![logo][ref]",
    "",
    "[ref]: ./guide.md",
    "",
    '<img src="./logo.png">',
    "",
    "[Home](https://example.com) [Top](#top) [Root](/docs)",
    "![Remote](//example.com/icon.png) ![Data](data:image/png;base64,abc)",
    "[Windows](C:/docs) <https://example.com>",
  ].join("\n");
  expect(parseReadme(markdown).targets).toEqual([]);
});
