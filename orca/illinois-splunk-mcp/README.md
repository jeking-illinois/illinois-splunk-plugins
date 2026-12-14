# Illinois Splunk MCP for Orca

Offers the Illinois Splunk Cloud MCP Server to every agent Orca launches (Claude Code, Codex, and the others Orca supports). It appears under **Settings → MCP servers → From plugins**.

Your URL and bearer token are kept in your OS credential store (Windows Credential Manager, macOS Keychain, or Linux Secret Service). They never go into Orca's settings, this plugin's files, or the repository.

## Requirements

- Orca 1.4.276 or later
- [uv](../../codex/plugins/illinois-splunk-mcp/README.md#install-uv) on your `PATH`

## Install

This repository is an Orca plugin catalog ([orca-catalog.json](../../orca-catalog.json)). Install from it in either of two ways:

- **Install link:** run this in PowerShell, or paste the link into your browser's address bar. Orca asks you to add the catalog, then shows the plugin and the access it asks for; install and approve it.

  ```powershell
  Start-Process "orca://plugins/jeking-illinois.illinois-splunk-mcp?catalog=https://github.com/jeking-illinois/illinois-splunk-plugins.git"
  ```

- **CLI:** add the catalog, then install the plugin. Each command prints an `--approve <fingerprint>` command the first time. Re-run with it to approve.

  ```
  orca plugin catalog add jeking-illinois/illinois-splunk-plugins
  orca plugin install jeking-illinois.illinois-splunk-mcp
  ```

Installing from the catalog keeps the plugin up to date when a new release is listed. **Install plugin → Git URL** with the repository URL doesn't work: that dialog installs only a plugin at the repository root, and this plugin is in a subfolder.

## Set your token

Open a workspace, then run **Illinois Splunk: Set MCP URL and token** from the command palette. A terminal named "Illinois Splunk setup" opens and asks for:

1. The Illinois Splunk MCP HTTPS URL
2. Your bearer token (typing is hidden)

If pasting into the hidden prompt doesn't work on Windows, use **Illinois Splunk: Set MCP URL and token from clipboard (Windows)** instead: copy the token when asked, then press Enter.

Start a new agent session to connect. **Illinois Splunk: Forget saved MCP token** removes the saved credential.

The credential is shared with the [Codex plugin](../../codex/plugins/illinois-splunk-mcp), so if you already set that up, there's nothing to do here.

## More than one server

The plugin offers one server, the default one. To add another with a different token:

1. Run **Illinois Splunk: Add a named MCP server (URL and token)** from the command palette. In the "Illinois Splunk setup" terminal, enter a name (for example `admin`), the URL, and the token.
2. In Orca's own MCP server settings, add a server named, for example, `illinois-splunk-admin` with command `uv` and these arguments:

   ```
   run --script https://raw.githubusercontent.com/jeking-illinois/illinois-splunk-plugins/e6f188fe0b324a07d009005c91e56c917c049469/codex/plugins/illinois-splunk-mcp/splunk_mcp.py serve --name admin
   ```

3. Start a new agent session.

To remove it, delete that MCP server entry, then run `uv run --script <URL above> forget --name admin` in a terminal. **Forget saved MCP token** removes only the default server. See [More than one server](../../codex/plugins/illinois-splunk-mcp/README.md#more-than-one-server) for name rules.

## Troubleshooting

- **"Couldn't read its access" and a greyed-out Install & enable button:** Orca hasn't added this repository's catalog. Check with `orca plugin catalog list`; it should list **Illinois Splunk Plugins**. If it doesn't, add it with the CLI step above, then click **Retry** on the plugin page.
- **No icon on the listing:** Orca may be showing an older copy of the catalog. Run `orca plugin catalog add jeking-illinois/illinois-splunk-plugins` again; for a catalog that's already added, that only refreshes it.
- **Agents don't get the Splunk tools:** check that [uv](../../codex/plugins/illinois-splunk-mcp/README.md#install-uv) is installed and that you've set your token, then start a new agent session.

## How it works

Orca plugin MCP servers can't carry an `Authorization` header, so the plugin starts a local stdio server instead:

```
uv run --script <pinned splunk_mcp.py URL> serve
```

[`splunk_mcp.py`](../../codex/plugins/illinois-splunk-mcp/splunk_mcp.py) reads the URL and token from the OS credential store and proxies to the remote endpoint with `Authorization: Bearer <token>`. The manifest pins the script to a commit, so a later change to the repository can't change what runs. The worker registers the palette commands and opens the setup terminal. It needs these permissions: read the focused workspace, open a terminal, and focus it.

If you also added `illinois-splunk-mcp` by hand under Orca's own MCP servers, remove that entry so agents don't get it twice.
