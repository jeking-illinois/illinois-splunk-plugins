# VS Code (GitHub Copilot Chat)

The same MCP servers as the Claude Code plugins, set up for VS Code's agent mode. Needs VS Code 1.102 or later with GitHub Copilot Chat.

## Install

### illinois-splunk-mcp

1. Copy [mcp.json](mcp.json) to `.vscode/mcp.json` in your workspace, or merge its `inputs` and `servers` entries into your user configuration (Command Palette → **MCP: Open User Configuration**).
2. **Replace `<MCP Server URL>` with the Illinois Splunk MCP Server URL** (the full URL of the remote MCP endpoint). VS Code needs a literal URL here; it does not prompt for it.
3. Click **Start** above the `illinois-splunk-mcp` entry, or run **MCP: List Servers** → `illinois-splunk-mcp` → **Start Server**.
4. Paste your bearer token when prompted. VS Code stores it in its encrypted secret storage, not in `mcp.json`.

The URL is not secret, but keep it out of shared repositories anyway; the token never goes in the file.

### github

[Install in VS Code](https://vscode.dev/redirect/mcp/install?name=github&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fapi.githubcopilot.com%2Fmcp%2F%22%7D), or use the `github` entry in [mcp.json](mcp.json). No token needed; VS Code signs in with your GitHub account (OAuth).

## Use

Open Copilot Chat, switch to **Agent** mode, and the servers' tools appear in the tools picker. **MCP: List Servers** in the Command Palette shows their status.

## Change the token

Command Palette → **MCP: Reset Cached Inputs**, then restart the server (**MCP: List Servers** → `illinois-splunk-mcp` → **Restart Server**). VS Code prompts for the token again.

## Uninstall

Delete the server's entry from `mcp.json`, then run **MCP: Reset Cached Inputs** to clear the stored token.
