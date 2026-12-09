# VS Code (GitHub Copilot Chat)

The Illinois Splunk MCP server, set up for VS Code's agent mode. Needs VS Code 1.102 or later with GitHub Copilot Chat.

## Extension (MCP server + skills)

The [Illinois Splunk extension](extension) bundles the MCP server and the seven shared Splunk skills in one install. It prompts for the URL and token itself, so you can skip the manual `mcp.json` steps below. See [extension/README.md](extension/README.md).

## Install

### illinois-splunk-mcp

1. Copy [mcp.json](mcp.json) to `.vscode/mcp.json` in your workspace, or merge its `inputs` and `servers` entries into your user configuration (Command Palette → **MCP: Open User Configuration**).
2. **Replace `<MCP Server URL>` with the Illinois Splunk MCP Server URL** (the full URL of the remote MCP endpoint). VS Code needs a literal URL here; it does not prompt for it.
3. Click **Start** above the `illinois-splunk-mcp` entry, or run **MCP: List Servers** → `illinois-splunk-mcp` → **Start Server**.
4. Paste your bearer token when prompted. VS Code stores it in its encrypted secret storage, not in `mcp.json`.

The URL is not secret, but keep it out of shared repositories anyway; the token never goes in the file.

## Use

Open Copilot Chat, switch to **Agent** mode, and the server's tools appear in the tools picker. **MCP: List Servers** in the Command Palette shows its status.

## Change the token

Command Palette → **MCP: Reset Cached Inputs**, then restart the server (**MCP: List Servers** → `illinois-splunk-mcp` → **Restart Server**). VS Code prompts for the token again.

## Uninstall

Delete the server's entry from `mcp.json`, then run **MCP: Reset Cached Inputs** to clear the stored token.
