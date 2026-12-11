// Shared helpers for the API endpoints.
// (Files whose names start with _ are not exposed as routes on Vercel.)

const WINDOW_MS = 10 * 60 * 1000;

// Returns a function that reports whether this visitor's IP has made more than
// `maxPerWindow` requests in the last 10 minutes.
function createRateLimiter(maxPerWindow) {
  const hits = new Map();
  return function isRateLimited(req) {
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const ip = forwarded || (req.socket && req.socket.remoteAddress) || 'unknown';
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
    recent.push(now);
    hits.set(ip, recent);
    return recent.length > maxPerWindow;
  };
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body; // already parsed (Vercel)
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10000) throw new Error('Body too large');
  }
  return raw ? JSON.parse(raw) : {};
}

function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

module.exports = { createRateLimiter, readJson, reply };
