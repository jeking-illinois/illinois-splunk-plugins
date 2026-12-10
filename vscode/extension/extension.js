// Registers the Illinois Splunk MCP server with VS Code.
// The URL is a normal (non-secret) user setting; the bearer token lives only in
// VS Code SecretStorage (OS credential store) and is never written to settings.
//
// The server definition VS Code sees points at a loopback proxy (see proxy.js) that adds the
// token to each request. VS Code copies extension-provided definitions, headers included,
// into a plain-text .mcp.json for agent sessions, so the token must never be in the definition.
const vscode = require('vscode');
const { startProxy } = require('./proxy');

const PROVIDER_ID = 'illinoisSplunk';
const SERVER_LABEL = 'Illinois Splunk MCP';
const TOKEN_KEY = 'illinoisSplunk.mcpToken';
const URL_SETTING = 'mcpUrl';

let proxyHandle;

function activate(context) {
  const changed = new vscode.EventEmitter();
  const output = vscode.window.createOutputChannel('Illinois Splunk', { log: true });
  const config = () => vscode.workspace.getConfiguration('illinoisSplunk');
  const getUrl = () => (config().get(URL_SETTING) || '').trim();

  let proxyPromise;
  function ensureProxy() {
    proxyPromise ??= startProxy({
      getUpstreamUrl: getUrl,
      getToken: async () => (await context.secrets.get(TOKEN_KEY)) || undefined,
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

  async function promptUrl() {
    const url = await vscode.window.showInputBox({
      title: 'Illinois Splunk MCP Server URL',
      prompt: 'Full URL of the remote MCP endpoint',
      value: getUrl(),
      ignoreFocusOut: true,
      validateInput: (v) => (/^https:\/\/\S+$/.test(v.trim()) ? null : 'Enter an https:// URL'),
    });
    if (url === undefined) return undefined;
    await config().update(URL_SETTING, url.trim(), vscode.ConfigurationTarget.Global);
    return url.trim();
  }

  async function promptToken() {
    const token = await vscode.window.showInputBox({
      title: 'Illinois Splunk MCP Token',
      prompt: "Bearer token (stored in VS Code secret storage)",
      password: true,
      ignoreFocusOut: true,
      validateInput: (v) => (normalizeToken(v) ? null : 'Token is required'),
    });
    if (token === undefined) return undefined;
    await context.secrets.store(TOKEN_KEY, normalizeToken(token));
    return normalizeToken(token);
  }

  // Accepts a bare token, "Bearer <token>", or a full "Authorization: Bearer <token>" header.
  function normalizeToken(value) {
    return value.trim().replace(/^authorization:\s*/i, '').replace(/^bearer(\s+|$)/i, '').trim();
  }

  // No headers: the proxy adds the token. The URL holds only a random per-session key.
  function definition(proxyUrl) {
    return new vscode.McpHttpServerDefinition(SERVER_LABEL, vscode.Uri.parse(proxyUrl));
  }

  context.subscriptions.push(
    changed,
    output,
    { dispose: () => proxyHandle?.close() },
    vscode.commands.registerCommand('illinoisSplunk.setUrl', async () => {
      if (await promptUrl()) vscode.window.showInformationMessage('Illinois Splunk MCP URL saved.');
    }),
    vscode.commands.registerCommand('illinoisSplunk.setToken', async () => {
      if (await promptToken()) vscode.window.showInformationMessage('Illinois Splunk MCP token saved. Restart the server to use it.');
    }),
    vscode.commands.registerCommand('illinoisSplunk.clearToken', async () => {
      await context.secrets.delete(TOKEN_KEY);
      vscode.window.showInformationMessage('Illinois Splunk MCP token cleared.');
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(`illinoisSplunk.${URL_SETTING}`)) changed.fire();
    }),
    vscode.lm.registerMcpServerDefinitionProvider(PROVIDER_ID, {
      onDidChangeMcpServerDefinitions: changed.event,
      // Non-interactive: list the server once a URL is configured.
      provideMcpServerDefinitions: async () => {
        if (!getUrl()) return [];
        const proxy = await ensureProxy();
        return [definition(proxy.url)];
      },
      // Runs when the user starts the server in the editor: ask for anything missing.
      // Agent sessions don't call this; there the proxy answers with an error that names
      // the command to run.
      resolveMcpServerDefinition: async (server) => {
        if (!getUrl() && !(await promptUrl())) return undefined;
        if (!(await context.secrets.get(TOKEN_KEY)) && !(await promptToken())) return undefined;
        return server;
      },
    }),
  );

  if (!getUrl()) {
    vscode.window
      .showInformationMessage('Illinois Splunk: set the MCP Server URL to enable the Splunk tools.', 'Set URL')
      .then((choice) => choice && vscode.commands.executeCommand('illinoisSplunk.setUrl'));
  }
}

function deactivate() {
  return proxyHandle?.close();
}

module.exports = { activate, deactivate };
