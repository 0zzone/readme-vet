# missing-image

A direct Markdown image such as `![Logo](./assets/logo.svg)` must point to a local file. A missing file, a directory or a malformed path produces one diagnostic at the image location. The rule checks file existence only. It does not read or decode image contents.

Remote images, data URIs, HTML, reference-style images, absolute paths and paths outside the project are ignored. In a linked image, the surrounding link is checked separately by `broken-link`.

See the [valid](fixtures/valid.md) and [invalid](fixtures/invalid.md) examples. The fixtures assume a file named `assets/logo dark.svg`.
