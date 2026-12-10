# Splunk Search

Run bounded read-only SPL searches through Illinois Splunk MCP.

Claude Code and Codex load the same [skill](skills/splunk-search/SKILL.md). For live results, install and configure the Illinois Splunk MCP connector for [Claude Code](../illinois-splunk-mcp/README.md) or [Codex](../../codex/plugins/illinois-splunk-mcp/README.md). The skill calls `splunk_run_query` using the connector’s existing credentials. You can also draft or review SPL offline.

After adding the Illinois marketplace, install this plugin in Claude Code with `/plugin install splunk-search@illinois-splunk-plugins`, or in Codex with `codex plugin add splunk-search@illinois-splunk-plugins`. The [illinois-splunk-mcp](../illinois-splunk-mcp/README.md) Claude Code plugin and the [Illinois Splunk VS Code extension](../../vscode/extension/README.md) already include this skill, so you only need this plugin for Codex or if you don't use the MCP plugin.

Adapted for the Illinois MCP connector from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main). See the [Apache 2.0 license](LICENSE).
