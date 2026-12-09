# Illinois Splunk for Microsoft 365 Copilot

## Install from the Plugins page

1. Download [illinois-splunk-upload.zip](https://github.com/jeking-illinois/illinois-splunk-plugins/raw/refs/heads/main/m365/illinois-splunk-upload.zip).
2. In Microsoft 365 Copilot, open **Plugins → Add → Upload** and select the ZIP. Cowork imports the compatible Claude-format plugin and its seven bundled skills. Availability depends on your tenant's Cowork and upload settings. [Microsoft upload instructions](https://learn.microsoft.com/en-us/copilot/cowork/cowork-customize#upload-a-skill-or-plugin)
3. Try “Convert this Splunk Simple XML dashboard to Dashboard Studio and preserve its SPL” with a sample dashboard attached.

The public package works with content you supply. You can draft SPL, convert dashboards, and review evidence. Building or installing a custom visualization requires your development environment. Running SPL against Illinois Splunk requires the tenant connector below.

## Distribute the branded app

Download [illinois-splunk-m365.zip](https://github.com/jeking-illinois/illinois-splunk-plugins/raw/refs/heads/main/m365/illinois-splunk-m365.zip) for the native Microsoft 365 package. An administrator can upload it in the Microsoft 365 admin center under **Agents → Tools → Registry → Upload**. Its manifest uses the Illinois color icon and a white outline for compact views. For a personal test where sideloading is enabled, sign in with Microsoft 365 Agents Toolkit and run `atk install --file-path ./m365/illinois-splunk-m365.zip --scope Personal`. [Microsoft admin guide](https://learn.microsoft.com/en-us/microsoft-agent-365/admin/manage-plugins-skills-mcp-servers)

## Enable live Splunk searches

The desktop connector uses a pasted Splunk bearer token. Cowork requires a compatible remote authentication flow. This build supports a tenant-managed OAuth registration. Have your tenant administrator register an OAuth client for a Microsoft-reachable, OAuth-enabled Splunk MCP endpoint and obtain the **registration reference ID** from Agents Toolkit. The endpoint must authorize searches for the signed-in user and expose `splunk_run_query`. [Microsoft connector authentication guide](https://learn.microsoft.com/en-us/copilot/cowork/cowork-plugin-development)

From the repository root, run the following with Python 3.8 or later. Enter the OAuth registration reference when prompted. Keep the client secret and Splunk tokens in their respective credential stores.

```powershell
$mcpUrl = Read-Host "OAuth-enabled MCP endpoint"
$referenceId = Read-Host "Microsoft OAuth registration reference ID"
python m365/build.py --mcp-url $mcpUrl --oauth-reference $referenceId
```

Upload `m365/private/illinois-splunk-m365.zip` through the admin registry. The private build uses the same app ID as the native skills package. Increase `version` in `m365/manifest.json` before distributing an update to an existing installation. After sign-in, try “Run `| makeresults | stats count` with Illinois Splunk MCP.” A successful tool call returns one row with `count=1`.

## Maintain the packages

Edit the shared `plugins/<name>/skills/<name>/SKILL.md` and its Markdown references. Run `python m365/build.py` from the repository root to rebuild both public ZIPs. The native package uses `m365/manifest.json`, `m365/assets/color.png` (192 × 192), and `m365/assets/outline.png` (32 × 32).

## Data handling

The public packages contain instructions, reference material, branding, and licenses. Copilot processes the material you supply under your tenant settings. Enabling the optional connector sends tool requests to the configured MCP endpoint and returns Splunk results to Copilot. The package itself has no telemetry or credential storage.

## Licenses

The packaging uses the [repository license](../LICENSE). The shared skills are adapted from [Splunk Agent Skills](https://github.com/splunk/splunk-agent-skills/tree/main) and distributed under [Apache 2.0](../plugins/splunk-search/LICENSE).
