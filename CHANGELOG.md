# Changelog

## 0.3.0 — 2026-12-24

### Added

- Use `--ignore <pattern>` with `--all` or a directory to exclude documents without editing `.gitignore` ([#6](https://github.com/0zzone/readme-vet/issues/6)). Repeat the option to combine patterns. Links into excluded directories are still checked.

### Fixed

- Skip Markdown links and images whose paths contain a complete template placeholder such as `{{version}}` ([#5](https://github.com/0zzone/readme-vet/issues/5)). Static paths are still checked when placeholders appear only in the label, query or fragment.

## 0.2.0 — 2026-12-24

### Added

- Check local links and images in one Markdown file, a directory or the entire project with `--all` ([#3](https://github.com/0zzone/readme-vet/issues/3)). With no arguments, readme-vet still checks only the root `README.md`.
- Recursive scans include hidden directories, respect `.gitignore` and skip symlinks, `.git/` and `node_modules/`. Diagnostics show the project-relative source path and line number.

## 0.1.2 — 2026-12-23

### Changed

- Check local Markdown links and images even when the project has no root `package.json`. In that case, skip only `missing-script`.
- Without a manifest, exit `0` means local links and images passed both checks. Exit `1` means at least one path issue was found.
- A manifest that is invalid, unreadable, or not a regular file still causes exit `2`.

Thanks to [@Eljees](https://github.com/Eljees) for contributing this fix in [#2](https://github.com/0zzone/readme-vet/pull/2)!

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
