# Illinois Splunk MCP for ChatGPT desktop (Codex)

Use your own Splunk permissions to connect to the Illinois Splunk Cloud MCP Server. You need the HTTPS endpoint and your personal bearer token from your Splunk administrator, plus [uv](https://docs.astral.sh/uv/getting-started/installation/) on the desktop app's PATH.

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
