import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const COOKIE = 'library_session';
const CSRF_COOKIE = 'library_csrf';
const SESSION_TTL = 8 * 60 * 60 * 1000;
const sessions = new Map();

function cookies(req) {
  return Object.fromEntries((req.headers.cookie ?? '').split(';').map(part => {
    const i = part.indexOf('=');
    return i < 0 ? ['', ''] : [part.slice(0, i).trim(), decodeURIComponent(part.slice(i + 1).trim())];
  }).filter(([key]) => key));
}
function cookieOptions(secure) {
  return `Path=/; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}
function safeEqual(a, b) {
  const left = createHash('sha256').update(String(a)).digest();
  const right = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(left, right);
}

export function createAuth({ username, password, secure = process.env.NODE_ENV === 'production' } = {}) {
  if (!username || !password) throw new Error('Set LIBRARIAN_USERNAME and LIBRARIAN_PASSWORD before starting the server.');
  const expectedPassword = scryptSync(password, 'library-desk-single-admin-v1', 64);
  return async function auth(req, res, next) {
    const jar = cookies(req);
    const csrf = jar[CSRF_COOKIE];
    const sessionId = jar[COOKIE];
    const session = sessionId ? sessions.get(sessionId) : null;
    if (session && session.expiresAt <= Date.now()) sessions.delete(sessionId);
    const active = session && session.expiresAt > Date.now() ? session : null;
    const publicRoute = ['/', '/app', '/styles.css', '/app.js', '/api/health', '/api/auth/status', '/api/auth/login'].includes(req.path);
    if (req.path === '/api/auth/status') {
      const token = csrf || randomBytes(24).toString('hex');
      if (!csrf) res.set('Set-Cookie', `${CSRF_COOKIE}=${encodeURIComponent(token)}; Path=/; SameSite=Strict${secure ? '; Secure' : ''}`);
      return res.json({ authenticated: Boolean(active), csrfToken: token });
    }
    if (req.path === '/api/auth/login') {
      if (!csrf || !safeEqual(csrf, req.headers['x-csrf-token'] ?? '')) return res.status(403).json({ error: 'Invalid security token' });
      const supplied = Buffer.from(scryptSync(String(req.body?.password ?? ''), 'library-desk-single-admin-v1', 64));
      if (!safeEqual(req.body?.username ?? '', username) || !timingSafeEqual(supplied, expectedPassword)) return res.status(401).json({ error: 'Invalid username or password' });
      const id = randomBytes(32).toString('hex');
      const token = randomBytes(24).toString('hex');
      sessions.set(id, { expiresAt: Date.now() + SESSION_TTL, csrf: token });
      res.set('Set-Cookie', [
        `${COOKIE}=${id}; ${cookieOptions(secure)}`,
        `${CSRF_COOKIE}=${token}; Path=/; SameSite=Strict${secure ? '; Secure' : ''}`
      ]);
      return res.json({ authenticated: true, csrfToken: token });
    }
    if (publicRoute) return next();
    if (!active) return res.status(401).json({ error: 'Authentication required' });
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && (!csrf || !safeEqual(csrf, active.csrf) || !safeEqual(req.headers['x-csrf-token'] ?? '', active.csrf))) {
      return res.status(403).json({ error: 'Invalid security token' });
    }
    if (req.path === '/api/auth/logout' && req.method === 'POST') {
      sessions.delete(sessionId);
      res.set('Set-Cookie', [
        `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`,
        `${CSRF_COOKIE}=; Path=/; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`
      ]);
      return res.json({ authenticated: false });
    }
    return next();
  };
}
