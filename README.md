<p align="center">
  <img src="docs/assets/skillflow-overview.svg" alt="Skillflow: a visual workflow from understanding a request through building and verification, with exports for ChatGPT, Claude, and Codex" width="100%" />
</p>

<h1 align="center">Skillflow</h1>
<p align="center">Build clearer AI skills on a visual canvas.</p>
<p align="center">
  <a href="https://fat7i2017.github.io/skillflow/"><strong>Open the editor</strong></a> ·
  <a href="docs/USER-GUIDE.md">User guide</a> ·
  <a href="https://github.com/Fat7i2017/skillflow/discussions">Community</a> ·
  <a href="https://github.com/Fat7i2017/skillflow/releases/tag/v0.1.0">Public preview</a>
</p>
<p align="center">
  <a href="https://github.com/Fat7i2017/skillflow/actions/workflows/ci.yml"><img src="https://github.com/Fat7i2017/skillflow/actions/workflows/ci.yml/badge.svg" alt="Build and lint status" /></a>
  <a href="https://github.com/Fat7i2017/skillflow/actions/workflows/pages.yml"><img src="https://github.com/Fat7i2017/skillflow/actions/workflows/pages.yml/badge.svg" alt="Pages deployment status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-8b7de0" alt="MIT license" /></a>
</p>

Skillflow turns Markdown instructions into connected, editable blocks. Organize a skill for **ChatGPT, Claude, or Codex**, refine it on a dark canvas, and export `SKILL.md` or an assistant-specific ZIP. The illustration above shows the workflow concept.

**Status: v0.1.0 public preview.** The editor is usable today. Direct assistant installation, cloud sync, and workflow execution are future work. Read the [current limits](#current-limits) before relying on it for production work.

## Try it in a minute

1. [Open Skillflow](https://fat7i2017.github.io/skillflow/) in your browser. No account or API key is required.
2. Start with the example, or import the [sample content-review skill](examples/content-review.SKILL.md).
3. Double-click a block to edit its instructions. Right-click empty space to add a block; drag between handles to connect steps.
4. Choose **ChatGPT / Codex** or **Claude**, then download **Package**. Export the graph too, so you can reopen the canvas later.

Your online draft stays in the current browser. Export backups regularly; clearing browser data removes the draft. The editor does not upload your skills to GitHub.

## What you can do

| Capability | Included |
| --- | --- |
| Visual editing | Pan, zoom, connect blocks, edit instructions on the canvas, and label arrows |
| Structured skills | 12 block types for instructions, inputs, checks, outputs, resources, and flow |
| Markdown | Import basic `SKILL.md`, preview the instructions, and export Markdown |
| Portable files | Export the editable graph and attach scripts, references, or assets |
| Assistant packages | ChatGPT/Codex ZIP with OpenAI UI metadata; Claude ZIP with a named skill folder |
| Local sharing | Run on a Mac and save to its shared file from computers on trusted Wi-Fi |

See the [user guide](docs/USER-GUIDE.md) and [assistant setup](docs/ASSISTANTS.md) for details. Package formats are checked; installation and activation in signed-in ChatGPT and Claude accounts still need host-level testing. Availability depends on the assistant and workspace settings.

## Run locally

Requires **Node.js 22.12+** and **pnpm 10.21.0**.

```sh
git clone https://github.com/Fat7i2017/skillflow.git
cd skillflow
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed in the terminal. Run `pnpm lint` and `pnpm build` to check a change. See [local development and LAN setup](docs/LOCAL-DEVELOPMENT.md) for shared saving, stop controls, and Pages builds.

## Join the project

Ideas, design feedback, documentation, accessibility improvements, bug reports, and code are welcome.

- **Suggest or ask:** [Discussions](https://github.com/Fat7i2017/skillflow/discussions).
- **Report a bug:** [issue forms](https://github.com/Fat7i2017/skillflow/issues/new/choose).
- **Contribute a change:** read [Contributing](CONTRIBUTING.md), fork the repository, and open a pull request.
- **Follow progress:** use **Watch → Custom** on GitHub for releases or discussions, or **Subscribe** on a conversation.
- **Report a vulnerability:** use the [private security form](https://github.com/Fat7i2017/skillflow/security/advisories/new).

Please follow our [code of conduct](CODE_OF_CONDUCT.md). The [roadmap](docs/ROADMAP.md) lists proposed work; it is not a release promise.

## Current limits

- One canvas per browser; no accounts, cloud sync, or live collaboration.
- Graph connections describe a process; they do not execute it or grant integration permissions.
- Markdown import handles a basic frontmatter/section format; full-folder import and lossless round-tripping remain future work.
- Online drafts are stored in browser local storage without application-level encryption. Keep graph backups.
- LAN mode has no authentication and is intended for trusted networks. Do not expose the development server to the internet.
- This preview has not received an independent security audit. See the [security policy](SECURITY.md).

## Project knowledge

| Guide | Purpose |
| --- | --- |
| [User guide](docs/USER-GUIDE.md) | Canvas controls, saving, and exports |
| [Assistant setup](docs/ASSISTANTS.md) | ChatGPT, Claude, and Codex package usage |
| [Architecture](docs/ARCHITECTURE.md) | Components, storage boundaries, and deployment |
| [Project brief](docs/PROJECT.md) | Product scope and engineering decisions |
| [Roadmap](docs/ROADMAP.md) | Proposed improvements and acceptance criteria |
| [Changelog](CHANGELOG.md) | Version history |

## License and credits

Skillflow is released under the [MIT license](LICENSE). Built with [React Flow](https://reactflow.dev/) and the official [React Flow Vite template](https://github.com/xyflow/vite-react-flow-template), starting at `e3a1d0cc0b41d8260fb60ae68ce873c96e342067`. Original license notices are preserved. Google Material Symbols Rounded is bundled under [Apache 2.0](public/fonts/LICENSE-MATERIAL-SYMBOLS).

An independent community project. Not affiliated with or endorsed by OpenAI, Anthropic, Google, or Figma.
