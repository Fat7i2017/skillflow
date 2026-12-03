# Security policy

## Report privately

Use [Report a vulnerability](https://github.com/Fat7i2017/skillflow/security/advisories/new). Include the affected version, reproduction steps with sample data, expected impact, and a possible fix. Do not put credentials or personal skills in a report. Please avoid public exploit details until the maintainer has assessed the report. This community project has no guaranteed response time.

## Supported version

Security fixes target the latest 0.1.x release and main. This is an early preview; no independent security audit has been completed.

## Data boundaries

The GitHub Pages edition is a static editor. Drafts and attachments are stored in the browser's local storage. They are not encrypted by Skillflow. Clearing site data removes the draft. Export a graph for backup; imported skills can contain private or malicious instructions. Review files before installing them in ChatGPT, Claude, or Codex. Skillflow does not execute scripts, install skills, hold model API keys, or authenticate to an assistant.

The local development/LAN edition has a separate file-saving API. LAN mode lets anyone on the trusted network who can reach the URL read and edit the shared graph. It has no user login or write-conflict protection. Do not expose the development server to the internet or use it for multi-user hosting. GitHub Pages does not provide this API or access to the owner Mac.

## Maintainer release checks

Before publishing: inspect the full tracked history for credentials and personal files, run lint and both builds, audit dependencies, inspect the static artifact, and test browser save/reload/export. Review dependency updates before merging. Keep workflow permissions minimal and pin third-party actions. Never add secrets to Vite client environment variables; client bundles are public.
