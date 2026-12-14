# VS Code

The Illinois Splunk extension adds the Illinois Splunk MCP server and the shared Splunk skills to GitHub Copilot Chat.

**To install it, follow the [extension README](extension/README.md).** The rest of this page is for maintainers.

## Build locally

From `vscode/extension`:

```
npm run package
```

This copies the skills from `../../plugins` into `skills/`, copies the license and icon, and writes `illinois-splunk-<version>.vsix`. The `.vsix` and `skills/` are git-ignored.

## Code layout and tests

- [extension/extension.js](extension/extension.js) registers the MCP server, the commands, and the token prompt.
- [extension/proxy.js](extension/proxy.js) is the loopback proxy that adds the bearer token. It doesn't use the `vscode` module.

**Never put the token in the `McpHttpServerDefinition`.** VS Code writes provided definitions, headers included, to a plain-text `.mcp.json` for agent sessions, and agent sessions never call `resolveMcpServerDefinition`. This is why the extension uses the proxy. See [How the token is protected](extension/README.md#how-the-token-is-protected).

Run the tests with `npm test` from `vscode/extension`. [test/extension.test.mjs](extension/test/extension.test.mjs) runs `extension.js` against a stub of the `vscode` module. It checks that 0.1.x settings migrate, that each named server gets its own definition and key with no token in it, and that add, rename, and remove keep each token with its server. [test/proxy.test.mjs](extension/test/proxy.test.mjs) runs the proxy against a mock MCP server. The proxy tests check that each server's token is added, that client `Authorization` and `Cookie` headers are dropped, that SSE responses stream, that `WWW-Authenticate` is removed, and that a wrong key, an `Origin` header, or a bad `Host` is rejected.

## Release

Releases are built by [.github/workflows/vscode-extension.yml](../.github/workflows/vscode-extension.yml).

1. Bump `version` in [extension/package.json](extension/package.json) and add an entry to [extension/CHANGELOG.md](extension/CHANGELOG.md). Commit and push.
2. Tag the commit `vscode-v<version>` and push the tag:

   ```
   git tag vscode-v<version>
   git push origin vscode-v<version>
   ```

The workflow checks that the tag matches `package.json`, builds the `.vsix`, and creates a GitHub release with two copies of it: `illinois-splunk-<version>.vsix` and `illinois-splunk.vsix`. The second copy keeps this link pointing at the newest release:

<https://github.com/jeking-illinois/illinois-splunk-plugins/releases/latest/download/illinois-splunk.vsix>

## Publish to the Visual Studio Marketplace

The same workflow can also publish to the Marketplace and to [Open VSX](https://open-vsx.org), which Cursor, VSCodium, and Windsurf use. Without the setup below, it only creates the GitHub release.

The Marketplace upload uses Trusted Publishing: GitHub Actions signs in with OIDC, so no token is stored in the repository. (Azure DevOps global personal access tokens were retired on December 1, 2026.)

One-time setup:

1. **Create a publisher** at <https://marketplace.visualstudio.com/manage>, signed in with the Microsoft account that will own it. Its ID must match `publisher` in `package.json`, currently `jeking-illinois`. For a university-owned listing, create an organization publisher instead, such as `university-of-illinois`, and change `publisher` to match. A publisher ID can't be changed later.
2. **Publish the first version by hand:** on the publisher page, choose **New extension → Visual Studio Code** and upload the `.vsix` from the GitHub release. Microsoft's docs don't say whether Trusted Publishing can create a new extension, so this avoids depending on it.
3. **Add a Trusted Publishing policy:** on the publisher page, open **Trusted Publishing → Create**. Enter repository owner `jeking-illinois`, repository `illinois-splunk-plugins`, workflow `vscode-extension.yml`, and leave **Environment** empty.
4. **Turn on publishing:**

   ```
   gh variable set PUBLISH_MARKETPLACE --body true --repo jeking-illinois/illinois-splunk-plugins
   ```

   From then on, each `vscode-v*` tag publishes to the Marketplace.
5. **Optional: Open VSX.** Sign in at <https://open-vsx.org> with GitHub, sign the publisher agreement, and create an access token. Create the namespace with `npx ovsx create-namespace jeking-illinois --pat <token>`, then save the token as a repository secret:

   ```
   gh secret set OVSX_PAT --repo jeking-illinois/illinois-splunk-plugins
   ```

After the first Marketplace release, add the Marketplace link to the Install section of the [extension README](extension/README.md).

### Verified publisher badge

The blue verified check needs all of these:

- The publisher has had an extension on the Marketplace for at least 6 months.
- You verify a root domain that is at least 6 months old, by adding a DNS TXT record. Subdomains aren't accepted, so this means `illinois.edu` itself, which needs the university's DNS administrators.
- The domain serves HTTPS and returns HTTP 200.

Changing the publisher's display name later removes the badge.
