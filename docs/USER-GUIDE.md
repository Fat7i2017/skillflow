# Using Skillflow

## First canvas

1. Open [Skillflow](https://fat7i2017.github.io/skillflow/). Use the example or choose **New skill**. Export your current graph before replacing it.
2. Import a `SKILL.md` or graph JSON with the upload icon. You can try the repository's [sample skill](../examples/content-review.SKILL.md).
3. Double-click empty canvas space or right-click to choose a block. Drag from a right handle to connect it to another block. Drop on empty space to add a connected block.
4. Double-click a block or click its edit icon to write instructions. Its title is generated as you write. Select it to change its type or resource in the inspector.
5. Choose Canvas or Markdown preview in the top bar. Export the graph for future editing, and export Markdown or a package for your assistant.

## Canvas controls

| Action | Control |
| --- | --- |
| Pan | Scroll or drag empty space |
| Zoom | Pinch or use + / − |
| See every block | Fit canvas |
| Add a block | Double-click or right-click empty space |
| Edit a block | Double-click it or use its edit icon |
| Remove selection | Delete / Backspace |
| Remove and reconnect a block | Shift+Delete / Shift+Backspace |
| Close a picker or panel | Escape |
| Add an app hint | Type `/` in an instruction field |

Choose from Instruction, Trigger, Input, Check, Output, Reference, App / tool, Script, Reusable skill, Decision, Parallel, and Merge. Decision and branch blocks document the intended process; Skillflow does not execute it. Export order follows the step order, with connections described separately in Markdown.

## Files and exports

| Export | Use |
| --- | --- |
| Graph JSON | Reopen positions, connections, metadata, and attachments in Skillflow |
| SKILL.md | Read or edit the agent instructions as plain Markdown |
| ChatGPT / Codex ZIP | Root skill files, graph sidecar, OpenAI UI metadata, and attachments |
| Claude ZIP | Named skill folder containing instructions and attachments; export the graph separately |

Choose the package format beside **Package**. Attach scripts, references, or assets in Skill settings. Review scripts before installing a skill; Skillflow packages them without running them. See [assistant setup](ASSISTANTS.md).

## Saving and privacy

The online editor keeps one draft in the current browser profile. It does not sync between devices or upload your skills to the repository. Clearing site data removes the draft. Keep regular graph exports. Shared computers can expose local drafts to other people using the same browser profile.

For local/LAN saving, see [local setup](LOCAL-DEVELOPMENT.md). Before switching computers, reload the shared canvas and avoid simultaneous editing.
