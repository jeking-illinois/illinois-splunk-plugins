# Changelog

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
