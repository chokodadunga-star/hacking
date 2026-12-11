// Local server: serves the site and the /api endpoints.
// Run:  node server.js   then open http://localhost:8787

const http = require('http');
const fs = require('fs');
const path = require('path');

try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
  // No .env file: fall back to real environment variables.
}

const API_ROUTES = {
  '/api/create-order': require('./api/create-order'),
  '/api/send-email': require('./api/send-email')
};

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8787;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function notFound(res) {
  res.statusCode = 404;
  res.end('Not found');
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  const apiHandler = API_ROUTES[url.pathname];
  if (apiHandler) {
    apiHandler(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end();
      }
    });
    return;
  }

  let rel;
  try {
    rel = decodeURIComponent(url.pathname);
  } catch {
    return notFound(res);
  }
  if (rel === '/') rel = '/index.html';

  // Only serve public site files: never .env, server code, or anything outside this folder.
  const file = path.join(ROOT, rel);
  const isHidden = rel.split('/').some((part) => part.startsWith('.'));
  const isServerCode = rel.startsWith('/api/') || rel === '/server.js';
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!file.startsWith(ROOT + path.sep) || isHidden || isServerCode || !type) {
    return notFound(res);
  }

  fs.readFile(file, (err, data) => {
    if (err) return notFound(res);
    res.setHeader('Content-Type', type);
    // Make browsers (especially phones) check for a newer file on every visit
    res.setHeader('Cache-Control', 'no-cache');
    res.end(data);
  });
}).listen(PORT, () => {
  console.log(`Site running at http://localhost:${PORT}`);
});
