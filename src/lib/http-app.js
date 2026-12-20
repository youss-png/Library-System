import http from 'node:http';

function compilePath(path) {
  const names = [];
  const parts = path.split('/').filter(Boolean).map((part) => {
    if (part.startsWith(':')) { names.push(part.slice(1)); return '([^/]+)'; }
    return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });
  return { regex: new RegExp('^/' + parts.join('/') + '/?$'), names };
}

export function createApp() {
  const routes = [];
  const middleware = [];
  const app = (req, res) => app.handle(req, res);
  app.use = (fn) => { middleware.push(fn); return app; };
  app.route = (method, path, handler) => {
    if (typeof handler !== 'function') throw new TypeError('Route handler must be a function');
    routes.push({ method: method.toUpperCase(), ...compilePath(path), handler });
    return app;
  };
  for (const method of ['get','post','put','patch','delete','options','head']) app[method] = (path, handler) => app.route(method,path,handler);
  app.handle = async (req, res) => {
    enhanceResponse(res);
    const url = new URL(req.url, 'http://localhost');
    req.path = url.pathname;
    req.query = Object.fromEntries(url.searchParams);
    req.params = {};
    req.accepts = (type) => {
      const accepted = (req.headers.accept ?? '*/*').split(',').map((x) => x.trim().split(';')[0]);
      return accepted.some((entry) => entry === '*/*' || entry === type || entry === type.split('/')[0] + '/*');
    };
    let index = 0;
    const next = async (error) => {
      if (error) { if (!res.headersSent) res.status(500).json({ error: 'Internal Server Error' }); return; }
      const fn = middleware[index++];
      if (fn) { try { return await fn(req,res,next); } catch (err) { return next(err); } }
      const route = routes.find((r) => (r.method === req.method || (req.method === 'HEAD' && r.method === 'GET')) && r.regex.test(req.path));
      if (!route) return res.status(404).json({ error: 'Not Found' });
      const match = req.path.match(route.regex);
      try { req.params = Object.fromEntries(route.names.map((name,i) => [name,decodeURIComponent(match[i+1])])); }
      catch { return res.status(400).json({ error: 'Invalid URL parameter' }); }
      try { await route.handler(req,res); }
      catch (err) { if (!res.headersSent) res.status(500).json({ error: 'Internal Server Error' }); app.onError?.(err,req,res); }
    };
    await next();
  };
  app.listen = (port, callback) => http.createServer(app).listen(port, callback);
  app.onError = null;
  return app;
}

function enhanceResponse(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.set = (name,value) => { res.setHeader(name,value); return res; };
  res.type = (value) => { res.setHeader('Content-Type',value); return res; };
  res.send = (body = '') => {
    if (body !== null && typeof body === 'object' && !Buffer.isBuffer(body)) return res.json(body);
    if (!res.hasHeader('Content-Type')) res.setHeader('Content-Type','text/plain; charset=utf-8');
    res.end(body); return res;
  };
  res.json = (value) => { res.setHeader('Content-Type','application/json; charset=utf-8'); res.end(JSON.stringify(value)); return res; };
  res.redirect = (location,code = 302) => { res.statusCode = code; res.setHeader('Location',location); res.end(); return res; };
  res.html = (markup) => { res.setHeader('Content-Type','text/html; charset=utf-8'); res.end(markup); return res; };
}
