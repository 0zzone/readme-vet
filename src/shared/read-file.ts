import { lstatSync, readFileSync } from "node:fs";
import { isAbsolute, join, normalize, sep } from "node:path";

export function readProjectFile(root: string, name: string): string {
  const parts = normalize(name).split(sep);
  if (isAbsolute(name) || parts[0] === "..") {
    throw new Error("Expected a path inside the project.");
  }
  try {
    // lstat on the final file alone would follow symlinks in parent directories.
    let parent = root;
    for (const part of parts.slice(0, -1)) {
      parent = join(parent, part);
      if (!lstatSync(parent).isDirectory()) {
        throw new Error(
          `Cannot read ${name} through a non-directory or symlink.`,
        );
      }
    }
    const path = join(root, name);
    if (lstatSync(path).isFile()) return readFileSync(path, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error) {
      throw new Error(`Cannot read ${name} (${error.code}).`);
    }
    throw error;
  }
  throw new Error(`${name} must be a regular file.`);
}
