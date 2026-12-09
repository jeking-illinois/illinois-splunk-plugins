# /// script
# requires-python = ">=3.11,<3.15"
# dependencies = ["keyring==25.6.0", "mcp-proxy==0.15.2"]
# ///
import argparse
import asyncio
import getpass
import json
import sys
from urllib.parse import urlsplit

from keyring.errors import KeyringError

SERVICE = "illinois-splunk-plugins.codex"
ACCOUNT = "illinois-splunk-mcp"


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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["configure", "serve", "forget"])
    action = parser.parse_args().action
    store = credential_store()
    if action == "configure":
        if not sys.stdin.isatty() or not sys.stderr.isatty():
            raise SystemExit("Run configure in your own interactive terminal.")
        url = input("Illinois Splunk MCP HTTPS URL: ").strip()
        check_endpoint(url)
        token = getpass.getpass("Splunk bearer token (hidden): ").strip()
        if not token or not all(33 <= ord(c) <= 126 for c in token):
            raise SystemExit("Enter the token value without spaces or control characters.")
        store.set_password(SERVICE, ACCOUNT, json.dumps([url, token]))
        print("Saved to your OS credential store. Open a new chat to connect.")
        return

    saved = store.get_password(SERVICE, ACCOUNT)
    if action == "forget":
        if saved is not None:
            store.delete_password(SERVICE, ACCOUNT)
        return
    if saved is None:
        raise SystemExit("Run the Illinois Splunk plugin's one-time credential setup first.")

    from mcp_proxy.streamablehttp_client import run_streamablehttp_client

    url, token = json.loads(saved)
    check_endpoint(url)
    asyncio.run(run_streamablehttp_client(url, {"Authorization": f"Bearer {token}"}, verify_ssl=True))


if __name__ == "__main__":
    try:
        main()
    except KeyringError:
        sys.exit("Could not access the OS credential store. Unlock it and try again.")
