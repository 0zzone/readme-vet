import { fromMarkdown } from "mdast-util-from-markdown";

type MarkdownNode = ReturnType<typeof fromMarkdown>["children"][number];

interface Position {
  line: number;
  column: number;
}

export interface ShellLine extends Position {
  text: string;
}

export interface MarkdownTarget extends Position {
  kind: "link" | "image";
  url: string;
}

export interface ParsedReadme {
  shellBlocks: ShellLine[][];
  targets: MarkdownTarget[];
}

const lineBreak = /\r\n?|\n/;
const shellLanguages = new Set(["bash", "sh", "shell"]);

export function parseReadme(markdown: string): ParsedReadme {
  const source = markdown.split(lineBreak);
  const shellBlocks: ShellLine[][] = [];
  const targets: MarkdownTarget[] = [];

  function visit(node: MarkdownNode): void {
    const start = node.position?.start;
    if (start && node.type === "code" && shellLanguages.has(node.lang ?? "")) {
      const block: ShellLine[] = [];
      for (const [offset, value] of node.value.split(lineBreak).entries()) {
        const text = value.trim();
        if (!text) continue;

        // The fence occupies the first line. Markdown strips indentation and
        // container prefixes, so recover the column in the original line.
        const line = start.line + 1 + offset;
        const column = (source[line - 1] ?? "").lastIndexOf(text) + 1;
        block.push({ text, line, column: Math.max(1, column) });
      }
      if (block.length) shellBlocks.push(block);
    }

    if (start && (node.type === "link" || node.type === "image")) {
      const { url } = node;
      // Leave decoding, query strings and fragments to path resolution.
      if (url && !/^(?:[a-z][a-z0-9+.-]*:|[\\/#?])/i.test(url)) {
        targets.push({
          kind: node.type,
          url,
          line: start.line,
          column: start.column,
        });
      }
    }

    if ("children" in node) {
      for (const child of node.children) visit(child);
    }
  }

  for (const node of fromMarkdown(markdown).children) visit(node);
  return { shellBlocks, targets };
}
