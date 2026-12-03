# Local development and LAN use

## Requirements

- Node.js 22.12 or newer.
- pnpm 10.21.0, matching `packageManager` in package.json.
- macOS for the current Wi-Fi launch/stop scripts. The browser editor can run on other systems, but those scripts assume the Mac's `en0` network interface.

```sh
git clone https://github.com/Fat7i2017/skillflow.git
cd skillflow
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite.

## Checks and builds

```sh
pnpm lint
pnpm build
pnpm build:pages
```

`build` uses root asset paths. `build:pages` uses `/skillflow/` and disables save API requests. `dist/` is generated output and stays out of Git. CI installs from the lockfile and runs the checks. The Pages workflow publishes the static build from main.

## Share on trusted Wi-Fi

```sh
pnpm lan
```

The launcher prints the current Mac Wi-Fi address and listens on port 5173. The server computer owns `data/skillflow.json`; edits from another computer save there. Skill settings can also save revisioned packages under `data/skills/<name>/<revision>/`. These files stay outside Git.

Both computers need the current address after a Wi-Fi change. Edit sequentially and reload before switching computers. Anyone who can reach the LAN URL can read and change the shared graph. There is no login or write-conflict protection; do not forward this port to the internet. Use the Pages edition for a public editor.

Stop the server with Ctrl+C in its terminal or:

```sh
pnpm stop:lan
```

## Troubleshooting

| Problem | Check |
| --- | --- |
| Another computer cannot connect | Same trusted network, current Wi-Fi address, firewall, and port 5173 |
| Browser draft instead of shared file | The shared save API is unavailable; export a backup before restarting the local server |
| Old work on another computer | Reload before editing; concurrent edits are not merged |
| Empty canvas after clearing browser data | Import a graph backup; the Pages edition has no cloud restore |
| Package validation fails | Read the message; fill required metadata, branch labels, resource paths, and script attachments |
