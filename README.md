# Illinois Splunk Plugins

![Illinois Splunk](plugins/illinois-splunk-mcp/assets/illinois-splunk.png)

Connect your AI coding assistant to the University of Illinois Splunk Cloud MCP Server, and add Splunk skills for searching, dashboards, reports, and field mappings.

## Before you start

You need two things from your Splunk administrator:

- **The Illinois Splunk MCP Server URL.** It isn't published in this repository.
- **A personal Splunk bearer token.** The assistant gets exactly the Splunk access your account has.

Every client below keeps the token in your OS credential store (Windows Credential Manager, macOS Keychain, or Linux Secret Service). It is never written to a settings file.

## Pick your client

| Client | What you install | Guide |
| --- | --- | --- |
| VS Code (GitHub Copilot Chat) | One extension: the MCP server plus all seven skills | [Install the extension](vscode/extension/README.md) |
| Claude Code | One plugin: the MCP server plus all seven skills | [Claude Code](#claude-code) |
| ChatGPT desktop / Codex | The `illinois-splunk-mcp` plugin, plus any skills you want | [Codex](#chatgpt-desktop--codex) |
| Orca | One plugin that gives the MCP server to every agent Orca launches | [Orca](#orca) |

## VS Code

1. Run this in PowerShell. It downloads the latest release and installs it; run it again any time to update. Then reload VS Code.

   ```powershell
   $f = "$env:TEMP\illinois-splunk.vsix"; Invoke-WebRequest https://github.com/jeking-illinois/illinois-splunk-plugins/releases/latest/download/illinois-splunk.vsix -OutFile $f; code --install-extension $f --force
   ```

2. Follow the [setup steps](vscode/extension/README.md#set-up): set the URL, start the server, and paste your token.

## Claude Code

In a Claude Code session, add the marketplace and install the plugin. It includes the MCP server and all seven skills:

```
/plugin marketplace add jeking-illinois/illinois-splunk-plugins
/plugin install illinois-splunk-mcp@illinois-splunk-plugins
```

Claude Code asks for the URL and token; paste the token without `Bearer `. Then restart Claude Code. See the [plugin guide](plugins/illinois-splunk-mcp/README.md) to change the token, troubleshoot, or uninstall. If you installed skills separately before, uninstall them so they don't load twice.

## ChatGPT desktop / Codex

1. [Install uv](codex/plugins/illinois-splunk-mcp/README.md#install-uv).
2. In the plugin directory, add `jeking-illinois/illinois-splunk-plugins` as a marketplace, then install **Illinois Splunk Plugins → Illinois Splunk MCP**.
3. Run the [one-time credential setup](codex/plugins/illinois-splunk-mcp/README.md#install) in your own terminal.

Add skills with `codex plugin add <skill>@illinois-splunk-plugins`.

## Orca

1. [Install uv](codex/plugins/illinois-splunk-mcp/README.md#install-uv).
2. Install the plugin from this repository's Orca catalog. Run this in PowerShell, or paste the `orca://` link into your browser's address bar:

   ```powershell
   Start-Process "orca://plugins/jeking-illinois.illinois-splunk-mcp?catalog=https://github.com/jeking-illinois/illinois-splunk-plugins.git"
   ```

   Orca asks you to add the catalog, then to install and approve the plugin.
3. In a workspace, run **Illinois Splunk: Set MCP URL and token** from the command palette.
4. Start a new agent session.

If the plugin page says "Couldn't read its access" and **Install & enable** is greyed out, the catalog wasn't added. Run `orca plugin catalog add jeking-illinois/illinois-splunk-plugins`, approve it, then click **Retry**. See the [Orca plugin guide](orca/illinois-splunk-mcp/README.md) for the CLI install, troubleshooting, and how it works. Don't use Orca's **Install plugin → Git URL** with this repository: it can't install a plugin from a subfolder.

## More than one server

You can connect several Illinois Splunk MCP servers at once, each with its own name and token, for example one for your everyday token and one for an admin or service role. Each token still stays in your OS credential store.

- **VS Code:** run **Illinois Splunk: Add MCP Server** for each one. See [More than one server](vscode/extension/README.md#more-than-one-server).
- **Claude Code, Codex, and Orca:** the plugin connects the default server. Save more under a name with the helper's `--name` option, then add an MCP server entry that runs it. See the guides for [Claude Code](plugins/illinois-splunk-mcp/README.md#more-than-one-server), [Codex](codex/plugins/illinois-splunk-mcp/README.md#more-than-one-server), and [Orca](orca/illinois-splunk-mcp/README.md#more-than-one-server).

## Skills

These skills come from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main), published by Splunk under the Apache 2.0 license. `splunk-search` is adapted to use the Illinois Splunk MCP connector; the others are unchanged, except that `splunk-dashboard-converter` leaves out upstream's `tools/` folder. Each skill folder includes the license and a `NOTICE` file naming its source.

The Claude Code plugin and the VS Code extension include all of them. Codex installs each skill separately.

| Skill | What it does |
| --- | --- |
| [splunk-search](plugins/splunk-search) | Runs bounded read-only SPL searches through the MCP server. |
| [splunk-dashboard-converter](plugins/splunk-dashboard-converter) | Converts classic Simple XML dashboards to Dashboard Studio, preserving SPL. |
| [custom-visualization-builder](plugins/custom-visualization-builder) | Builds, packages, installs, and migrates dashboard custom visualizations. |
| [search-performance-optimizer](plugins/search-performance-optimizer) | Optimizes an existing search from evidence. |
| [field-extraction-and-cim-mapping](plugins/field-extraction-and-cim-mapping) | Authors and validates field extractions and CIM mappings. |
| [data-model-and-search-acceleration](plugins/data-model-and-search-acceleration) | Assesses acceleration readiness and summary health. |
| [report-authoring-specialist](plugins/report-authoring-specialist) | Defines report contracts and readiness without changing anything. |

`splunk-search` needs the MCP server for live results; the others also work offline from what you paste in.

## Repository layout

| Path | Contents |
| --- | --- |
| [plugins/](plugins) | Claude Code MCP plugin and the shared skill plugins (Claude Code and Codex) |
| [codex/](codex) | Codex MCP plugin and its credential helper |
| [orca/](orca) and [orca-catalog.json](orca-catalog.json) | Orca plugin and catalog |
| [vscode/](vscode) | VS Code extension source, build, and [release process](vscode/README.md) |

## License

Plugin and extension code: [University of Illinois/NCSA Open Source License](LICENSE). Skills: Apache 2.0, adapted from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills); each skill plugin includes its license.
