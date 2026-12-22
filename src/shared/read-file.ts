import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function readProjectFile(
  root: string,
  name: "README.md" | "package.json",
): string {
  const path = join(root, name);
  try {
    if (lstatSync(path).isFile()) return readFileSync(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      throw new Error(`Cannot read ${name} (${error.code}).`);
    }
    throw error;
  }
  throw new Error(`${name} must be a regular file.`);
}
