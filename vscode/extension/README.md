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

1. A prompt asks for the MCP Server URL. Choose **Set URL** and paste it. (To change it later, run **Illinois Splunk: Set MCP Server URL**.)
2. Open Copilot Chat in **Agent** mode, click the tools icon, and start **Illinois Splunk MCP**. Or run **MCP: List Servers**, select **Illinois Splunk MCP**, and choose **Start Server**.
3. Paste your bearer token when asked. The token by itself, `Bearer <token>`, and `Authorization: Bearer <token>` all work.
4. Ask, for example, "List the Splunk indexes I can search."

The URL is saved as the user setting `illinoisSplunk.mcpUrl`. The token goes into VS Code secret storage, which uses your OS credential store, and is never written to a settings file or shown in the server's configuration.

## Commands

| Command | What it does |
| --- | --- |
| Illinois Splunk: Set MCP Server URL | Saves or changes the server URL. |
| Illinois Splunk: Set MCP Token | Saves or replaces the token. |
| Illinois Splunk: Clear MCP Token | Deletes the saved token. |

After changing the URL or token, restart the server: **MCP: List Servers** → **Illinois Splunk MCP** → **Restart Server**.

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

- **No Illinois Splunk MCP in MCP: List Servers:** the URL isn't set. Run **Illinois Splunk: Set MCP Server URL**.
- **The server starts but returns 401 or 403:** the token is wrong or expired. Run **Illinois Splunk: Set MCP Token**, then restart the server.
- **The server isn't in the "Select an MCP Server for this session" picker:** that picker lists only servers for that session type (for example, GitHub Copilot CLI sessions). Illinois Splunk MCP is listed under **MCP: List Servers**, and in Agent mode's tools picker.
- **No Splunk tools in Copilot Chat:** switch Chat to **Agent** mode and check that the server's tools are turned on in the tools picker.

## Uninstall

Run **Illinois Splunk: Clear MCP Token** first, then uninstall the extension from the Extensions view. Uninstalling alone leaves the token in secret storage.

## Other editors and agents

The same server and skills are available for Claude Code, Codex, and Orca from the [Illinois Splunk Plugins repository](https://github.com/jeking-illinois/illinois-splunk-plugins#readme).

## License

Extension code: [University of Illinois/NCSA Open Source License](https://github.com/jeking-illinois/illinois-splunk-plugins/blob/main/LICENSE). Bundled skills: Apache 2.0, from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills); each skill folder includes its license.
