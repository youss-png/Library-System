import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from './app.js';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const port = Number(process.env.PORT ?? 3000);
const app = await buildApp();
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8' };
app.get('/', async (_req, res) => {
  const file = join(root, 'index.html');
  res.type(types['.html']);
  createReadStream(file).pipe(res);
});
app.get('/styles.css', (_req, res) => { res.type(types['.css']); createReadStream(join(root,'styles.css')).pipe(res); });
app.get('/app.js', (_req, res) => { res.type(types['.js']); createReadStream(join(root,'app.js')).pipe(res); });

const server = app.listen(port, () => console.log(`Library System listening on http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
