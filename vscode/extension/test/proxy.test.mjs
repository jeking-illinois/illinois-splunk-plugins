// Tests proxy.js against a local mock MCP server. Run: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';

const { startProxy } = createRequire(import.meta.url)('../proxy.js');

let upstream;
let upstreamUrl;
let seen = [];
let token = 'secret-token';
let proxy;

before(async () => {
  upstream = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      seen.push({ method: req.method, url: req.url, headers: req.headers, body });
      if (req.headers.authorization !== 'Bearer secret-token') {
        res.writeHead(401, { 'www-authenticate': 'Bearer resource_metadata="https://example/.well-known"', 'content-type': 'text/plain' });
        return res.end('nope');
      }
      if (req.method === 'GET') {
        // SSE stream: two events, sent apart, to prove streaming isn't buffered.
        res.writeHead(200, { 'content-type': 'text/event-stream', 'mcp-session-id': 'abc' });
        res.write('data: one\n\n');
        setTimeout(() => res.end('data: two\n\n'), 200);
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json', 'mcp-session-id': 'abc', 'set-cookie': 'x=1' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { echo: body } }));
    });
  });
  await new Promise((r) => upstream.listen(0, '127.0.0.1', r));
  upstreamUrl = `http://127.0.0.1:${upstream.address().port}/en-US/splunkd/__raw/services/mcp`;
  proxy = await startProxy({ getUpstreamUrl: () => upstreamUrl, getToken: async () => token });
});

after(async () => {
  await proxy.close();
  upstream.close();
});

function request(url, { method = 'POST', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method, headers }, (res) => {
      const chunks = [];
      const times = [];
      res.on('data', (c) => { chunks.push(c); times.push(Date.now()); });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString(), times }));
    });
    req.on('error', reject);
    req.end(body);
  });
}

test('listens on loopback with a random key in the path', () => {
  assert.match(proxy.url, /^http:\/\/127\.0\.0\.1:\d+\/[A-Za-z0-9_-]{43}\/mcp$/);
});

test('forwards POST with the token and returns the response', async () => {
  seen = [];
  const res = await request(proxy.url, {
    headers: { 'content-type': 'application/json', authorization: 'Bearer client-supplied', cookie: 'a=b', 'mcp-session-id': 'abc' },
    body: '{"jsonrpc":"2.0","id":1,"method":"initialize"}',
  });
  assert.equal(res.status, 200);
  assert.equal(JSON.parse(res.body).result.echo, '{"jsonrpc":"2.0","id":1,"method":"initialize"}');
  assert.equal(res.headers['mcp-session-id'], 'abc');
  assert.equal(res.headers['set-cookie'], undefined);
  const up = seen[0];
  assert.equal(up.url, '/en-US/splunkd/__raw/services/mcp');
  assert.equal(up.headers.authorization, 'Bearer secret-token');
  assert.equal(up.headers.cookie, undefined);
  assert.equal(up.headers['mcp-session-id'], 'abc');
});

test('passes the query string through', async () => {
  seen = [];
  await request(`${proxy.url}?a=1&b=2`, { body: '{}' });
  assert.equal(seen[0].url, '/en-US/splunkd/__raw/services/mcp?a=1&b=2');
});

test('streams SSE responses without buffering', async () => {
  const res = await request(proxy.url, { method: 'GET', headers: { accept: 'text/event-stream' } });
  assert.equal(res.status, 200);
  assert.equal(res.body, 'data: one\n\ndata: two\n\n');
  assert.ok(res.times.length >= 2 && res.times.at(-1) - res.times[0] >= 150, 'events should arrive separately');
});

test('strips WWW-Authenticate from upstream 401 so VS Code does not start OAuth', async () => {
  token = 'wrong';
  try {
    const res = await request(proxy.url, { body: '{}' });
    assert.equal(res.status, 401);
    assert.equal(res.headers['www-authenticate'], undefined);
  } finally {
    token = 'secret-token';
  }
});

test('answers 401 with a command hint when no token is saved, without calling upstream', async () => {
  token = undefined;
  seen = [];
  try {
    const res = await request(proxy.url, { body: '{}' });
    assert.equal(res.status, 401);
    assert.equal(res.headers['www-authenticate'], undefined);
    assert.match(JSON.parse(res.body).error.message, /Set MCP Token/);
    assert.equal(seen.length, 0);
  } finally {
    token = 'secret-token';
  }
});

test('rejects a wrong key', async () => {
  const wrong = proxy.url.replace(/\/[^/]+\/mcp$/, '/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/mcp');
  seen = [];
  const res = await request(wrong, { body: '{}' });
  assert.equal(res.status, 404);
  assert.equal(seen.length, 0);
});

test('rejects browser requests (Origin) and DNS rebinding (Host)', async () => {
  seen = [];
  assert.equal((await request(proxy.url, { headers: { origin: 'https://evil.example' }, body: '{}' })).status, 403);
  assert.equal((await request(proxy.url, { headers: { host: 'evil.example' }, body: '{}' })).status, 403);
  assert.equal(seen.length, 0);
});
