import { buildApp } from './app.js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const port = Number(process.env.PORT ?? 3000);
const app = await buildApp();
const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
app.get('/app', async (_req, res) => res.html(await readFile(join(publicDir, 'index.html'), 'utf8')));
app.get('/styles.css', async (_req, res) => { res.type('text/css; charset=utf-8'); res.send(await readFile(join(publicDir, 'styles.css'), 'utf8')); });
app.get('/app.js', async (_req, res) => { res.type('text/javascript; charset=utf-8'); res.send(await readFile(join(publicDir, 'app.js'), 'utf8')); });
app.get('/', (_req, res) => res.html('<!doctype html><html lang="en"><meta charset="utf-8"><title>Library System API</title><body><h1>Library System is running</h1><p>Visit <a href="/app">the dashboard</a> or <a href="/api/health">the API health endpoint</a>.</p></body></html>'));

const server = app.listen(port, () => console.log(`Library System listening on http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
