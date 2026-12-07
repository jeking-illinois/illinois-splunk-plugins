# VS Code (GitHub Copilot Chat)

The same MCP servers as the Claude Code plugins, set up for VS Code's agent mode. Needs VS Code 1.102 or later with GitHub Copilot Chat.

## Install

| Server | Install | What you're asked for |
| --- | --- | --- |
| illinois-splunk-mcp | [Install in VS Code](https://vscode.dev/redirect/mcp/install?name=illinois-splunk-mcp&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22%24%7Binput%3Aillinois-splunk-mcp-url%7D%22%2C%22headers%22%3A%7B%22Authorization%22%3A%22Bearer%20%24%7Binput%3Aillinois-splunk-mcp-token%7D%22%7D%7D&inputs=%5B%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22illinois-splunk-mcp-url%22%2C%22description%22%3A%22Illinois%20Splunk%20MCP%20Server%20URL%20%28full%20URL%20of%20the%20remote%20MCP%20endpoint%29%22%7D%2C%7B%22type%22%3A%22promptString%22%2C%22id%22%3A%22illinois-splunk-mcp-token%22%2C%22description%22%3A%22Illinois%20Splunk%20MCP%20bearer%20token%22%2C%22password%22%3Atrue%7D%5D) | The server URL and your bearer token |
| github | [Install in VS Code](https://vscode.dev/redirect/mcp/install?name=github&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fapi.githubcopilot.com%2Fmcp%2F%22%7D) | Nothing; VS Code signs in with your GitHub account (OAuth) |

Each link opens VS Code and adds the server to your user MCP configuration. VS Code asks for the URL and token the first time the server starts, and stores the values in its encrypted secret storage, not in `mcp.json`.

To use both servers in one workspace instead, copy [mcp.json](mcp.json) to `.vscode/mcp.json` in that workspace.

Open Copilot Chat, switch to **Agent** mode, and the servers' tools appear in the tools picker. **MCP: List Servers** in the Command Palette shows their status.

## Change the URL or token

Command Palette → **MCP: Reset Cached Inputs**, then restart the server (**MCP: List Servers** → `illinois-splunk-mcp` → **Restart Server**). VS Code prompts for the values again.

## Uninstall

Delete the server's entry from your user `mcp.json` (Command Palette → **MCP: Open User Configuration**), then run **MCP: Reset Cached Inputs** to clear the stored token.
