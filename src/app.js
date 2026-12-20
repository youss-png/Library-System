import { randomUUID } from 'node:crypto';
import { createApp } from './lib/http-app.js';
import { jsonBody } from './lib/body-parser.js';
import { JsonStore } from './lib/store.js';

export async function buildApp({ dataFile = new URL('../data/library.json', import.meta.url).pathname } = {}) {
  const store = await new JsonStore(dataFile).load();
  const app = createApp();
  app.use(jsonBody);

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'library-system' }));
  app.get('/api/books', (req, res) => {
    let books = store.all('books');
    if (req.query.q) books = books.filter((b) => [b.title, b.author, b.isbn].some((v) => v?.toLowerCase().includes(req.query.q.toLowerCase())));
    return res.json(books);
  });
  app.post('/api/books', async (req, res) => {
    const { title, author, isbn = '' } = req.body ?? {};
    if (!title?.trim() || !author?.trim()) return res.status(400).json({ error: 'title and author are required' });
    if (isbn && store.all('books').some((b) => b.isbn === isbn)) return res.status(409).json({ error: 'ISBN already exists' });
    const book = { id: randomUUID(), title: title.trim(), author: author.trim(), isbn, available: true, createdAt: new Date().toISOString() };
    await store.insert('books', book);
    return res.status(201).json(book);
  });
  app.get('/api/books/:id', (req, res) => {
    const book = store.find('books', req.params.id);
    return book ? res.json(book) : res.status(404).json({ error: 'Book not found' });
  });
  app.patch('/api/books/:id', async (req, res) => {
    const patch = {};
    for (const key of ['title', 'author', 'isbn']) if (typeof req.body?.[key] === 'string' && req.body[key].trim()) patch[key] = req.body[key].trim();
    const book = await store.update('books', req.params.id, patch);
    return book ? res.json(book) : res.status(404).json({ error: 'Book not found' });
  });
  app.delete('/api/books/:id', async (req, res) => {
    const book = store.find('books', req.params.id);
    if (!book) return res.status(404).json({ error: 'Book not found' });
    if (!book.available) return res.status(409).json({ error: 'Cannot delete a borrowed book' });
    await store.remove('books', req.params.id);
    return res.status(204).send('');
  });

  app.get('/api/members', (_req, res) => res.json(store.all('members')));
  app.post('/api/members', async (req, res) => {
    const { name, email } = req.body ?? {};
    if (!name?.trim() || !email?.trim()) return res.status(400).json({ error: 'name and email are required' });
    if (store.all('members').some((m) => m.email.toLowerCase() === email.toLowerCase())) return res.status(409).json({ error: 'Email already registered' });
    const member = { id: randomUUID(), name: name.trim(), email: email.trim(), createdAt: new Date().toISOString() };
    await store.insert('members', member);
    return res.status(201).json(member);
  });
  app.delete('/api/members/:id', async (req, res) => {
    const activeLoan = store.all('loans').some((l) => l.memberId === req.params.id && !l.returnedAt);
    if (activeLoan) return res.status(409).json({ error: 'Member has active loans' });
    return await store.remove('members', req.params.id) ? res.status(204).send('') : res.status(404).json({ error: 'Member not found' });
  });

  app.get('/api/loans', (_req, res) => res.json(store.all('loans')));
  app.post('/api/loans', async (req, res) => {
    const { bookId, memberId } = req.body ?? {};
    const book = store.find('books', bookId);
    const member = store.find('members', memberId);
    if (!book || !member) return res.status(404).json({ error: 'Book or member not found' });
    if (!book.available) return res.status(409).json({ error: 'Book is already borrowed' });
    const loan = { id: randomUUID(), bookId, memberId, borrowedAt: new Date().toISOString(), returnedAt: null };
    await store.update('books', bookId, { available: false });
    await store.insert('loans', loan);
    return res.status(201).json(loan);
  });
  app.post('/api/loans/:id/return', async (req, res) => {
    const loan = store.find('loans', req.params.id);
    if (!loan) return res.status(404).json({ error: 'Loan not found' });
    if (loan.returnedAt) return res.status(409).json({ error: 'Loan already returned' });
    loan.returnedAt = new Date().toISOString();
    await store.save();
    await store.update('books', loan.bookId, { available: true });
    return res.json(loan);
  });

  return app;
}
