# illinois-splunk-plugins

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces) for the University of Illinois Splunk Cloud environment.

## Add the marketplace

In a Claude Code session:

```
/plugin marketplace add jeking-illinois/illinois-splunk-plugins
```

Then browse with `/plugin`, or install a plugin directly:

```
/plugin install illinois-splunk-mcp@illinois-splunk-plugins
```

## Plugins

| Plugin | What it does |
| --- | --- |
| [illinois-splunk-mcp](plugins/illinois-splunk-mcp) | Connects to the Illinois Splunk Cloud MCP Server. You supply the URL and your token at install time; the token is kept in your OS credential store. |
| [github-mcp](plugins/github-mcp) | Connects to GitHub's hosted MCP server. You supply a GitHub personal access token at install time; it is kept in your OS credential store. |

## VS Code

The same MCP servers are available for GitHub Copilot Chat in VS Code; see [vscode/](vscode). Tokens go into VS Code's secret storage.

No URLs, tokens, or other credentials are stored in this repository.
