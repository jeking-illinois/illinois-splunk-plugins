# illinois-splunk-mcp

Connects Claude Code to the Illinois Splunk Cloud MCP Server and adds seven Splunk skills, in one install.

The server URL and your bearer token are collected as plugin settings when you install the plugin. Neither is stored in this repository. The token is marked `sensitive`, so Claude Code keeps it in your OS credential store rather than in `settings.json` or `.mcp.json`.

## Install

In a Claude Code session:

```
/plugin marketplace add jeking-illinois/illinois-splunk-plugins
/plugin install illinois-splunk-mcp@illinois-splunk-plugins
```

Claude Code asks for the server URL and your token. Paste the token by itself, without `Bearer `; the plugin adds that. Then restart Claude Code. The server's tools appear under `illinois-splunk-mcp`.

## Skills

The plugin includes these skills, which come from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main), published by Splunk under the Apache 2.0 license. `splunk-search` is adapted to use the Illinois Splunk MCP connector; the others are unchanged, except that `splunk-dashboard-converter` leaves out upstream's `tools/` folder. Each skill folder includes the license and a `NOTICE` file naming its source.

| Skill | What it does |
| --- | --- |
| splunk-search | Runs bounded read-only SPL searches through the MCP server. |
| splunk-dashboard-converter | Converts classic Simple XML dashboards to Dashboard Studio, preserving SPL. |
| custom-visualization-builder | Builds, packages, installs, and migrates dashboard custom visualizations. |
| search-performance-optimizer | Optimizes an existing search from evidence. |
| field-extraction-and-cim-mapping | Authors and validates field extractions and CIM mappings. |
| data-model-and-search-acceleration | Assesses acceleration readiness and summary health. |
| report-authoring-specialist | Defines report contracts and readiness without changing anything. |

If you installed any of these as separate plugins from this marketplace, uninstall them, for example `/plugin uninstall splunk-search@illinois-splunk-plugins`. Otherwise Claude Code loads each skill twice.

## Change the URL or token

```
/plugin configure illinois-splunk-mcp@illinois-splunk-plugins
```

Then run `/mcp` to reconnect, or restart Claude Code.

## More than one server

The plugin connects one server with one token. To add more, for example one with a token for an admin or service role, use the helper script from the Codex plugin. It keeps each URL and token in your OS credential store under a name you choose and connects over stdio, so the token is never written to `~/.claude.json`. It needs [uv](../../codex/plugins/illinois-splunk-mcp/README.md#install-uv).

1. Save the credentials in your own terminal. This example uses the name `admin`; on macOS or Linux, leave out `--from-clipboard`.

   ```powershell
   uv run --script https://raw.githubusercontent.com/jeking-illinois/illinois-splunk-plugins/e6f188fe0b324a07d009005c91e56c917c049469/codex/plugins/illinois-splunk-mcp/splunk_mcp.py configure --name admin --from-clipboard
   ```

2. Add the server to Claude Code:

   ```
   claude mcp add --scope user illinois-splunk-admin -- uv run --script https://raw.githubusercontent.com/jeking-illinois/illinois-splunk-plugins/e6f188fe0b324a07d009005c91e56c917c049469/codex/plugins/illinois-splunk-mcp/splunk_mcp.py serve --name admin
   ```

3. Restart Claude Code, or run `/mcp`. The tools appear under `illinois-splunk-admin`.

To remove it, run `claude mcp remove --scope user illinois-splunk-admin`, then `uv run --script <URL above> forget --name admin`. Don't use `claude mcp add --header "Authorization: Bearer …"` for this: that saves the token in plain text in `~/.claude.json`. See [More than one server](../../codex/plugins/illinois-splunk-mcp/README.md#more-than-one-server) for name rules.

## Update

```
/plugin marketplace update illinois-splunk-plugins
```

## Troubleshooting

- **"rejected the Authorization header" or HTTP 401:** Splunk rejected the token. Check that you pasted only the token, with no `Bearer ` and no spaces. If it's correct, it may be revoked or expired; get a new one, then run `/plugin configure`.
- **No Splunk tools after changing the token:** Claude Code connects with the token it had at startup. Run `/mcp` to reconnect.

## Uninstall

```
/plugin uninstall illinois-splunk-mcp@illinois-splunk-plugins
```

Uninstalling from the last scope also deletes the stored token.

## For maintainers

The skills in `skills/` are copies of the ones in `plugins/<skill>/skills/`. After changing a skill, run `node scripts/sync-mcp-skills.mjs` from the repository root and commit the result. `node scripts/sync-mcp-skills.mjs --check` fails if the copies are out of date.
