# Contributing to Skillflow

Skillflow is a visual skill editor for ChatGPT, Claude, and Codex. Design feedback, documentation, accessibility improvements, bug reports, and code are welcome.

## Choose a place

- [Discussions](https://github.com/Fat7i2017/skillflow/discussions): ideas, questions, and examples. Search before starting a new topic.
- [Issues](https://github.com/Fat7i2017/skillflow/issues/new/choose): reproducible bugs and scoped improvements.
- [Pull requests](https://github.com/Fat7i2017/skillflow/pulls): proposed changes. Fork the repository, make a branch, and link the relevant issue. Discuss large changes first.
- [Private security reports](https://github.com/Fat7i2017/skillflow/security/advisories/new): vulnerabilities. Do not post exploit details in public issues.

Use Watch → Custom on the repository to follow releases or discussions. Use Subscribe on an individual conversation to follow that topic.

Read and follow our [code of conduct](CODE_OF_CONDUCT.md).

## Run and check

Use Node 22.12 or newer and pnpm 10.21.0:

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm build
pnpm build:pages
```

Keep changes focused. Describe the user-visible result, checks performed, and known limits. Include before/after screenshots for UI changes, using sample content only. Test import, editing, reload, and export when changing graph or package behavior. New export targets need a documented package layout and an installation check in the intended assistant.

## Project conventions

Read [the project map](docs/PROJECT.md), [architecture and data handling](docs/ARCHITECTURE.md), and [roadmap](docs/ROADMAP.md). Preserve graph migrations and upstream licenses. Use Material Symbols for controls. Keep the canvas central and the default theme dark. Do not commit personal skills, local drafts, credentials, logs, or build output.

Contributions are reviewed by the maintainer; opening a pull request does not grant write access. Submitted code is contributed under the repository's MIT license. Be respectful, stay on topic, and avoid harassment or posting private information. The maintainer may hide abusive content or restrict participation.
