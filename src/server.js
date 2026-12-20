import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from './app.js';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const port = Number(process.env.PORT ?? 3000);
const app = await buildApp();
const assets = { '/':'index.html', '/styles.css':'styles.css', '/app.js':'app.js' };
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8' };
for (const [route,fileName] of Object.entries(assets)) {
  app.get(route, async (_req,res) => {
    const file = join(root,fileName);
    try { await stat(file); res.type(types[file.slice(file.lastIndexOf('.'))]); createReadStream(file).on('error',() => { if(!res.headersSent) res.status(500).send('Asset error'); }).pipe(res); }
    catch { res.status(404).send('Not Found'); }
  });
}
const server = app.listen(port,() => console.log(`Library System listening on http://localhost:${port}`));
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,() => server.close(() => process.exit(0)));
