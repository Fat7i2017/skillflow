# Skillflow feature roadmap

This roadmap is for a canvas-first editor used from the owner Mac and other computers on the same network. It separates **skill authoring** from **workflow execution**. A skill is a portable folder; a workflow can coordinate several skills and decisions.

## What to build first

| Priority | Feature | What it gives the user | Done when |
| --- | --- | --- | --- |
| 1 | Skill library | A small overlay to create, search, tag, duplicate, and switch between many skills without replacing the canvas | Two skills can be edited independently, reopened after a restart, and found by name or tag |
| 2 | Safe owner-side storage | Per-skill folders, revision history, restore, and a visible save state | A stale browser cannot silently overwrite newer work from the other computer; an earlier revision can be restored |
| 3 | LAN access card | Show the current network URL, a copy button, QR code, and owner Mac start/stop controls | A second computer can open the right URL after a Wi-Fi change; the owner can stop the server without hunting for a terminal |
| 4 | Whole-folder import | Open an existing `SKILL.md` with its scripts, references, assets, and `agents/openai.yaml` | Import and export preserve unknown files; a diff lists any text that changed |
| 5 | Canvas comfort | Undo/redo, duplicate, copy/paste, multi-select, keyboard shortcuts, snap guides, and one-click left-to-right layout | A user can rearrange a large graph quickly and recover an accidental edit |
| 6 | Skill test bench | Example requests that **should** and **should not** trigger a skill, plus output checks and a test log | The user can compare a new revision with the last working revision before publishing |
| 7 | Dependency-aware `/` picker | Named apps/tools with intended actions and required connection status | Export can declare supported tool dependencies in `agents/openai.yaml`; missing dependencies are reported clearly |
| 8 | Review and install | Compare a package with an installed local skill, then apply or download it | The owner chooses a destination and sees every changed file before a local install; ChatGPT upload remains a separate user action |

The first release of the library should stay **canvas-first**: a compact searchable drawer or overlay, not a permanent dashboard that shrinks the workspace.

## Canvas behavior worth borrowing

- **Arrange:** Shift-drag to constrain movement, snap guides, align/distribute, and an optional auto-layout command. Never rearrange a hand-placed graph automatically.
- **Edit:** duplicate a block or selected group, copy/paste between skills, undo/redo across text and canvas edits, and reconnect an arrow by dragging its end.
- **Navigate:** minimap search results, jump to a block, collapse a group, and fit selection. Keep labels readable as the graph grows.
- **Group:** add named frames such as “Research”, “Write”, and “Review”. A frame is visual organization; it does not become a `SKILL.md` instruction unless the user explicitly creates an instruction block.

Figma Weave currently documents Shift-drag alignment, Snap to Node, grouping, copy/paste, and delete-with-reconnect. React Flow has MIT examples for layout, subflows, context menus, and connection behavior. Some advanced React Flow examples are Pro licensed, so implement those behaviors independently or license them before copying code. [Figma Weave changelog](https://weave.figma.com/change-log) · [React Flow examples](https://reactflow.dev/examples) · [Dagre layout example](https://reactflow.dev/examples/layout/dagre)

## Skill quality features

1. **Static checks:** missing description, empty blocks, unreachable output, unlabeled decision arrows, missing script files, broken reusable-skill names, unused attachments, and duplicate skill names.
2. **Trigger examples:** store sample prompts with expected “use this skill” or “do not use this skill” outcomes. Show a checklist for manual testing in ChatGPT/Codex; do not claim a local string matcher predicts model behavior.
3. **Package preview:** show `SKILL.md`, metadata, file tree, warnings, and a diff from the last saved revision before export or install.
4. **Invocation settings:** edit display name, icon, color, default prompt, and implicit-invocation policy through a form that writes `agents/openai.yaml` while preserving unsupported YAML fields.

OpenAI's skill documentation recommends testing prompts against a description and describes `agents/openai.yaml` for appearance, invocation policy, and tool dependencies. [Build skills](https://learn.chatgpt.com/docs/build-skills)

## Blocks to consider after the library

| Candidate | Use | Rule before adding it |
| --- | --- | --- |
| Example | A concrete sample input and expected result | Package it as a test case or reference, rather than mixing it into instructions by accident |
| Template | A reusable output file or structured format | Attach the actual asset and link to it in the generated Markdown |
| Human approval | A point where the user must review or decide | Export an explicit handoff instruction; never imply the graph can pause a running agent today |
| Fallback | What to do when an app, file, or script is unavailable | Require a labeled failure path and an observable condition |

Comments, sticky notes, and frames should be **canvas annotations**, because the agent should not see them unless the user chooses to export them. A generic “AI” block would add little value without defined inputs, outputs, and a host connection.

## Connection to ChatGPT and Codex

1. **Now:** export a skill package for manual upload through ChatGPT Skills, or install reviewed files in a local Codex skill directory. The current canvas's `/` tags only describe intended apps.
2. **After dependency-aware export:** detect which named tools are required, write supported declarations to `agents/openai.yaml`, and show what is still unverified on the target account.
3. **Later:** expose the owner-side library through a read-only MCP server and a private tunnel. Add authenticated, revision-checked writes only after read access is reliable. The LAN URL by itself is not a ChatGPT connection.

ChatGPT's current Skills UI supports upload for eligible accounts, and its availability depends on workspace settings. [Skills in ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)

## Storage and release guardrails

- The Mac that starts the server remains the owner of project files. Another computer edits through the server; it does not choose arbitrary disk paths on the Mac.
- Keep start/stop controls on the owner Mac. The browser can show connection status and the current LAN URL, but a remote browser should not be able to terminate the owner's server.
- Give every skill a stable ID and revision. Save edits with an expected revision so a second browser receives a conflict view instead of overwriting newer data.
- Keep autosaved drafts, named snapshots, and installed/published packages visibly distinct.
- Back up or export the library as one archive before storage migrations. Keep migrations explicit and reversible.
- A visual Decision/Parallel/Merge graph becomes executable only in a separately versioned workflow format with real execution and failure rules.

## Suggested next implementation slice

Build **library + conflict-safe storage** together. Start with per-skill graph files and a compact library overlay, migrate the current `data/skillflow.json` into the first library item, add revision numbers to save requests, and provide a restoreable snapshot. Verify with two browsers on the LAN: edit one skill from each browser, reload, then intentionally submit a stale revision and confirm it is blocked with a clear recovery choice.
