# illinois-splunk-mcp

Connects Claude Code to the Illinois Splunk Cloud MCP Server over HTTP. The server URL and your bearer token are collected as plugin settings when the plugin is enabled and stay on your machine; neither is stored in this repository. The token is marked `sensitive`, so Claude Code keeps it in your operating system's secure credential store rather than in `settings.json` or `.mcp.json`.

## Install

In a Claude Code session:

```
/plugin marketplace add jeking-illinois/illinois-splunk-plugins
/plugin install illinois-splunk-mcp@illinois-splunk-plugins
```

Claude Code prompts for the server URL and your token. Restart Claude Code, and the server's tools appear under `illinois-splunk-mcp`.

## Change the URL or token

```
/plugin configure illinois-splunk-mcp@illinois-splunk-plugins
```

Restart Claude Code afterwards.

## Uninstall

```
/plugin uninstall illinois-splunk-mcp@illinois-splunk-plugins
```

Uninstalling from the last scope also deletes the stored token.
