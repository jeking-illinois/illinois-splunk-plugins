# Illinois Splunk Plugins

![Illinois Splunk](plugins/illinois-splunk-mcp/assets/illinois-splunk.png)

A plugin collection for the University of Illinois Splunk Cloud environment.

## ChatGPT desktop (Codex)

First [install uv](codex/plugins/illinois-splunk-mcp/README.md#install-uv). Add `jeking-illinois/illinois-splunk-plugins` as a marketplace, then select **Illinois Splunk Plugins → Illinois Splunk MCP**. Follow the [one-time credential setup](codex/plugins/illinois-splunk-mcp/README.md#install) to connect.

## Claude Code

In a Claude Code session:

```
/plugin marketplace add jeking-illinois/illinois-splunk-plugins
```

Then browse with `/plugin`, or install a plugin directly:

```
/plugin install illinois-splunk-mcp@illinois-splunk-plugins
```

### Claude Code plugins

| Plugin | What it does |
| --- | --- |
| [illinois-splunk-mcp](plugins/illinois-splunk-mcp) | Connects to the Illinois Splunk Cloud MCP Server. You supply the URL and your token at install time; the token is kept in your OS credential store. |

Claude Code displays the marketplace name and plugin descriptions. The Illinois MCP plugin also declares a [directory icon](plugins/illinois-splunk-mcp/assets/illinois-splunk-directory.png) for an Anthropic directory listing. The Claude Code marketplace browser has no custom icon or color setting. [Anthropic plugin reference](https://code.claude.com/docs/en/plugins-reference#directory-listing-fields)

## Shared skill plugins

Each skill is a separate install in both marketplaces. Choose its name in the plugin directory, or install it from the command line. For example, install the dashboard converter in Codex with `codex plugin add splunk-dashboard-converter@illinois-splunk-plugins`, or in Claude Code with `/plugin install splunk-dashboard-converter@illinois-splunk-plugins`.

| Plugin | Purpose |
| --- | --- |
| [custom-visualization-builder](plugins/custom-visualization-builder) | Build, package, install, and migrate Splunk dashboard custom visualizations. |
| [splunk-dashboard-converter](plugins/splunk-dashboard-converter) | Convert classic Simple XML dashboards into Dashboard Studio (v2) dashboards while preserving SPL. |
| [splunk-search](plugins/splunk-search) | Run bounded read-only SPL searches through Illinois Splunk MCP. |
| [data-model-and-search-acceleration](plugins/data-model-and-search-acceleration) | Assess Splunk acceleration readiness and summary health safely |
| [field-extraction-and-cim-mapping](plugins/field-extraction-and-cim-mapping) | Author and validate Splunk field and CIM mappings |
| [report-authoring-specialist](plugins/report-authoring-specialist) | Define report contracts and readiness without changes |
| [search-performance-optimizer](plugins/search-performance-optimizer) | Optimize existing Splunk searches from evidence |

For live searches, install `illinois-splunk-mcp` from this marketplace and connect it to your Splunk account. The `splunk-search` skill uses that connection in both clients.

These skills are distributed under Apache 2.0. Each plugin includes its license and a single `skills/` directory shared by both clients. Source: [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main).

## Orca

The [Orca plugin](orca/illinois-splunk-mcp) offers the Illinois Splunk MCP server to every agent Orca launches. This repository is also an Orca plugin catalog ([orca-catalog.json](orca-catalog.json)).

1. [Install uv](codex/plugins/illinois-splunk-mcp/README.md#install-uv).
2. Install the plugin from this repository's catalog. Choose one:
   - **Install link:** run this in PowerShell, or paste the link into your browser's address bar. Orca asks you to add the catalog, then shows the plugin for you to install and approve.

     ```powershell
     Start-Process "orca://plugins/jeking-illinois.illinois-splunk-mcp?catalog=https://github.com/jeking-illinois/illinois-splunk-plugins.git"
     ```

   - **CLI:** run each command, then re-run it with the `--approve <fingerprint>` it prints.

     ```
     orca plugin catalog add jeking-illinois/illinois-splunk-plugins
     orca plugin install jeking-illinois.illinois-splunk-mcp
     ```

   Don't use **Install plugin → Git URL** with this repository's URL. That dialog installs only a plugin at the repository root, and this plugin is in `orca/illinois-splunk-mcp`.

3. In a workspace, run **Illinois Splunk: Set MCP URL and token** from the command palette. The token is saved to your OS credential store (shared with the Codex plugin).
4. Start a new agent session.

## VS Code

The Illinois Splunk MCP server is available for GitHub Copilot Chat in VS Code; see [vscode/](vscode). Tokens go into VS Code's secret storage.

The Illinois Splunk endpoint and user credentials stay outside this repository.
