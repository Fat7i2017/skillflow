# Use a Skillflow export with your assistant

Choose the assistant format in the toolbar before downloading Package. Keep a graph export as your editable source. Review instructions and attached scripts before installation.

## ChatGPT and Codex

For ChatGPT accounts with Skills uploads available, upload the ChatGPT/Codex ZIP through the Skills interface and enable it. Availability depends on plan and workspace policy. For a local Codex project, extract into `.agents/skills/<skill-name>/` so `SKILL.md` sits directly in that skill folder. `agents/openai.yaml` carries OpenAI UI metadata. [OpenAI skills guide](https://learn.chatgpt.com/docs/build-skills).

## Claude

Select Claude and download the ZIP. It contains `<skill-name>/SKILL.md` with optional supporting folders. Upload it through Claude's custom Skills interface when available. For Claude Code, extract the named folder into `.claude/skills/` in your project. The Claude export omits OpenAI UI metadata and the Skillflow graph; export the graph separately. [Create custom skills](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills), [Claude skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview).

## Verify in the host

Try a request that should activate the skill, a request that should not, and one example output. Confirm that the required tools are available and that references/scripts can be found. Skillflow validates package structure, but signed-in installation and behavior in ChatGPT and Claude have not been verified in this release. Integration tags and graph connections do not provide tool permissions or execution semantics.
