# Changelog

## 0.2.0

- **Named servers:** add as many Illinois Splunk MCP servers as you need, each with its own name, URL and token, for example one per Splunk role. Use the new commands **Add MCP Server**, **Rename MCP Server** and **Remove MCP Server**. **Set MCP Server URL**, **Set MCP Token** and **Clear MCP Token** ask which server when you have more than one. See [More than one server](README.md#more-than-one-server).
- The new setting `illinoisSplunk.servers` replaces `illinoisSplunk.mcpUrl`. On first start, the existing URL and token move to a server named **Illinois Splunk MCP**.
- Every server goes through the token proxy, each with its own random key.

## 0.1.5

- **Security fix and agent sessions:** VS Code copies every MCP server an extension provides, headers included, into a plain-text `.mcp.json` under `%APPDATA%\Code\agentPlugins\` so Copilot CLI agent sessions can use it. In 0.1.2 that file held the bearer token. 0.1.3 kept the token out, but agent sessions then connected without it, got 401, and VS Code offered an OAuth sign-in that can't work. The server now points at a small proxy on `127.0.0.1` that the extension runs. The proxy adds the token to each request, so the token stays in VS Code secret storage and agent sessions work again. See [How the token is protected](README.md#how-the-token-is-protected).
- Splunk's OAuth challenge is removed from 401 responses, so VS Code no longer offers an OAuth sign-in. If the token is missing or rejected, the error names **Illinois Splunk: Set MCP Token**.
- Adds an **Illinois Splunk** output channel that logs proxy errors and rejected tokens.
- Each skill is now bundled once. 0.1.4 listed all seven skills twice.

## 0.1.4

- Credit [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main) as the source of the bundled skills: each skill folder now has a `NOTICE` file, and the README names the source next to the skills list.

## 0.1.3

- **Security fix:** the bearer token was included in the server definition VS Code lists, so it appeared in plain text in the Customizations view and **MCP: List Servers**. The token is now added only when the server starts. If you used 0.1.2, run **Illinois Splunk: Clear MCP Token**, set a new token, and ask your Splunk administrator to revoke the old one.

## 0.1.2

- Use the full-size Illinois Splunk icon and Illinois navy banner on the Marketplace listing.
- Accept `Bearer <token>` or a full `Authorization: Bearer <token>` header at the token prompt.
- Rewrite the README as the Marketplace page: install, setup, and troubleshooting.

## 0.1.1

- Bundle the seven shared Splunk agent skills for Copilot Chat.

## 0.1.0

- Register the Illinois Splunk MCP server with VS Code; the bearer token is kept in VS Code secret storage.
