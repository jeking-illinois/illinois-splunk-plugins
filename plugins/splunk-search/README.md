# Splunk Search

Run bounded read-only SPL searches through Illinois Splunk MCP.

Claude Code and Codex load the same [skill](skills/splunk-search/SKILL.md). For live results, install and configure the Illinois Splunk MCP connector for [Claude Code](../illinois-splunk-mcp/README.md) or [Codex](../../codex/plugins/illinois-splunk-mcp/README.md). The skill calls `splunk_run_query` using the connector’s existing credentials. You can also draft or review SPL offline.

After adding the Illinois marketplace, install this plugin in Codex with `codex plugin add splunk-search@illinois-splunk-plugins`. In Claude Code, use `/plugin install splunk-search --marketplace jeking-illinois/illinois-splunk-plugins`.

Adapted for the Illinois MCP connector from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main). See the [Apache 2.0 license](LICENSE).
