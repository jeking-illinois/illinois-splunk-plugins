# /// script
# requires-python = ">=3.11,<3.15"
# dependencies = ["keyring==25.6.0", "mcp-proxy==0.15.2"]
# ///
import argparse
import asyncio
import getpass
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import urlsplit

from keyring.errors import KeyringError

SERVICE = "illinois-splunk-plugins.codex"
ACCOUNT = "illinois-splunk-mcp"
NAME_PATTERN = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,59}")


def account_for(name):
    """Credential-store account: the default server keeps the original account name."""
    if name is None:
        return ACCOUNT
    if not NAME_PATTERN.fullmatch(name):
        raise SystemExit("Use a --name of up to 60 letters, digits, '.', '_' or '-', starting with a letter or digit.")
    return f"{ACCOUNT}:{name.lower()}"


def credential_store():
    if sys.platform == "win32":
        from keyring.backends.Windows import WinVaultKeyring as Backend
    elif sys.platform == "darwin":
        from keyring.backends.macOS import Keyring as Backend
    elif sys.platform.startswith("linux"):
        from keyring.backends.SecretService import Keyring as Backend
    else:
        raise SystemExit("Use Windows Credential Manager, macOS Keychain, or Linux Secret Service.")
    return Backend()


def check_endpoint(url):
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username is not None
            or parsed.query or parsed.fragment or "\\" in url
            or any(ord(c) <= 32 or ord(c) == 127 for c in url)):
        raise SystemExit("Enter the HTTPS MCP endpoint without credentials, query, or fragment.")


def read_token(from_clipboard):
    if from_clipboard:
        input("Copy your Splunk token now, then press Enter to read it from the clipboard: ")
        powershell = Path(os.environ["SystemRoot"]) / "System32/WindowsPowerShell/v1.0/powershell.exe"
        result = subprocess.run(
            [str(powershell), "-NoProfile", "-NonInteractive", "-STA", "-Command",
             "$ErrorActionPreference = 'Stop'\n"
             "[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)\n"
             "[Console]::Write((Get-Clipboard -Raw))"],
            capture_output=True, encoding="utf-8",
        )
        if result.returncode:
            raise SystemExit("Could not read clipboard text. Retry configure without --from-clipboard.")
        value = result.stdout
    else:
        value = getpass.getpass("Splunk bearer token (hidden): ")

    token = value.strip()
    if token.lower().startswith("authorization:"):
        token = token[len("authorization:"):].lstrip()
    if token.lower() == "bearer" or token.lower().startswith(("bearer ", "bearer\t")):
        token = token[len("bearer"):].lstrip()
    if not token or token == "\x16":
        hint = " Retry with configure --from-clipboard." if sys.platform == "win32" and not from_clipboard else ""
        raise SystemExit("No token text was received." + hint)
    if not all(33 <= ord(c) <= 126 for c in token):
        raise SystemExit("The copied value contains whitespace, a control character, or non-ASCII text. "
                         "Copy the original single-line token or Authorization: Bearer header.")
    return token


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["configure", "serve", "forget"])
    parser.add_argument("--from-clipboard", action="store_true", help="Read the token from the Windows clipboard during setup.")
    parser.add_argument("--name", help="Server name, to keep several URL and token pairs (for example one per Splunk role). "
                                       "Omit for the default server.")
    parser.add_argument("--ask-name", action="store_true", help="Ask for the server name during configure.")
    args = parser.parse_args()
    action = args.action
    if args.ask_name and action != "configure":
        parser.error("--ask-name is available with configure.")
    if args.from_clipboard and (action != "configure" or sys.platform != "win32"):
        parser.error("--from-clipboard is available with configure on Windows.")
    store = credential_store()
    if action == "configure":
        if not sys.stdin.isatty() or not sys.stderr.isatty():
            raise SystemExit("Run configure in your own interactive terminal.")
        name = args.name
        if args.ask_name and name is None:
            name = input("Server name (letters, digits, '.', '_' or '-'; leave empty for the default server): ").strip() or None
        account = account_for(name)
        url = input("Illinois Splunk MCP HTTPS URL: ").strip()
        check_endpoint(url)
        token = read_token(args.from_clipboard)
        store.set_password(SERVICE, account, json.dumps([url, token]))
        if name is None:
            print("Saved to your OS credential store. Open a new chat to connect.")
        else:
            print(f'Saved "{name}" to your OS credential store. Add an MCP server that runs: serve --name {name}')
        return

    account = account_for(args.name)
    label = "the default server" if args.name is None else f'"{args.name}"'
    saved = store.get_password(SERVICE, account)
    if action == "forget":
        if saved is not None:
            store.delete_password(SERVICE, account)
            print(f"Removed {label} from your OS credential store.")
        return
    if saved is None:
        configure = "configure" if args.name is None else f"configure --name {args.name}"
        raise SystemExit(f"No credentials are saved for {label}. Run the Illinois Splunk helper's {configure} first.")

    from mcp_proxy.streamablehttp_client import run_streamablehttp_client

    url, token = json.loads(saved)
    check_endpoint(url)
    asyncio.run(run_streamablehttp_client(url, {"Authorization": f"Bearer {token}"}, verify_ssl=True))


if __name__ == "__main__":
    try:
        main()
    except KeyringError:
        sys.exit("Could not access the OS credential store. Unlock it and try again.")
