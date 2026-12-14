// Registers one or more named Illinois Splunk MCP servers with VS Code.
// Each server's name and URL are a normal (non-secret) user setting, illinoisSplunk.servers;
// each server's bearer token lives only in VS Code SecretStorage (OS credential store) and is
// never written to settings.
//
// The server definitions VS Code sees point at a loopback proxy (see proxy.js) that adds the
// token to each request. VS Code copies extension-provided definitions, headers included,
// into a plain-text .mcp.json for agent sessions, so a token must never be in a definition.
const vscode = require('vscode');
const { startProxy } = require('./proxy');

const PROVIDER_ID = 'illinoisSplunk';
const DEFAULT_NAME = 'Illinois Splunk MCP';
const SERVERS_SETTING = 'servers';
const LEGACY_URL_SETTING = 'mcpUrl';
const LEGACY_TOKEN_KEY = 'illinoisSplunk.mcpToken';
const MAX_NAME = 60;

// Names are matched case-insensitively; the token key uses the folded name.
const fold = (name) => name.trim().toLowerCase();
const tokenKey = (name) => `${LEGACY_TOKEN_KEY}:${fold(name)}`;

let proxyHandle;

function activate(context) {
  const changed = new vscode.EventEmitter();
  const output = vscode.window.createOutputChannel('Illinois Splunk', { log: true });
  const config = () => vscode.workspace.getConfiguration('illinoisSplunk');

  /** @returns {{ name: string, url: string }[]} valid entries, first of each name wins */
  function getServers() {
    const raw = config().get(SERVERS_SETTING);
    const seen = new Set();
    const servers = [];
    for (const entry of Array.isArray(raw) ? raw : []) {
      const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
      if (!name || seen.has(fold(name))) continue;
      seen.add(fold(name));
      servers.push({ name, url: typeof entry.url === 'string' ? entry.url.trim() : '' });
    }
    return servers;
  }
  const findServer = (name) => getServers().find((s) => fold(s.name) === fold(name));
  const saveServers = (servers) => config().update(SERVERS_SETTING, servers, vscode.ConfigurationTarget.Global);

  // 0.1.5 and earlier: one server from illinoisSplunk.mcpUrl, token under illinoisSplunk.mcpToken.
  async function migrateLegacy() {
    const legacyUrl = (config().get(LEGACY_URL_SETTING) || '').trim();
    if (!legacyUrl) return;
    if (getServers().length === 0) {
      await saveServers([{ name: DEFAULT_NAME, url: legacyUrl }]);
      const token = await context.secrets.get(LEGACY_TOKEN_KEY);
      if (token && !(await context.secrets.get(tokenKey(DEFAULT_NAME)))) {
        await context.secrets.store(tokenKey(DEFAULT_NAME), token);
      }
      output.info(`Moved the server settings to illinoisSplunk.servers as "${DEFAULT_NAME}".`);
    }
    await context.secrets.delete(LEGACY_TOKEN_KEY);
    await config().update(LEGACY_URL_SETTING, undefined, vscode.ConfigurationTarget.Global);
  }

  let proxyPromise;
  function ensureProxy() {
    proxyPromise ??= startProxy({
      // The proxy id is the folded name, so a renamed or removed server stops working.
      resolveTarget: async (id) => {
        const server = getServers().find((s) => fold(s.name) === id);
        if (!server) return undefined;
        return { name: server.name, url: server.url, token: (await context.secrets.get(tokenKey(server.name))) || undefined };
      },
      log: (msg) => output.warn(msg),
    }).then(
      (proxy) => {
        proxyHandle = proxy;
        output.info('Token proxy listening on 127.0.0.1.');
        return proxy;
      },
      (err) => {
        proxyPromise = undefined;
        output.error(`Could not start the token proxy: ${err.message}`);
        throw err;
      },
    );
    return proxyPromise;
  }

  // --- Prompts -------------------------------------------------------------------------------

  async function promptName({ title, value = '', except } = {}) {
    const name = await vscode.window.showInputBox({
      title,
      prompt: 'Server name, shown in MCP: List Servers and the tools picker. Use different names for different tokens.',
      value,
      ignoreFocusOut: true,
      validateInput: (v) => {
        const n = v.trim();
        if (!n) return 'Enter a name';
        if (n.length > MAX_NAME) return `Use ${MAX_NAME} characters or fewer`;
        if (/[\u0000-\u001f"\\]/.test(n)) return 'Quotes, backslashes, and control characters are not allowed';
        const clash = findServer(n);
        if (clash && fold(clash.name) !== fold(except ?? '')) return `"${clash.name}" already exists`;
        return null;
      },
    });
    return name === undefined ? undefined : name.trim();
  }

  async function promptUrl(name, value = '') {
    const url = await vscode.window.showInputBox({
      title: `MCP Server URL for "${name}"`,
      prompt: 'Full URL of the remote MCP endpoint',
      value,
      ignoreFocusOut: true,
      validateInput: (v) => (/^https:\/\/\S+$/.test(v.trim()) ? null : 'Enter an https:// URL'),
    });
    return url === undefined ? undefined : url.trim();
  }

  async function promptToken(name) {
    const token = await vscode.window.showInputBox({
      title: `MCP Token for "${name}"`,
      prompt: 'Bearer token (stored in VS Code secret storage)',
      password: true,
      ignoreFocusOut: true,
      validateInput: (v) => (normalizeToken(v) ? null : 'Token is required'),
    });
    if (token === undefined) return undefined;
    await context.secrets.store(tokenKey(name), normalizeToken(token));
    return normalizeToken(token);
  }

  // Accepts a bare token, "Bearer <token>", or a full "Authorization: Bearer <token>" header.
  function normalizeToken(value) {
    return value.trim().replace(/^authorization:\s*/i, '').replace(/^bearer(\s+|$)/i, '').trim();
  }

  /** Picks a server; skips the picker when there is only one. */
  async function pickServer(placeHolder) {
    const servers = getServers();
    if (servers.length === 0) {
      const choice = await vscode.window.showInformationMessage('No Illinois Splunk MCP servers are set up yet.', 'Add Server');
      if (choice) await addServer();
      return undefined;
    }
    if (servers.length === 1) return servers[0];
    const picked = await vscode.window.showQuickPick(
      servers.map((s) => ({ label: s.name, description: s.url, server: s })),
      { placeHolder, ignoreFocusOut: true },
    );
    return picked?.server;
  }

  // --- Commands ------------------------------------------------------------------------------

  async function addServer() {
    const existing = getServers();
    const name = await promptName({ title: 'Add Illinois Splunk MCP Server', value: existing.length ? '' : DEFAULT_NAME });
    if (!name) return;
    const url = await promptUrl(name, existing[0]?.url ?? '');
    if (!url) return;
    // Save the token before the server appears, so starting it doesn't prompt again.
    if (!(await promptToken(name))) return;
    await saveServers([...getServers(), { name, url }]);
    vscode.window.showInformationMessage(`Added "${name}". Start it from MCP: List Servers or the tools picker.`);
  }

  async function removeServer() {
    const server = await pickServer('Server to remove');
    if (!server) return;
    const ok = await vscode.window.showWarningMessage(
      `Remove "${server.name}" and delete its saved token?`, { modal: true }, 'Remove');
    if (ok !== 'Remove') return;
    await saveServers(getServers().filter((s) => fold(s.name) !== fold(server.name)));
    await context.secrets.delete(tokenKey(server.name));
    vscode.window.showInformationMessage(`Removed "${server.name}".`);
  }

  async function renameServer() {
    const server = await pickServer('Server to rename');
    if (!server) return;
    const name = await promptName({ title: `Rename "${server.name}"`, value: server.name, except: server.name });
    if (!name || name === server.name) return;
    if (fold(name) !== fold(server.name)) {
      const token = await context.secrets.get(tokenKey(server.name));
      if (token) await context.secrets.store(tokenKey(name), token);
      await context.secrets.delete(tokenKey(server.name));
    }
    await saveServers(getServers().map((s) => (fold(s.name) === fold(server.name) ? { ...s, name } : s)));
    vscode.window.showInformationMessage(`Renamed "${server.name}" to "${name}".`);
  }

  async function setUrl() {
    const server = await pickServer('Server whose URL to change');
    if (!server) return;
    const url = await promptUrl(server.name, server.url);
    if (!url) return;
    await saveServers(getServers().map((s) => (fold(s.name) === fold(server.name) ? { ...s, url } : s)));
    vscode.window.showInformationMessage(`URL saved for "${server.name}". Restart the server to use it.`);
  }

  async function setToken() {
    const server = await pickServer('Server whose token to set');
    if (!server) return;
    if (await promptToken(server.name)) {
      vscode.window.showInformationMessage(`Token saved for "${server.name}". Restart the server to use it.`);
    }
  }

  async function clearToken() {
    const server = await pickServer('Server whose token to clear');
    if (!server) return;
    await context.secrets.delete(tokenKey(server.name));
    vscode.window.showInformationMessage(`Token cleared for "${server.name}".`);
  }

  // No headers: the proxy adds the token. The URL holds only a random per-session key.
  // The version changes with the name and URL, so VS Code restarts the server when they change.
  async function definitions() {
    const servers = getServers();
    if (servers.length === 0) return [];
    const proxy = await ensureProxy();
    return servers.map((s) => new vscode.McpHttpServerDefinition(s.name, vscode.Uri.parse(proxy.urlFor(fold(s.name))), {}, s.url));
  }

  context.subscriptions.push(
    changed,
    output,
    { dispose: () => proxyHandle?.close() },
    vscode.commands.registerCommand('illinoisSplunk.addServer', addServer),
    vscode.commands.registerCommand('illinoisSplunk.removeServer', removeServer),
    vscode.commands.registerCommand('illinoisSplunk.renameServer', renameServer),
    vscode.commands.registerCommand('illinoisSplunk.setUrl', setUrl),
    vscode.commands.registerCommand('illinoisSplunk.setToken', setToken),
    vscode.commands.registerCommand('illinoisSplunk.clearToken', clearToken),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(`illinoisSplunk.${SERVERS_SETTING}`)) changed.fire();
    }),
    vscode.lm.registerMcpServerDefinitionProvider(PROVIDER_ID, {
      onDidChangeMcpServerDefinitions: changed.event,
      // Non-interactive: list every configured server.
      provideMcpServerDefinitions: definitions,
      // Runs when the user starts a server in the editor: ask for anything missing.
      // Agent sessions don't call this; there the proxy answers with an error that names
      // the command to run.
      resolveMcpServerDefinition: async (definition) => {
        const server = findServer(definition.label);
        if (!server) return undefined;
        if (!server.url) {
          const url = await promptUrl(server.name);
          if (!url) return undefined;
          await saveServers(getServers().map((s) => (fold(s.name) === fold(server.name) ? { ...s, url } : s)));
        }
        if (!(await context.secrets.get(tokenKey(server.name))) && !(await promptToken(server.name))) return undefined;
        return definition;
      },
    }),
  );

  migrateLegacy()
    .catch((err) => output.error(`Could not migrate the old settings: ${err.message}`))
    .finally(() => {
      changed.fire();
      if (getServers().length === 0) {
        vscode.window
          .showInformationMessage('Illinois Splunk: add an MCP server to enable the Splunk tools.', 'Add Server')
          .then((choice) => choice && addServer());
      }
    });
}

function deactivate() {
  return proxyHandle?.close();
}

module.exports = { activate, deactivate };
