# Skillflow project brief

## Purpose

Make skills easier to understand and engineer by showing instructions as editable nodes with visible relationships. A user should be able to move between a visual map and a usable `SKILL.md` without guessing which file is authoritative.

## Product boundary

- **Skill:** a folder with `SKILL.md`, frontmatter, and optional `scripts/`, `references/`, and `assets/`.
- **Graph:** an editor document with nodes, arrows, positions, and ordering.
- **Workflow:** a reusable process that can include multiple skills and execution rules. This is a future document type; it should not be silently treated as one skill.

The `SKILL.md` export is the agent-readable artifact. The `.skillflow.json` sidecar is the editable visual artifact. Arrows are visual guidance today; they do not execute steps or change the exported Markdown order. Nonlinear connections are also listed in a generated **Flow connections** Markdown section so their meaning remains visible without the graph. Section order comes from each node's `order` field.

## Existing UI research and decision

| Candidate | Fit | Decision |
| --- | --- | --- |
| [React Flow / xyflow](https://github.com/xyflow/xyflow) | MIT library with custom React nodes, edges, pan, zoom, selection, and serialization. Its [Vite template](https://github.com/xyflow/vite-react-flow-template) is a small starting point. | **Use it**. We can build skill-specific behavior around the canvas. |
| [Rete.js](https://github.com/retejs/rete) | MIT framework aimed at processing graphs and visual programming. | Revisit if the product becomes an executable workflow engine. |
| [LiteGraph.js](https://github.com/jagenjo/litegraph.js) | MIT graph editor and engine using Canvas2D. | Less direct fit for rich form controls inside skill nodes. |

React Flow's [custom nodes](https://reactflow.dev/learn/customization/custom-nodes), [save/restore example](https://reactflow.dev/examples/interaction/save-and-restore), and [built-in interactions](https://reactflow.dev/) cover the canvas behavior required by the first release. This is a library integration, not a fork of the whole xyflow monorepo.

## Canvas interaction direction

The canvas occupies the workspace. A narrow tool rail opens the step list or inspector only when needed. Node inputs are on the left and outputs on the right, following [Figma Weave's left-to-right flow](https://help.figma.com/hc/en-us/articles/42847574436119-Workflow-lab-New-tools-more-expression-with-Figma-Motion-Figma-Weave-and-shaders). Double-click or right-click the pane to add a node; dragging a connection into empty space opens the same picker, using [React Flow's add-on-edge-drop pattern](https://reactflow.dev/examples/nodes/add-node-on-edge-drop). Shift+Delete or the inspector's button deletes a middle node and reconnects its predecessors to its successors, reflecting the behavior in the [Figma Weave changelog](https://weave.figma.com/change-log).

This is an interaction reference, not an exact Weave clone. Node alignment guides, grouping, reusable node libraries, and richer media nodes are still future work.

## Implemented editor

- Import a basic Codex `SKILL.md` with one-line `name` and `description` frontmatter.
- Show level-two Markdown sections as connected nodes; split standalone numbered lists and checklist-like bullet sections into individual blocks.
- Edit metadata, opening instructions, section titles, and section bodies.
- Add, connect, move, reorder, delete, and search steps.
- Preview and export a valid `SKILL.md` and a reimportable graph file.
- Save a local browser draft.
- Auto-save the graph to the server owner's `data/skillflow.json` so another computer on the same Wi-Fi can edit it.
- Offer a `/` integration picker and show selected tags on nodes.
- Use dark mode by default, with a light-mode toggle and bundled Material Symbols icons.
- Offer 12 searchable block types: Instruction, Trigger, Input, Check, Output, Reference, App / tool, Script, Reusable skill, Decision, Parallel, and Merge.
- Label connections in the arrow inspector; validate branch and resource requirements before export.
- Download a skill ZIP or save a revisioned skill folder on the server owner's Mac, including attached scripts, references, assets, and `agents/openai.yaml`.
- Migrate saved version 1 graphs to version 2 when loaded.

## Known limits

- Import targets one-line `name` and `description` values. Complex YAML, multiline scalars, and `##` headings inside code blocks need a real Markdown/YAML parser before fidelity can be promised.
- List splitting handles standalone top-level numbered lists and bullet lists under step-like headings. Mixed prose, tables, reference lists, and nested lists remain in their section block.
- Importing a `SKILL.md` handles its text body; it does not import sibling scripts, references, assets, or `agents/openai.yaml`. Users can attach files to a package in Skill settings (1 MB per file).
- The generated Markdown connection list describes branches but is not an executable workflow format. Reimporting Markdown alone does not reconstruct custom arrow positions or branches; keep `skillflow.graph.json` for visual editing.
- The workspace currently holds one graph. The LAN server saves it to one owner-side file; there is no live collaboration or conflict detection. Reload before switching computers.
- Integration tags such as `[[app:github]]` are editor hints in Markdown. They do not verify that a connector is installed or authorize tool access.
- There is no direct ChatGPT installation, local skill-folder synchronization, or live MCP connection. Package ZIP export supports manual upload or installation.

## Next milestones

See [the prioritized roadmap](ROADMAP.md) for acceptance criteria and build order.

1. **Lossless skill import.** Parse YAML and Markdown structurally, retain unknown frontmatter and source formatting, and report round-trip changes before saving.
2. **Whole-folder import.** Open an existing skill folder with its references, scripts, assets, and UI metadata, preserving unknown files.
3. **Workflow document type.** Give Decision, Parallel, and Merge execution semantics in a separate versioned format; add reachability and dependency checks.
4. **Local skill sync.** Preview a diff against a chosen installation folder, then write from the owner Mac. Add conflict detection for two open browsers.
5. **Library and ChatGPT bridge.** Search, tag, group, version, and duplicate skills; expose a read-only MCP library before considering authenticated writes.

## Engineering rules

- Keep graph state versioned. Migrate old versions explicitly.
- Keep Markdown conversion in `src/markdown.ts`; do not mix serialization with UI components.
- Preserve source text and package files on import. Show a diff before any future write-back.
- Validate with a real existing skill before claiming round-trip support.
- Keep upstream license notices and React Flow attribution.
