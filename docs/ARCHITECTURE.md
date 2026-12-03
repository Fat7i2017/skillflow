# Architecture and data handling

Skillflow uses React, TypeScript, Vite, and React Flow. It authors instructions as blocks and exports a skill; arrows do not execute a workflow.

| Component | Data and behavior |
| --- | --- |
| Pages edition | Static files in `dist`, hosted at `/skillflow/`; no save API |
| Browser draft | `localStorage` on the current origin and browser profile; includes attachments |
| Local dev edition | Vite plugins serve `/api/graph` and `/api/package` on the owner computer |
| Shared graph | `data/skillflow.json`; ignored by Git |
| Saved packages | `data/skills/<name>/<revision>/`; ignored by Git |
| Exports | User-downloaded Markdown, graph JSON, or skill ZIP; never sent to GitHub by the editor |

## Assistant formats

- ChatGPT / Codex ZIP: `SKILL.md`, `agents/openai.yaml`, graph sidecar, and optional attachments at the archive root.
- Claude ZIP: a named skill folder containing `SKILL.md` and optional `scripts/`, `references/`, and `assets/`. OpenAI UI metadata is omitted. Download the graph separately to keep the editable canvas.
- `SKILL.md`: shared instruction artifact. Availability, supported fields, tools, and activation differ by host. Tool tags are hints and do not authorize integrations. Installation into real ChatGPT and Claude accounts requires separate verification.

## Build and delivery

`pnpm build` builds the regular frontend. `pnpm build:pages` uses Pages mode, rewrites assets under `/skillflow/`, and disables server-save requests. CI checks pull requests with read-only permissions. The Pages workflow deploys only `dist` from main, using a separate job with Pages permissions. No personal graph data is included in the artifact.
