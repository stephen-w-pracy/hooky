'use strict';

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT        = parseInt(process.env.HOOKY_PORT || '3084', 10);
const MAX_HOOKS   = parseInt(process.env.HOOKY_MAX_HOOKS || '100', 10);

// ── In-memory store ──────────────────────────────────────────────────────────

const hooks = [];   // newest first
let   nextId = 1;

function addHook(body) {
  let parsed = null;
  try { parsed = JSON.parse(body); } catch (_) { parsed = body; }

  const hook = {
    id:        nextId++,
    timestamp: new Date().toISOString(),
    payload:   parsed,
  };

  hooks.unshift(hook);
  if (hooks.length > MAX_HOOKS) hooks.pop();

  broadcast(hook);
  return hook;
}

// ── SSE broker ───────────────────────────────────────────────────────────────

const clients = new Set();

function broadcast(hook) {
  const data = `data: ${JSON.stringify(hook)}\n\n`;
  for (const res of clients) {
    try { res.write(data); } catch (_) { clients.delete(res); }
  }
}

// ── Static frontend ──────────────────────────────────────────────────────────

const FRONTEND = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));

// ── Request router ───────────────────────────────────────────────────────────

const server = http.createServer((req, res) => {
  const url    = req.url.split('?')[0];
  const method = req.method.toUpperCase();

  // POST /webhook  – receive a webhook
  if (method === 'POST' && url === '/webhook') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      const hook = addHook(body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, id: hook.id }));
    });
    return;
  }

  // GET /hooks  – return all stored hooks as JSON
  if (method === 'GET' && url === '/hooks') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(hooks));
    return;
  }

  // GET /events  – SSE stream
  if (method === 'GET' && url === '/events') {
    res.writeHead(200, {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection':    'keep-alive',
      'X-Accel-Buffering': 'no',   // tell nginx not to buffer SSE
    });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  // GET /  – serve the frontend
  if (method === 'GET' && (url === '/' || url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(FRONTEND);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Hooky listening on 127.0.0.1:${PORT}`);
});
