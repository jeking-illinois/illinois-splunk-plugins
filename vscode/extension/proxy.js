// Loopback proxy that adds the bearer token to requests for the Illinois Splunk MCP Server.
//
// Why: VS Code copies every extension-provided MCP server definition, headers included, into
// a plain-text .mcp.json for the Copilot CLI agent host, which never calls the extension's
// resolveMcpServerDefinition. A token in the definition therefore lands on disk; a token added
// only at resolve time never reaches agent sessions. Instead, the definition points at this
// proxy (http://127.0.0.1:<port>/<key>/mcp), and the token stays in memory in the extension host.
//
// No dependency on the vscode module, so it can be tested with plain Node.
const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');

// Hop-by-hop headers, plus headers the proxy sets itself or must not forward.
const DROP_REQUEST_HEADERS = new Set([
  'host', 'connection', 'keep-alive', 'proxy-connection', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade', 'authorization', 'cookie',
]);
const DROP_RESPONSE_HEADERS = new Set([
  'connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'trailer', 'set-cookie',
  // Splunk answers 401 with a WWW-Authenticate challenge that points at its OAuth server.
  // Passing it on makes VS Code start an OAuth sign-in; this extension uses tokens only.
  'www-authenticate',
]);

function sameSecret(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function sendError(res, status, message) {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  const body = JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32000, message } });
  res.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) });
  res.end(body);
}

/**
 * Starts the proxy on 127.0.0.1 with an OS-assigned port.
 * @param {{ getUpstreamUrl: () => string, getToken: () => Promise<string | undefined>, log?: (msg: string) => void }} options
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
function startProxy({ getUpstreamUrl, getToken, log = () => {} }) {
  // Random per-session path segment: only a client that was given the definition can use the proxy.
  const key = crypto.randomBytes(32).toString('base64url');
  const basePath = `/${key}/mcp`;
  let port = 0;

  const server = http.createServer(async (req, res) => {
    try {
      const [path, query] = (req.url || '').split(/\?(.*)/s, 2);
      // Reject DNS-rebinding attempts (Host must be the loopback address) and browser
      // requests (MCP clients don't send Origin; browsers do).
      if (req.headers.host !== `127.0.0.1:${port}` || req.headers.origin !== undefined) {
        return sendError(res, 403, 'Forbidden');
      }
      if (!sameSecret(path, basePath)) {
        return sendError(res, 404, 'Not found');
      }

      const upstreamUrl = getUpstreamUrl();
      if (!upstreamUrl) {
        return sendError(res, 503, 'Illinois Splunk MCP Server URL is not set. Run "Illinois Splunk: Set MCP Server URL" in VS Code.');
      }
      const token = await getToken();
      if (!token) {
        return sendError(res, 401, 'No Illinois Splunk MCP token is saved. Run "Illinois Splunk: Set MCP Token" in VS Code.');
      }

      const target = new URL(upstreamUrl);
      if (query) target.search = target.search ? `${target.search}&${query}` : `?${query}`;

      const headers = {};
      for (const [name, value] of Object.entries(req.headers)) {
        if (!DROP_REQUEST_HEADERS.has(name)) headers[name] = value;
      }
      headers.authorization = `Bearer ${token}`;

      const transport = target.protocol === 'https:' ? https : http;
      const upstream = transport.request(target, { method: req.method, headers }, (upRes) => {
        const outHeaders = {};
        for (const [name, value] of Object.entries(upRes.headers)) {
          if (!DROP_RESPONSE_HEADERS.has(name)) outHeaders[name] = value;
        }
        if (upRes.statusCode === 401 || upRes.statusCode === 403) {
          log(`Splunk rejected the token (HTTP ${upRes.statusCode}). Set a new one with "Illinois Splunk: Set MCP Token".`);
        }
        res.writeHead(upRes.statusCode || 502, upRes.statusMessage, outHeaders);
        // Flush headers right away so streamed (SSE) responses start immediately.
        res.flushHeaders();
        upRes.pipe(res);
        upRes.on('error', () => res.destroy());
      });
      upstream.on('error', (err) => {
        log(`Upstream request failed: ${err.message}`);
        sendError(res, 502, `Could not reach the Illinois Splunk MCP Server: ${err.message}`);
      });
      // Client went away (e.g. closed SSE stream): stop the upstream request too.
      res.on('close', () => upstream.destroy());
      req.pipe(upstream);
    } catch (err) {
      log(`Proxy error: ${err.message}`);
      sendError(res, 500, 'Proxy error');
    }
  });

  // Long-lived SSE streams must not be cut off by Node's default timeouts.
  server.requestTimeout = 0;
  server.headersTimeout = 60_000;
  server.keepAliveTimeout = 5_000;

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      port = server.address().port;
      resolve({
        url: `http://127.0.0.1:${port}${basePath}`,
        close: () => new Promise((done) => {
          server.closeAllConnections?.();
          server.close(() => done());
        }),
      });
    });
  });
}

module.exports = { startProxy };
