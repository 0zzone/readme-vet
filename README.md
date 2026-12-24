# readme-vet

[**readme-vet**](https://www.npmjs.com/package/readme-vet) is a lightweight CLI that finds broken local links and missing images in Markdown files, regardless of your project's language.

When a root `package.json` is present, it also checks whether `npm run` and `pnpm run` commands in the root `README.md` reference existing scripts.

Run `npx readme-vet` from the project root. Checks run offline, require no configuration and never execute commands from Markdown files.

## Example

A project renamed its `dev` script to `start` and moved the setup guide. The README still tells contributors to run `npm run dev` and points to the old file.

```text
$ npx readme-vet
README.md:4 [missing-script] Script "dev" is missing from package.json.
README.md:7 [broken-link] File "docs/setup.md" does not exist.
2 issues found.
```

Change the command to `npm run start` and update the link to the guide's new location. Run the check again.

```text
$ npx readme-vet
0 issues found.
```

## 🚀 Quick start

Use Node.js 22.14.0 or a newer LTS release. Run one of these commands from the project root.

```sh
npx readme-vet                  # Check only the root README.md
npx readme-vet --all            # Check Markdown throughout the project
npx readme-vet docs/            # Check docs/ and its subdirectories
npx readme-vet AGENTS.md        # Check a single file
npx readme-vet .agents/skills/  # Check Markdown under the hidden skills directory
```

With pnpm, use `pnpm dlx readme-vet`. The first run may download the package. The check itself runs offline.

Only the default command requires a root `README.md`. Directory scans and `--all` include hidden directories and match `.md` in any letter case. They respect `.gitignore` files and skip `.git/`, `node_modules/` and symlinks. You can name an ignored Markdown file explicitly.

### Exclude documents from a recursive scan

Use `--ignore <pattern>` with `--all` or a directory to skip documents without editing `.gitignore`. Repeat the option to combine patterns. Quote wildcards so your shell passes them to readme-vet unchanged.

```sh
npx readme-vet --all --ignore vendor/
npx readme-vet --all --ignore 'src/rules/*/fixtures/'
npx readme-vet docs/ --ignore drafts/ --ignore docs/legacy/
```

Patterns follow the project's root `.gitignore` conventions, even when scanning a subdirectory. For example, `vendor/` matches at any depth and `/vendor/` matches only at the project root.

Exclusions only affect which documents are scanned. If `README.md` links to `vendor/guide.md`, readme-vet still checks that the file exists even when you exclude `vendor/`.

## 📦 Install in a project

For repeated checks or CI, add readme-vet as a development dependency.

| Package manager | Install                     | Run locally            |
| --------------- | --------------------------- | ---------------------- |
| npm             | `npm install -D readme-vet` | `npx readme-vet`       |
| pnpm            | `pnpm add -D readme-vet`    | `pnpm exec readme-vet` |

Use `--help` for usage or `--version` to print the version.

## 🔍 What gets checked

| Rule                                | What triggers a report                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [`missing-script`](#shell-commands) | A standalone `npm run <name>` or `pnpm run <name>` command names a script absent from the root `package.json`. |
| [`broken-link`](#local-paths)       | A direct Markdown link points to a missing local file or directory, or its path is malformed.                  |
| [`missing-image`](#local-paths)     | A direct Markdown image points to a missing file, a directory or a malformed path.                             |

### Shell commands

When `package.json` is absent, `missing-script` is skipped. When the manifest exists but has no `scripts` field, the script list is empty.

Only fenced blocks marked `bash`, `sh` or `shell` are checked. A leading `$` prompt and a trailing comment are fine. For example, `$ pnpm run build # compile` checks the `build` script.

Each block starts at the project root. When readme-vet sees a directory change such as `cd frontend`, it skips the rest of that block because the root scripts might no longer apply. Checks resume in the next block.

Inline commands, shorthand such as `pnpm dev`, options, variables and compound commands are outside the check. A passing result says nothing about whether a script will run successfully.

### Local paths

Paths resolve relative to the Markdown file containing the link or image. A directory argument limits which documents are scanned. For example, when scanning `docs/`, a link to `../LICENSE` in `docs/setup.md` still checks the root `LICENSE` file.

The checker removes queries and fragments before decoding the path. It checks that the destination exists and skips heading validation.

readme-vet skips link and image paths that contain a complete template placeholder, such as `app-{{version}}.zip`. It never evaluates templates. Both `[{{label}}](guide.md)` and `[Guide](guide.md?v={{version}})` still check `guide.md`. Single braces and an unmatched `{{` are treated as part of the filename.

Remote URLs, absolute paths, anchor-only links, reference-style links, HTML and data URIs are ignored. Paths that leave the project, including through symlinks, are also ignored. Image contents are never inspected.

## Use in CI

After installing readme-vet, add the following entry to the `scripts` section of your `package.json`.

```json
{
  "scripts": {
    "docs:check": "readme-vet"
  }
}
```

Commit `package.json` and your lockfile so CI uses the same version as your local project.

| Package manager | Install in CI                    | Check the README     |
| --------------- | -------------------------------- | -------------------- |
| npm             | `npm ci`                         | `npm run docs:check` |
| pnpm            | `pnpm install --frozen-lockfile` | `pnpm docs:check`    |

## Exit codes

| Exit code | Meaning                                                                                        |
| --------- | ---------------------------------------------------------------------------------------------- |
| `0`       | All applicable checks passed. Without `package.json`, this covers local links and images only. |
| `1`       | Issues go to stdout in project-relative path order, then by line and column.                   |
| `2`       | The check could not run. See stderr for the input or argument error.                           |

A missing or unreadable input causes exit `2`. An unreadable, invalid or non-regular `package.json` causes exit `2` only when the scan includes the root `README.md`.

## License

[MIT](LICENSE) © 2026 Mattéo BONNET
