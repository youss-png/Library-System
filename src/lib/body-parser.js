export async function jsonBody(req, res, next) {
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return next();
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.includes('application/json')) return next();
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1_000_000) return res.status(413).json({ error: 'Payload Too Large' });
      chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    req.body = raw ? JSON.parse(raw) : {};
    return next();
  } catch {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
}
