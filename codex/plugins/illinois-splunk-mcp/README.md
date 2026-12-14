# Illinois Splunk MCP for ChatGPT desktop (Codex)

Use your own Splunk permissions to connect to the Illinois Splunk Cloud MCP Server. Get the HTTPS endpoint and your personal bearer token from your Splunk administrator. The plugin uses `uv` to run its connection helper.

## Install uv

**Windows:** Open PowerShell and install `uv` with WinGet.

```powershell
winget install --id astral-sh.uv -e
```

**macOS or Linux:** Open a terminal and run Astral’s installer.

```sh
curl -LsSf https://astral.sh/uv/install.sh | sh
```

Open a new terminal and run `uv --version`. Once it prints a version number, continue with the plugin installation. For other installation methods, see [Astral’s uv installation guide](https://docs.astral.sh/uv/getting-started/installation/).

## Install

1. In the desktop plugin directory, add `jeking-illinois/illinois-splunk-plugins` as a marketplace. Select **Illinois Splunk Plugins → Illinois Splunk MCP → Install**.
2. For the one-time setup, open your own terminal. Run the helper from the copy that Codex just installed. On Windows, use PowerShell.

   ```powershell
   $codexDir = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
   $helper = Join-Path $codexDir 'plugins/cache/illinois-splunk-plugins/illinois-splunk-mcp/0.2.0/splunk_mcp.py'
   uv run --script $helper configure --from-clipboard
   ```

   On macOS or Linux, use your shell.

   ```sh
   helper="${CODEX_HOME:-$HOME/.codex}/plugins/cache/illinois-splunk-plugins/illinois-splunk-mcp/0.2.0/splunk_mcp.py"
   uv run --script "$helper" configure
   ```

3. Enter the endpoint provided by your administrator. On Windows, wait for the clipboard prompt, copy your token, then press **Enter** in PowerShell. On macOS or Linux, paste at the hidden token prompt. The helper accepts a single-line token, `Bearer <token>`, or a complete `Authorization: Bearer <token>` header. It saves the endpoint and token together in Windows Credential Manager, macOS Keychain, or Linux Secret Service. On Linux, an unlocked Secret Service collection is required.
4. Restart the desktop app if you just installed `uv`. Open a new chat and ask “List the tools available from Illinois Splunk MCP.” To verify access to data, ask for a read-only search against an index you can access.

You can also add the marketplace and install the plugin from the Codex CLI.

```sh
codex plugin marketplace add jeking-illinois/illinois-splunk-plugins
codex plugin add illinois-splunk-mcp@illinois-splunk-plugins
```

## More than one server

To use more than one token, for example your everyday token and one for an admin or service role, save each extra one under its own name with `--name`, then add an MCP server for it. Every server's URL and token stay in your OS credential store. Without `--name`, the helper uses the default server that the plugin connects to.

Names can be up to 60 letters, digits, `.`, `_` or `-`, and must start with a letter or digit. They aren't case-sensitive.

1. Save the credentials. This example uses the name `admin`; on macOS or Linux, leave out `--from-clipboard`.

   ```powershell
   uv run --script https://raw.githubusercontent.com/jeking-illinois/illinois-splunk-plugins/e6f188fe0b324a07d009005c91e56c917c049469/codex/plugins/illinois-splunk-mcp/splunk_mcp.py configure --name admin --from-clipboard
   ```

2. Add the server to `~/.codex/config.toml` (or `$CODEX_HOME/config.toml`):

   ```toml
   [mcp_servers.illinois-splunk-admin]
   command = "uv"
   args = ["run", "--script", "https://raw.githubusercontent.com/jeking-illinois/illinois-splunk-plugins/e6f188fe0b324a07d009005c91e56c917c049469/codex/plugins/illinois-splunk-mcp/splunk_mcp.py", "serve", "--name", "admin"]
   startup_timeout_sec = 90
   ```

3. Restart the app. The new server's tools appear under `illinois-splunk-admin`.

To change its token, run step 1 again. To remove it, delete the `config.toml` entry and run `uv run --script <URL above> forget --name admin`.

The URL above pins the helper to a commit, so a later change to this repository can't change what runs. The same commands work for any MCP client that can run a local command, including [Claude Code](../../../plugins/illinois-splunk-mcp/README.md#more-than-one-server) and [Orca](../../../orca/illinois-splunk-mcp/README.md#more-than-one-server).

## Rotate or remove credentials

Run the setup command again to replace the endpoint and token together, then restart the app. To remove the local credential, run `uv run --script "$helper" forget` (add `--name <name>` for a named server), then uninstall the plugin in the directory. Revoking a token at Splunk is a separate action.
