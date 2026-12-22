# broken-link

Checks direct Markdown links to files and folders relative to the root README. For example, `[Guide](./docs/setup.md#install)` checks that `docs/setup.md` exists. The heading itself is out of scope.

The checker removes the query and fragment before decoding the path. Malformed path encodings produce a diagnostic. Links outside the project, including through symlinks, are ignored. Reference links, absolute paths, anchor-only links, images and remote URLs are outside this rule.

See the [valid](fixtures/valid.md) and [invalid](fixtures/invalid.md) examples. The valid example assumes a file named `guide.md` and an `examples` directory.
