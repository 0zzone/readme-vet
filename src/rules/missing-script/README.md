# missing-script

This rule applies only to the root `README.md` when a root `package.json` exists. It checks standalone `npm run <name>` and `pnpm run <name>` lines in `bash`, `sh` and `shell` blocks. A leading `$` prompt and a trailing comment separated by whitespace are allowed. A missing `scripts` field counts as an empty list.

For example, `$ pnpm run build:docs # local` requires a script named `build:docs`. No command is executed.

Options, variables, shorthand commands, compound commands and inline examples are out of scope. Checks stop after a directory change in a block and resume in the next block. Only the root manifest is read.

See the [valid](fixtures/valid.md) and [invalid](fixtures/invalid.md) examples. The valid example assumes `start` and `build:docs` are defined.
