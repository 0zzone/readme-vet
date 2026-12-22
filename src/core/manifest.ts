function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScripts(value: unknown): value is Record<string, string> {
  return (
    isObject(value) &&
    Object.values(value).every((item) => typeof item === "string")
  );
}

export function parseScripts(source: string): Record<string, string> {
  let manifest: unknown;
  try {
    manifest = JSON.parse(source);
  } catch {
    throw new Error("Invalid JSON in package.json.");
  }
  if (!isObject(manifest))
    throw new Error("Expected an object in package.json.");
  if (!Object.hasOwn(manifest, "scripts")) return {};
  if (!isScripts(manifest.scripts)) {
    throw new Error(
      "Expected scripts in package.json to be an object of strings.",
    );
  }
  return manifest.scripts;
}
