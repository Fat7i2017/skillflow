# Blocks and assistant connections

For ChatGPT, Claude, and Codex package formats and installation guidance, see [Assistant setup](ASSISTANTS.md).

## Current state

Skillflow has 12 block types. Right-click or double-click the canvas to open the searchable picker, then drag between handles to connect blocks. Select an arrow to name its branch. The graph auto-saves on the server owner's Mac in `data/skillflow.json`. Node order controls Markdown section order. Nonlinear connections are described in the generated Markdown and retained structurally in the graph; they do not execute. `[[app:...]]` tags are authoring hints, not live app connections.

## Implemented palette: 12 types

| Group | Type | Material Symbol | Purpose |
| --- | --- | --- | --- |
| Write | Instruction | `notes` | Action the agent should perform |
| Write | Trigger | `target` | When the skill applies |
| Write | Input | `input` | Required files, links, values, or context |
| Write | Check | `fact_check` | Evidence and acceptance criteria |
| Write | Output | `output` | Expected artifact and handoff |
| Resources | Reference | `description` | Guidance or source material |
| Resources | App / tool | `extension` | Named integration and intended action |
| Resources | Script | `terminal` | File in `scripts/` inside the package |
| Resources | Reusable skill | `account_tree` | Another skill by name |
| Flow | Decision | `alt_route` | Conditional branch with labeled arrows |
| Flow | Parallel | `call_split` | Start independent paths |
| Flow | Merge | `call_merge` | Join paths |

This is a starting set, not a technical ceiling. Groups, comments, and visual notes can be future canvas features without becoming agent instructions.

## Export and validation rules

1. Every type exports a labeled Markdown section. App / tool, Script, and Reusable skill also export their named resource. A tag or resource name never grants app access or proves that a skill is installed.
2. The version 2 graph stores types, arrows, labels, positions, order, and attached files. Version 1 graphs migrate when opened.
3. Decision needs two labeled outgoing arrows; Parallel needs two outgoing arrows; Merge needs two incoming arrows. Resource blocks need a resource value. Package export checks that Script paths point to attached files under `scripts/`.
4. The ZIP contains `SKILL.md`, `skillflow.graph.json`, `agents/openai.yaml`, and optional `scripts/`, `references/`, and `assets/` files. The owner Mac can save the same files under `data/skills/<skill-name>/<revision>/`.
5. Flow blocks currently document a process. They do not run it. Reachability checks, automatic execution, and whole-folder import are future work.

## Connection paths

### 1. Local Codex and ChatGPT desktop skills

Skillflow now downloads a complete skill ZIP or saves a revisioned folder on the owner Mac. To install it locally, review the package and place its files under a chosen `.agents/skills/<name>/` directory. Skillflow does not overwrite an installed skill folder. [Build skills](https://learn.chatgpt.com/docs/build-skills).

### 2. ChatGPT Skills upload

For eligible ChatGPT accounts, download the ZIP and upload it through **Plugins → Skills → Add → Upload from your computer**. ChatGPT scans uploaded skills before they become available. Availability depends on plan and workspace settings. [Skills in ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt).

### 3. A private Skillflow plugin for live access

Build a small MCP server around the owner-side library, with tools such as `list_skills`, `read_skill`, `validate_skill`, and later `save_draft`. Use a **Secure MCP Tunnel** to let ChatGPT reach the private server without exposing the Mac's LAN endpoint to the public internet. A custom MCP App can show the canvas inside ChatGPT, potentially fullscreen. This requires authentication, version checks for writes, and separate testing; the current Vite `/api/graph` endpoint is not an MCP server. [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels), [MCP server and UI quickstart](https://developers.openai.com/plugins/build/app-quickstart), [MCP App UI](https://developers.openai.com/plugins/build/chatgpt-ui).

For wider distribution, package skills and the MCP server as a plugin. A public plugin needs a stable reachable endpoint and appropriate authorization; a private tunnel is for private use and testing. [MCP server](https://developers.openai.com/plugins/concepts/mcp-server).

## Next engineering steps

1. **Whole-folder import:** preserve all source files and show a round-trip diff.
2. **Local sync:** choose an installed skill folder and preview changes before writing.
3. **Private MCP access:** expose a read-only library first; add versioned, authenticated writes and embedded canvas later.
4. **Workflow semantics:** give Decision, Parallel, and Merge execution rules in a separate workflow document type.

The editor's `/` picker is a convenient way to insert app hints. ChatGPT uses `@` to select skills or plugins in chat, while Codex uses `$` for skills; these are host invocation controls, not the same as Skillflow's `/` picker. [Build skills](https://learn.chatgpt.com/docs/build-skills).
