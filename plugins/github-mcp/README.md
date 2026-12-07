# github-mcp

Connects Claude Code to GitHub's hosted MCP server (`https://api.githubcopilot.com/mcp/`) over HTTP. Your GitHub token is collected as a plugin setting when the plugin is enabled and stays on your machine; it is not stored in this repository. The token is marked `sensitive`, so Claude Code keeps it in your operating system's secure credential store rather than in `settings.json`, `.claude.json`, or `.mcp.json`.

## Token

Create a fine-grained personal access token at GitHub → Settings → Developer settings → Personal access tokens. Limit it to the repositories you want Claude to reach, and grant only the permissions you need (for example Metadata, Contents, Issues, and Pull requests; read-only unless you want Claude to write).

If you already use the GitHub CLI, `gh auth token` prints a token you can paste instead; it carries whatever scopes `gh auth status` shows.

## Install

In a Claude Code session:

```
/plugin marketplace add jeking-illinois/illinois-splunk-plugins
/plugin install github-mcp@illinois-splunk-plugins
```

Claude Code prompts for your token. Restart Claude Code, and the server's tools appear under `github`.

## Change the token

```
/plugin configure github-mcp@illinois-splunk-plugins
```

Restart Claude Code afterwards.

## Uninstall

```
/plugin uninstall github-mcp@illinois-splunk-plugins
```

Uninstalling from the last scope also deletes the stored token.
