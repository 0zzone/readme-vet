# Changelog

## Unreleased

### Changed

- If no root `package.json` exists, skip script checks and report only local link and image issues. Exit `0` means both path checks passed, `1` means a path issue was found, and a present invalid or unreadable manifest still causes exit `2`.

## 0.1.1 — 2026-12-22

### Changed

- Clarified the README introduction and how to run readme-vet from the project root.
- Updated the npm package description and added keywords and links to the repository, homepage and issue tracker.

## 0.1.0 — 2026-12-22

Initial release of readme-vet for Node.js 22.14.0 and later. Run it in the directory containing `README.md` and `package.json`. Checks run offline without executing commands from the README.

### Added

- `missing-script` flags standalone `npm run` and `pnpm run` commands that reference scripts missing from the root manifest. Checks pause after a directory change and resume in the next shell block.
- `broken-link` reports direct Markdown links to missing local files or directories.
- `missing-image` reports local Markdown images that point to missing files or directories instead of image files.
- Diagnostics include the README line number and rule ID. The CLI exits with `0` when checks pass, `1` when it finds issues and `2` when it cannot complete the check.
