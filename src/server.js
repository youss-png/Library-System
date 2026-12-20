import { buildApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const app = await buildApp();
app.get('/', (_req, res) => res.html('<!doctype html><html lang="en"><meta charset="utf-8"><title>Library System API</title><body><h1>Library System is running</h1><p>Visit <a href="/app">the dashboard</a> or <a href="/api/health">the API health endpoint</a>.</p></body></html>'));

const server = app.listen(port, () => console.log(`Library System listening on http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
