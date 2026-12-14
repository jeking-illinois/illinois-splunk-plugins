# Illinois Splunk for VS Code

Connects GitHub Copilot Chat to the University of Illinois Splunk Cloud MCP Server and adds seven Splunk agent skills. Copilot can then search Splunk and work with dashboards, reports, and field mappings, using your own Splunk permissions.

**Requirements:** VS Code 1.110 or later and GitHub Copilot Chat. You'll also need the Illinois Splunk MCP Server URL and a personal Splunk bearer token; ask your Splunk administrator for both.

## Install and update

Run this in PowerShell. It downloads the latest release and installs it; run it again any time to update:

```powershell
$f = "$env:TEMP\illinois-splunk.vsix"; Invoke-WebRequest https://github.com/jeking-illinois/illinois-splunk-plugins/releases/latest/download/illinois-splunk.vsix -OutFile $f; code --install-extension $f --force
```

Then reload VS Code (Command Palette → **Developer: Reload Window**).

## Set up

1. A prompt offers to add a server. Choose **Add Server**, or run **Illinois Splunk: Add MCP Server** at any time.
2. Enter a name for the server (the first one defaults to **Illinois Splunk MCP**), the MCP Server URL, and your bearer token. The token by itself, `Bearer <token>`, and `Authorization: Bearer <token>` all work.
3. Open Copilot Chat in **Agent** mode, click the tools icon, and start the server. Or run **MCP: List Servers**, select it, and choose **Start Server**.
4. Ask, for example, "List the Splunk indexes I can search."

Each server's name and URL are saved in the user setting `illinoisSplunk.servers`. Its token goes into VS Code secret storage, which uses your OS credential store, and is never written to a settings file or shown in the server's configuration.

## More than one server

Add a server for each token you want to use, for example one with your everyday token and one with a token for an admin or service role. Run **Illinois Splunk: Add MCP Server** again and give it a different name. Every server appears separately in **MCP: List Servers**, in the tools picker, and in agent sessions, and each one connects with its own token. Servers can share a URL.

Names must be unique (not case-sensitive), up to 60 characters, and can't contain quotes or backslashes. Commands that act on one server ask which one when you have more than one. **Rename MCP Server** keeps the saved token. **Remove MCP Server** also deletes the token.

Upgrading from 0.1.x moves your existing URL and token to a server named **Illinois Splunk MCP**, so nothing changes until you add another.

## How the token is protected

VS Code copies every MCP server an extension provides into a plain-text `.mcp.json` under `%APPDATA%\Code\agentPlugins\`, so that Copilot CLI agent sessions can use it. Everything in the server's configuration is copied, including headers. Agent sessions read only that file. They never ask the extension for anything, so the token can't be added later. A server whose configuration uses a prompted `${input:…}` value isn't copied at all, so it isn't available in agent sessions.

So the extension doesn't give VS Code the Splunk URL or the token. It runs a small proxy on `127.0.0.1`, and the server VS Code lists is that proxy: `http://127.0.0.1:<port>/<key>/mcp`. The proxy reads the token from secret storage, adds `Authorization: Bearer <token>` to each request, and forwards the request to the Splunk MCP Server. Responses, including streamed ones, come back unchanged.

- **What's on disk:** only the proxy URL. The token is never in the server configuration, in `.mcp.json`, or in a settings file.
- **The key:** a new random 256-bit value for each server each time VS Code starts. It's in the proxy URL, so anything that can read `.mcp.json` can use the proxy while VS Code is running. That gives it the same Splunk access as the token, but not the token itself, and it stops working when VS Code closes.
- **Other limits:** the proxy listens only on `127.0.0.1`. It rejects requests from browsers (any `Origin` header) and requests whose `Host` isn't `127.0.0.1:<port>`, which blocks DNS-rebinding attacks from web pages. It sends nothing but the request to the configured Splunk URL.
- **No OAuth:** when Splunk rejects a token, it answers 401 with a challenge that points VS Code at an OAuth sign-in. That sign-in can't work with Splunk Cloud, so the proxy removes the challenge and the error says to set a new token instead.
- **One proxy per window serves all your servers.** Each server has its own key, and the key picks which URL and token the proxy uses. Renaming or removing a server makes its old key stop working.

## Commands

| Command | What it does |
| --- | --- |
| Illinois Splunk: Add MCP Server | Adds a named server: name, URL, then token. |
| Illinois Splunk: Rename MCP Server | Renames a server and keeps its token. |
| Illinois Splunk: Remove MCP Server | Removes a server and deletes its token. |
| Illinois Splunk: Set MCP Server URL | Changes a server's URL. |
| Illinois Splunk: Set MCP Token | Saves or replaces a server's token. |
| Illinois Splunk: Clear MCP Token | Deletes a server's saved token. |

After changing a URL or token, restart that server: **MCP: List Servers** → the server → **Restart Server**.

## Skills

Copilot Chat can use these skills, which come from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main), published by Splunk under the Apache 2.0 license. `splunk-search` is adapted to use the Illinois Splunk MCP connector; the others are unchanged, except that `splunk-dashboard-converter` leaves out upstream's `tools/` folder. Each skill folder includes the license and a `NOTICE` file naming its source.

| Skill | What it does |
| --- | --- |
| splunk-search | Runs bounded read-only SPL searches through the MCP server. |
| splunk-dashboard-converter | Converts classic Simple XML dashboards to Dashboard Studio, preserving SPL. |
| custom-visualization-builder | Builds, packages, installs, and migrates dashboard custom visualizations. |
| search-performance-optimizer | Optimizes an existing search from evidence. |
| field-extraction-and-cim-mapping | Authors and validates field extractions and CIM mappings. |
| data-model-and-search-acceleration | Assesses acceleration readiness and summary health. |
| report-authoring-specialist | Defines report contracts and readiness without changing anything. |

## Troubleshooting

- **No Illinois Splunk server in MCP: List Servers:** none is set up. Run **Illinois Splunk: Add MCP Server**.
- **The server starts but returns 401 or 403, or shows "Authentication required":** the token is missing, wrong, or expired. Run **Illinois Splunk: Set MCP Token**, then restart the server. The **Illinois Splunk** output channel logs each rejected request.
- **VS Code asks for an OAuth client ID ("Dynamic Client Registration not supported"):** you're on 0.1.3 or 0.1.4. Choose **Cancel** and update the extension. This extension uses tokens only.
- **The server isn't in the "Select an MCP Server for this session" picker:** that picker lists only servers for that session type (for example, GitHub Copilot CLI sessions). Illinois Splunk MCP is listed under **MCP: List Servers**, and in Agent mode's tools picker.
- **No Splunk tools in Copilot Chat:** switch Chat to **Agent** mode and check that the server's tools are turned on in the tools picker.

## Uninstall

Run **Illinois Splunk: Remove MCP Server** for each server first, then uninstall the extension from the Extensions view. Uninstalling alone leaves the tokens in secret storage.

## Other editors and agents

The same server and skills are available for Claude Code, Codex, and Orca from the [Illinois Splunk Plugins repository](https://github.com/jeking-illinois/illinois-splunk-plugins#readme).

## License

Extension code: [University of Illinois/NCSA Open Source License](https://github.com/jeking-illinois/illinois-splunk-plugins/blob/main/LICENSE). Bundled skills: Apache 2.0, from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills); each skill folder includes its license.
