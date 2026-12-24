import { lstatSync, readlinkSync } from "node:fs";
import {
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
  win32,
} from "node:path";

interface LocalTarget {
  kind: "file" | "directory" | "missing" | "invalid";
  path: string;
}

function isOutside(path: string): boolean {
  return path === ".." || path.startsWith(`..${sep}`) || isAbsolute(path);
}

// Inspect each component before descending. A missing file below an external
// symlink must be ignored, even though realpath on the full path would fail.
function inspect(
  root: string,
  absolute: string,
  hops = 0,
): LocalTarget["kind"] | undefined {
  const local = relative(root, absolute);
  if (isOutside(local)) return;
  if (hops > 40) return "invalid";

  const parts = local.split(sep);
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const info = lstatSync(current, { throwIfNoEntry: false });
    if (!info) return "missing";

    if (info.isSymbolicLink()) {
      const destination = resolve(dirname(current), readlinkSync(current));
      const remaining = parts.slice(index + 1);
      return inspect(root, join(destination, ...remaining), hops + 1);
    }
    if (!info.isDirectory()) {
      return info.isFile() && index === parts.length - 1 ? "file" : "missing";
    }
  }
  return "directory";
}

// Resolve from the document, but use the canonical project root for containment.
export function resolvePath(
  root: string,
  url: string,
  baseDir = ".",
): LocalTarget | undefined {
  const raw = url.split(/[?#]/, 1)[0];
  if (!raw || /^[a-z][a-z0-9+.-]*:/i.test(raw) || win32.isAbsolute(raw)) return;
  if (/\{\{[^{}]+\}\}/.test(raw)) return;

  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return { kind: "invalid", path: raw };
  }
  if (decoded.includes("\0")) return { kind: "invalid", path: raw };
  if (win32.isAbsolute(decoded) || /^[a-z]:/i.test(decoded)) return;

  const absolute = resolve(root, baseDir, decoded);
  const kind = inspect(root, absolute);
  if (!kind) return;

  const path = relative(root, absolute).split(sep).join("/") || ".";
  return { kind, path };
}
