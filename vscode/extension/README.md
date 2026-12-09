# Illinois Splunk for VS Code

Adds the Illinois Splunk Cloud MCP server and the shared Splunk agent skills to GitHub Copilot Chat in VS Code.

## Setup

1. Install the extension (see [Install](#install)).
2. Run **Illinois Splunk: Set MCP Server URL** from the Command Palette and paste the Illinois Splunk MCP Server URL.
3. Start the server: **MCP: List Servers** → **Illinois Splunk MCP** → **Start Server**. Paste your bearer token when prompted.

The URL is saved as the user setting `illinoisSplunk.mcpUrl`. The token is kept in VS Code secret storage (your OS credential store) and never written to settings files. Neither is part of this extension.

## Skills

The extension contributes these skills to Copilot Chat: custom-visualization-builder, data-model-and-search-acceleration, field-extraction-and-cim-mapping, report-authoring-specialist, search-performance-optimizer, splunk-dashboard-converter, splunk-search.

## Commands

| Command | What it does |
| --- | --- |
| Illinois Splunk: Set MCP Server URL | Saves the server URL. |
| Illinois Splunk: Set MCP Token | Saves or replaces the token. |
| Illinois Splunk: Clear MCP Token | Removes the stored token. |

## Install

Download the `.vsix` from the repository's releases, then in VS Code: Extensions view → **…** → **Install from VSIX…**. Or from a terminal: `code --install-extension illinois-splunk-<version>.vsix`.

## Build

From this folder: `npm run package`. It copies the skills from `../../plugins`, then builds `illinois-splunk-<version>.vsix`.

## License

Extension code: University of Illinois/NCSA Open Source License. Bundled skills: Apache 2.0, from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills); each skill folder includes its license.
