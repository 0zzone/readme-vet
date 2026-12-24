# Contributing to readme-vet

Use Node.js 22.14.0 or a newer LTS release and pnpm 10.12.1, the version pinned in `package.json`. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm docs:check
```

The last command checks this repository's README. To report an incorrect warning, choose **Report a false positive** when opening a GitHub issue. A small example with the original Markdown fences helps us reproduce it.

## Fix a bug or add a rule

1. Start with a failing test that reproduces the problem. Keep the regression test with the fix. Run a single rule's tests with `pnpm exec vitest run src/rules/missing-script`.
2. For a new rule, follow the [missing-script example](src/rules/missing-script/). Include `rule.ts`, `rule.test.ts`, `fixtures/valid.md`, `fixtures/invalid.md` and a short README explaining what the rule skips.
3. Reuse the parsed README. Return [diagnostics](src/core/types.ts) with one-based lines and columns. Keep checks offline, never run README commands and never load code from the project being checked.
4. Register the rule in [src/rules/index.ts](src/rules/index.ts) and document it in the [README](README.md). Cover changes to CLI output or exit codes in [e2e/cli.test.ts](e2e/cli.test.ts).

## Check your changes

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm docs:check
```

Run `pnpm format` to apply formatting fixes. Rebuild before running end-to-end tests because they use the compiled CLI.

To try a recursive scan, run `node dist/cli/cli.js --all` after building. In this repository, expect exit code `1` from the Markdown fixtures under `src/rules/`. Some contain intentionally broken links and others refer to files created only during tests. Run `node dist/cli/cli.js --all --ignore 'src/rules/*/fixtures/'` to skip those fixtures or `pnpm docs:check` to check the root README.

Keep pull requests focused on one change. Describe the problem, show a small example and list the checks you ran. Use a Conventional Commit title such as `fix: preserve line numbers on Windows`.

## Test a local package

Run `pnpm pack` in the repository root. This clears `dist/` and rebuilds the CLI before creating the archive. In a separate test project containing a `README.md` and a `package.json`, install the archive by its actual path. Replace the example path below with the one printed by pnpm.

```sh
pnpm add -D /path/to/readme-vet-0.1.0.tgz
pnpm exec readme-vet --version
pnpm exec readme-vet
```

This tests the packaged binary without publishing it or fetching readme-vet by name.

## First npm release

Keep `"private": true` in `package.json` during development. Making the GitHub repository public and publishing to npm require separate approval from the maintainer.

1. Once the maintainer approves the npm release, remove `"private": true`, confirm the version and replace `Unreleased` in [CHANGELOG.md](CHANGELOG.md) with the release date.
2. Run the [project checks](#check-your-changes) from a clean checkout of the release commit. Run `pnpm pack` again and inspect the archive. It should contain only `dist/`, `package.json`, `README.md` and `LICENSE`.
3. [Install that archive locally](#test-a-local-package). Verify `--help` and `--version`. Reproduce the [README example](README.md#example) and check for exit codes 1 before the fix and 0 afterwards. Remove the test project's README and expect exit code 2.
4. After reviewing the archive, the maintainer can publish that exact file manually with `pnpm publish <path-to-archive.tgz>`. Keep publishing credentials out of pull request CI.
