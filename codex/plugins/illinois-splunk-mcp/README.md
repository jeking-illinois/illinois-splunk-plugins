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
   $helper = Join-Path $codexDir 'plugins/cache/illinois-splunk-plugins/illinois-splunk-mcp/0.1.0/splunk_mcp.py'
   uv run --script $helper configure
   ```

   On macOS or Linux, use your shell.

   ```sh
   helper="${CODEX_HOME:-$HOME/.codex}/plugins/cache/illinois-splunk-plugins/illinois-splunk-mcp/0.1.0/splunk_mcp.py"
   uv run --script "$helper" configure
   ```

3. Enter the endpoint provided by your administrator. At the hidden token prompt, paste the token value without the `Bearer` prefix. The helper saves both values together in Windows Credential Manager, macOS Keychain, or Linux Secret Service. On Linux, an unlocked Secret Service collection is required.
4. Restart the desktop app if you just installed `uv`. Open a new chat and ask “List the tools available from Illinois Splunk MCP.” To verify access to data, ask for a read-only search against an index you can access.

You can also add the marketplace and install the plugin from the Codex CLI.

```sh
codex plugin marketplace add jeking-illinois/illinois-splunk-plugins
codex plugin add illinois-splunk-mcp@illinois-splunk-plugins
```

## Rotate or remove credentials

Run the setup command again to replace the endpoint and token together, then restart the app. To remove the local credential, change `configure` to `forget`, run the command, then uninstall the plugin in the directory. Revoking a token at Splunk is a separate action.
