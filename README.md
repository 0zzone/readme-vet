# readme-vet

[**readme-vet**](https://www.npmjs.com/package/readme-vet) is a lightweight CLI that finds broken local links and missing images in your README, regardless of your project's language.

When a `package.json` is present, it also checks whether `npm run` and `pnpm run` commands reference existing scripts.

Run `npx readme-vet` from the project root. Checks run offline, require no configuration and never execute commands from the README.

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

Run readme-vet from the project root, alongside `README.md`. Use Node.js 22.14.0 or a newer LTS release. A root `package.json` is only required to check script references.

```sh
npx readme-vet
```

With pnpm, use `pnpm dlx readme-vet`. The first run may download the package. The check itself runs offline.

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

Paths resolve relative to the README. For example, `[Setup](./docs/setup.md#install)` checks that the file exists. It does not check the heading. The checker removes queries and fragments before decoding the path.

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
| `1`       | At least one issue was found. Diagnostics go to stdout in README order.                        |
| `2`       | The check could not run. See stderr for the input or argument error.                           |

A missing or unreadable README still prevents the check. If `package.json` exists but is unreadable, invalid, or not a regular file, the check also exits with `2`.

## License

[MIT](LICENSE) © 2026 Mattéo BONNET
