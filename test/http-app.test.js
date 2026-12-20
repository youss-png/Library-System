import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/lib/http-app.js';

async function withServer(app, run) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(base); } finally { await new Promise((resolve) => server.close(resolve)); }
}

test('matches route parameters and query strings', async () => {
  const app = createApp();
  app.get('/hello/:name', (req, res) => res.json({ name: req.params.name, term: req.query.q }));
  await withServer(app, async (base) => {
    const response = await fetch(base + '/hello/Ada?q=books');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { name: 'Ada', term: 'books' });
  });
});

test('returns 404 for an unknown route', async () => {
  const app = createApp();
  await withServer(app, async (base) => assert.equal((await fetch(base + '/missing')).status, 404));
});

test('supports text, HTML, JSON and redirect helpers', async () => {
  const app = createApp();
  app.get('/text', (_req, res) => res.status(202).send('hello'));
  app.get('/html', (_req, res) => res.html('<h1>Hi</h1>'));
  app.get('/json', (_req, res) => res.json({ ok: true }));
  app.get('/go', (_req, res) => res.redirect('/text', 301));
  await withServer(app, async (base) => {
    const text = await fetch(base + '/text');
    assert.equal(text.status, 202); assert.equal(await text.text(), 'hello');
    const html = await fetch(base + '/html');
    assert.match(html.headers.get('content-type'), /text\/html/);
    assert.equal(await html.text(), '<h1>Hi</h1>');
    const json = await fetch(base + '/json');
    assert.deepEqual(await json.json(), { ok: true });
    const redirect = await fetch(base + '/go', { redirect: 'manual' });
    assert.equal(redirect.status, 301); assert.equal(redirect.headers.get('location'), '/text');
  });
});

test('executes middleware in order', async () => {
  const app = createApp();
  app.use((req, _res, next) => { req.marker = 'middleware'; return next(); });
  app.get('/', (req, res) => res.send(req.marker));
  await withServer(app, async (base) => assert.equal(await (await fetch(base)).text(), 'middleware'));
});
