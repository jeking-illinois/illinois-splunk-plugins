"""Build Copilot packages from the skill sources used by Claude Code and Codex."""

import argparse
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def json_bytes(value):
    return (json.dumps(value, indent=2) + "\n").encode()


def text_bytes(path):
    return path.read_text(encoding="utf-8").encode()


def write_package(path, files):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp_path = Path(temp.name)
    try:
        with ZipFile(temp_path, "w") as archive:
            for name, data in sorted(files.items()):
                entry = ZipInfo(name)
                entry.create_system = 3
                entry.external_attr = 0o100644 << 16
                archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
        temp_path.replace(path)
    finally:
        temp_path.unlink(missing_ok=True)
    print(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mcp-url", help="OAuth-enabled HTTPS endpoint")
    parser.add_argument("--oauth-reference", help="Microsoft OAuth registration reference ID")
    args = parser.parse_args()
    if (args.mcp_url is None) != (args.oauth_reference is None):
        parser.error("Supply --mcp-url and --oauth-reference together.")

    manifest = json.loads((HERE / "manifest.json").read_text(encoding="utf-8"))
    files = {
        "LICENSE.txt": text_bytes(ROOT / "LICENSE"),
        "LICENSE-skills.txt": text_bytes(ROOT / "plugins/splunk-search/LICENSE"),
    }
    for skill in manifest["agentSkills"]:
        folder = Path(skill["folder"])
        source = ROOT / "plugins" / folder.name / folder
        files[(folder / "SKILL.md").as_posix()] = text_bytes(source / "SKILL.md")
        for reference in (source / "references").rglob("*.md"):
            files[(folder / reference.relative_to(source)).as_posix()] = text_bytes(reference)

    if args.mcp_url is not None:
        url = urlsplit(args.mcp_url)
        if (url.scheme != "https" or not url.hostname or url.username is not None
                or url.query or url.fragment or "\\" in args.mcp_url
                or any(char.isspace() for char in args.mcp_url)):
            parser.error("Use an HTTPS MCP URL without credentials, whitespace, query, or fragment.")
        if not args.oauth_reference or any(char.isspace() for char in args.oauth_reference):
            parser.error("Supply the registration reference ID without whitespace.")
        manifest["agentConnectors"] = [{
            "id": "illinois-splunk-mcp",
            "displayName": "Illinois Splunk MCP",
            "description": "Run Splunk searches with the signed-in user's permissions.",
            "toolSource": {"remoteMcpServer": {
                "mcpServerUrl": args.mcp_url,
                "authorization": {"type": "OAuthPluginVault", "referenceId": args.oauth_reference},
            }},
        }]
        output = HERE / "private/illinois-splunk-m365.zip"
    else:
        output = HERE / "illinois-splunk-m365.zip"
        descriptor = {
            "name": "illinois-splunk",
            "description": manifest["description"]["full"],
            "version": manifest["version"],
            "author": {"name": manifest["developer"]["name"]},
            "icon": "./assets/illinois-splunk.png",
        }
        write_package(HERE / "illinois-splunk-upload.zip", {
            **files,
            "README.md": text_bytes(HERE / "README.md"),
            ".claude-plugin/plugin.json": json_bytes(descriptor),
            "assets/illinois-splunk.png": (ROOT / "plugins/illinois-splunk-mcp/assets/illinois-splunk-directory.png").read_bytes(),
        })
    files["manifest.json"] = json_bytes(manifest)
    for name in manifest["icons"].values():
        files[name] = (HERE / "assets" / name).read_bytes()
    write_package(output, files)


if __name__ == "__main__":
    main()
