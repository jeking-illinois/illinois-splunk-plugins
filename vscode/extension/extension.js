// Registers the Illinois Splunk MCP server with VS Code.
// The URL is a normal (non-secret) user setting; the bearer token lives only in
// VS Code SecretStorage (OS credential store) and is never written to settings.
const vscode = require('vscode');

const PROVIDER_ID = 'illinoisSplunk';
const SERVER_LABEL = 'Illinois Splunk MCP';
const TOKEN_KEY = 'illinoisSplunk.mcpToken';
const URL_SETTING = 'mcpUrl';

function activate(context) {
  const changed = new vscode.EventEmitter();
  const config = () => vscode.workspace.getConfiguration('illinoisSplunk');
  const getUrl = () => (config().get(URL_SETTING) || '').trim();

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

  function definition(url, token) {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    return new vscode.McpHttpServerDefinition(SERVER_LABEL, vscode.Uri.parse(url), headers);
  }

  context.subscriptions.push(
    changed,
    vscode.commands.registerCommand('illinoisSplunk.setUrl', async () => {
      if (await promptUrl()) vscode.window.showInformationMessage('Illinois Splunk MCP URL saved.');
    }),
    vscode.commands.registerCommand('illinoisSplunk.setToken', async () => {
      if (await promptToken()) vscode.window.showInformationMessage('Illinois Splunk MCP token saved.');
    }),
    vscode.commands.registerCommand('illinoisSplunk.clearToken', async () => {
      await context.secrets.delete(TOKEN_KEY);
      vscode.window.showInformationMessage('Illinois Splunk MCP token cleared.');
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(`illinoisSplunk.${URL_SETTING}`)) changed.fire();
    }),
    context.secrets.onDidChange((e) => {
      if (e.key === TOKEN_KEY) changed.fire();
    }),
    vscode.lm.registerMcpServerDefinitionProvider(PROVIDER_ID, {
      onDidChangeMcpServerDefinitions: changed.event,
      // Non-interactive: list the server once a URL is configured. Never put the token
      // here: VS Code shows this definition in full (Customizations, MCP: List Servers).
      // The token is added only in resolveMcpServerDefinition, when the server starts.
      provideMcpServerDefinitions: async () => {
        const url = getUrl();
        return url ? [definition(url, undefined)] : [];
      },
      // Runs when the user starts the server in the editor: ask for anything missing.
      resolveMcpServerDefinition: async (server) => {
        const url = getUrl() || (await promptUrl());
        if (!url) return undefined;
        const token = (await context.secrets.get(TOKEN_KEY)) || (await promptToken());
        if (!token) return undefined;
        return definition(url, token);
      },
    }),
  );

  if (!getUrl()) {
    vscode.window
      .showInformationMessage('Illinois Splunk: set the MCP Server URL to enable the Splunk tools.', 'Set URL')
      .then((choice) => choice && vscode.commands.executeCommand('illinoisSplunk.setUrl'));
  }
}

function deactivate() {}

module.exports = { activate, deactivate };
