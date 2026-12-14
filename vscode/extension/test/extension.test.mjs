// Tests extension.js against a stub of the vscode module: migration from 0.1.x, one
// definition per named server, and the add/rename/remove commands. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function makeVscode({ settings = {}, secrets = {}, inputs = [], picks = [], warnings = [] } = {}) {
  const state = { settings: { ...settings }, secrets: new Map(Object.entries(secrets)), commands: {}, provider: undefined, listeners: [] };
  class EventEmitter {
    constructor() { this.handlers = []; this.event = (h) => this.handlers.push(h); }
    fire() { this.handlers.forEach((h) => h()); }
    dispose() {}
  }
  const vscode = {
    EventEmitter,
    ConfigurationTarget: { Global: 1 },
    Uri: { parse: (s) => ({ toString: () => s }) },
    McpHttpServerDefinition: class { constructor(label, uri, headers, version) { Object.assign(this, { label, uri, headers, version }); } },
    window: {
      createOutputChannel: () => ({ info() {}, warn() {}, error() {}, dispose() {} }),
      showInputBox: async (opts) => {
        const value = inputs.shift();
        if (value !== undefined && opts.validateInput) {
          const err = opts.validateInput(value);
          if (err) throw new Error(`validation failed for ${JSON.stringify(value)}: ${err}`);
        }
        return value;
      },
      showQuickPick: async (items) => { const want = picks.shift(); return items.find((i) => i.label === want); },
      showInformationMessage: async () => undefined,
      showWarningMessage: async () => warnings.shift(),
    },
    workspace: {
      getConfiguration: () => ({
        get: (key) => state.settings[key],
        update: async (key, value) => {
          if (value === undefined) delete state.settings[key];
          else state.settings[key] = value;
          state.listeners.forEach((l) => l({ affectsConfiguration: (k) => k === `illinoisSplunk.${key}` }));
        },
      }),
      onDidChangeConfiguration: (l) => state.listeners.push(l),
    },
    commands: { registerCommand: (id, fn) => { state.commands[id] = fn; }, executeCommand: async () => {} },
    lm: { registerMcpServerDefinitionProvider: (_id, provider) => { state.provider = provider; } },
  };
  const context = {
    subscriptions: [],
    secrets: {
      get: async (k) => state.secrets.get(k),
      store: async (k, v) => { state.secrets.set(k, v); },
      delete: async (k) => { state.secrets.delete(k); },
    },
  };
  return { vscode, context, state };
}

async function load(options) {
  const fake = makeVscode(options);
  const original = Module._load;
  Module._load = function (request, ...rest) {
    return request === 'vscode' ? fake.vscode : original.call(this, request, ...rest);
  };
  delete require.cache[require.resolve('../extension.js')];
  const ext = require('../extension.js');
  Module._load = original;
  ext.activate(fake.context);
  await new Promise((r) => setTimeout(r, 20)); // let the migration finish
  return { ...fake, ext };
}

test('migrates the 0.1.x URL and token to a server named "Illinois Splunk MCP"', async () => {
  const { state, ext } = await load({
    settings: { mcpUrl: 'https://splunk.example/mcp' },
    secrets: { 'illinoisSplunk.mcpToken': 'old-token' },
  });
  assert.deepEqual(state.settings.servers, [{ name: 'Illinois Splunk MCP', url: 'https://splunk.example/mcp' }]);
  assert.equal(state.settings.mcpUrl, undefined);
  assert.equal(state.secrets.get('illinoisSplunk.mcpToken:illinois splunk mcp'), 'old-token');
  assert.equal(state.secrets.has('illinoisSplunk.mcpToken'), false);
  const defs = await state.provider.provideMcpServerDefinitions();
  assert.equal(defs.length, 1);
  assert.equal(defs[0].label, 'Illinois Splunk MCP');
  assert.match(defs[0].uri.toString(), /^http:\/\/127\.0\.0\.1:\d+\/[A-Za-z0-9_-]{43}\/mcp$/);
  assert.deepEqual(defs[0].headers, {});
  await ext.deactivate();
});

test('lists one definition per server, each with its own key and no token', async () => {
  const { state, ext } = await load({
    settings: { servers: [
      { name: 'Everyday', url: 'https://splunk.example/mcp' },
      { name: 'Admin', url: 'https://splunk.example/mcp' },
      { name: 'admin', url: 'https://duplicate.example/mcp' },
      { name: '', url: 'https://ignored.example/mcp' },
    ] },
    secrets: { 'illinoisSplunk.mcpToken:everyday': 't1', 'illinoisSplunk.mcpToken:admin': 't2' },
  });
  const defs = await state.provider.provideMcpServerDefinitions();
  assert.deepEqual(defs.map((d) => d.label), ['Everyday', 'Admin']);
  assert.notEqual(defs[0].uri.toString(), defs[1].uri.toString());
  for (const d of defs) {
    assert.deepEqual(d.headers, {});
    assert.ok(!d.uri.toString().includes('t1') && !d.uri.toString().includes('t2'));
  }
  await ext.deactivate();
});

test('add, rename, and remove keep tokens with their server', async () => {
  const inputs = ['Admin', 'https://splunk.example/mcp', 'Bearer admin-token'];
  const picks = [];
  const warnings = [];
  const { state, ext } = await load({
    settings: { servers: [{ name: 'Illinois Splunk MCP', url: 'https://splunk.example/mcp' }] },
    secrets: { 'illinoisSplunk.mcpToken:illinois splunk mcp': 'main-token' },
    inputs, picks, warnings,
  });

  await state.commands['illinoisSplunk.addServer']();
  assert.deepEqual(state.settings.servers.map((s) => s.name), ['Illinois Splunk MCP', 'Admin']);
  assert.equal(state.secrets.get('illinoisSplunk.mcpToken:admin'), 'admin-token');

  // A duplicate name (any case) is refused by validation.
  inputs.push('ADMIN');
  await assert.rejects(state.commands['illinoisSplunk.addServer'](), /already exists/);
  inputs.length = 0;

  picks.push('Admin');
  inputs.push('Splunk Admin');
  await state.commands['illinoisSplunk.renameServer']();
  assert.deepEqual(state.settings.servers.map((s) => s.name), ['Illinois Splunk MCP', 'Splunk Admin']);
  assert.equal(state.secrets.get('illinoisSplunk.mcpToken:splunk admin'), 'admin-token');
  assert.equal(state.secrets.has('illinoisSplunk.mcpToken:admin'), false);

  picks.push('Splunk Admin');
  warnings.push('Remove');
  await state.commands['illinoisSplunk.removeServer']();
  assert.deepEqual(state.settings.servers.map((s) => s.name), ['Illinois Splunk MCP']);
  assert.equal(state.secrets.has('illinoisSplunk.mcpToken:splunk admin'), false);
  assert.equal(state.secrets.get('illinoisSplunk.mcpToken:illinois splunk mcp'), 'main-token');
  await ext.deactivate();
});

test('resolve prompts for a missing token and returns the same definition', async () => {
  const { state, ext } = await load({
    settings: { servers: [{ name: 'Everyday', url: 'https://splunk.example/mcp' }] },
    inputs: ['fresh-token'],
  });
  const [def] = await state.provider.provideMcpServerDefinitions();
  assert.equal(await state.provider.resolveMcpServerDefinition(def), def);
  assert.equal(state.secrets.get('illinoisSplunk.mcpToken:everyday'), 'fresh-token');
  await ext.deactivate();
});
