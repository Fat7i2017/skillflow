# Skillflow

A visual skill editor for ChatGPT, Claude, and Codex. Build a skill on a dark, canvas-first workspace, connect typed blocks, and export a portable skill package.

[Open Skillflow](https://fat7i2017.github.io/skillflow/) · [Ideas and questions](https://github.com/Fat7i2017/skillflow/discussions) · [Report a bug](https://github.com/Fat7i2017/skillflow/issues/new/choose) · [Contribute](CONTRIBUTING.md)

**Public preview — v0.1.0.** The online editor saves drafts in your current browser. Export the graph or ZIP for backup and transfer; clearing browser data removes your draft. The online edition cannot save to the owner's Mac or sync between computers. Use the local LAN edition below for owner-side storage.

## Use with ChatGPT, Claude, and Codex

Choose **ChatGPT / Codex** or **Claude** beside the Package button, then download the ZIP. Claude exports a named folder with `SKILL.md` and attachments. ChatGPT/Codex export includes `agents/openai.yaml` and the graph. You can also export plain `SKILL.md`. Installation is manual; the editor does not connect to your assistant account or run a workflow. See [assistant setup](docs/ASSISTANTS.md).

## Join the project

Share ideas and questions in Discussions, report reproducible bugs in Issues, or propose code/documentation through a pull request. Use **Watch → Custom** on GitHub to subscribe to releases or discussions, and **Subscribe** to follow one conversation. Read [Contributing](CONTRIBUTING.md), [Security](SECURITY.md), [Architecture](docs/ARCHITECTURE.md), and the [Changelog](CHANGELOG.md).

## Run locally

```bash
pnpm install --frozen-lockfile
npm run dev
```

Open the local URL printed by Vite. Build and check with `npm run build` and `npm run lint`.

## Share on the same Wi-Fi

```bash
npm run lan
```

This detects the Mac's current Wi-Fi address and prints a URL such as `http://10.x.x.x:5173/`. Open that URL in a browser on this Mac or the other computer. The server listens on all network interfaces, so it can keep running if the Mac changes Wi-Fi; use the Mac's new address after a network change. The Mac running this command owns the shared save file at `data/skillflow.json`. Every block edit is saved there after a short delay. Each browser also keeps a local draft. To stop the server, press Ctrl+C in its terminal or run `npm run stop:lan` from another terminal.

The URL changes if the Mac changes networks. Both computers should use the current URL. This version is for sequential editing: reload before switching computers, and avoid editing the same graph in two browsers at once. Anyone who can reach the LAN URL can edit this graph, so use a trusted network.

## Current workflow

1. Import a `SKILL.md` with `name` and `description` frontmatter, or start from the example. Standalone numbered steps and checklist-like bullet rules become connected blocks, while their original Markdown section heading is preserved on export.
2. Work directly on the canvas. It opens focused on the first blocks; **Fit canvas** shows the whole graph with shorter cards and clear margins. Double-click or right-click empty space to open the searchable 12-block picker. Drag from a block's right handle to another block, or drop on empty space to add a connected block. Scroll to pan, pinch or use the controls to zoom.
3. Click the edit icon or double-click a block to write its instructions on the canvas. Its title is generated from the first clause as you write; the small Material Symbol shows its type. Select a block to change its type or app, script, or reusable-skill reference in the inspector. Select an arrow to label or delete the connection. The left rail opens the step list and skill settings. Delete removes a block; Delete and reconnect (Shift+Delete, or Shift+Backspace on Mac keyboards) preserves the surrounding flow.
4. Type `/` in an instruction field to choose an integration. It inserts a tag such as `[[app:figma]]` and shows it on the node. Tags are guidance for the skill author; they do not connect or authorize an app.
5. Preview and export `SKILL.md`. Download a ZIP with `SKILL.md`, `skillflow.graph.json`, `agents/openai.yaml`, and any files you attached under `scripts/`, `references/`, or `assets/`.
6. Use **Save on this Mac** in Skill settings to make a revisioned skill folder under `data/skills/<skill-name>/`. The shared graph still saves automatically to `data/skillflow.json` after edits. Export the `.skillflow.json` graph separately to retain arrows, positions, and node order.

The shared save is an editable graph; saved package folders are separate snapshots. The editor does not install skills automatically. To use a package with ChatGPT Skills, upload the ZIP from ChatGPT's Skills interface if your account supports it. For a local Codex project, review and place the package files in its `.agents/skills/<skill-name>/` folder. See [ChatGPT connection paths](docs/BLOCKS-AND-CHATGPT.md).

## Project map

| Path | Responsibility |
| --- | --- |
| `src/model.ts` | Versioned graph data and local draft loading |
| `src/blocks.ts` | Twelve block definitions, icons, and picker groups |
| `src/components/BlockPicker.tsx` | Searchable canvas block picker |
| `src/package.ts` | Skill package validation, ZIP export, and attachments |
| `vite.config.ts` | Shared graph API and owner-side file saving |
| `data/skillflow.json` | Auto-saved graph on the server owner's computer; ignored by Git |
| `data/skills/` | Revisioned package folders saved on the owner Mac; ignored by Git |
| `src/markdown.ts` | Markdown import and export boundary |
| `src/integrations.ts` | Slash-picker catalog and tag recognition |
| `src/nodes/SkillNode.tsx` | Custom React Flow node |
| `src/App.tsx` | Editor layout and interactions |
| `scripts/` | Wi-Fi launch and stop commands |
| `docs/PROJECT.md` | Product scope, decisions, and next milestones |
| `docs/BLOCKS-AND-CHATGPT.md` | Block palette and connection paths for ChatGPT and Codex |
| `docs/ROADMAP.md` | Prioritized features and the next implementation slice |

Based on the official [React Flow Vite template](https://github.com/xyflow/vite-react-flow-template) at commit `e3a1d0cc0b41d8260fb60ae68ce873c96e342067`. The template and React Flow are MIT licensed; see `LICENSE`.

Icons use Google's [Material Symbols Rounded](https://developers.google.com/fonts/docs/material_symbols), bundled for offline use under Apache 2.0. The notice is at `public/fonts/LICENSE-MATERIAL-SYMBOLS`.
The editor's own controls, including zoom, fit, and canvas lock, use this icon set. React Flow still draws the graph edges, handles, and minimap.
