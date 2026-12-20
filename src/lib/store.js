import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export class JsonStore {
  constructor(filePath) { this.filePath = filePath; this.data = { books: [], members: [], loans: [] }; }
  async load() {
    try { this.data = JSON.parse(await readFile(this.filePath, 'utf8')); }
    catch (error) { if (error.code !== 'ENOENT') throw error; await this.save(); }
    return this;
  }
  async save() {
    await mkdir(dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(this.data, null, 2) + '\n', 'utf8');
  }
  all(collection) { return [...this.data[collection]]; }
  find(collection, id) { return this.data[collection].find((item) => item.id === id) ?? null; }
  async insert(collection, item) { this.data[collection].push(item); await this.save(); return item; }
  async update(collection, id, patch) {
    const item = this.find(collection, id);
    if (!item) return null;
    Object.assign(item, patch, { updatedAt: new Date().toISOString() });
    await this.save();
    return item;
  }
  async remove(collection, id) {
    const index = this.data[collection].findIndex((item) => item.id === id);
    if (index < 0) return false;
    this.data[collection].splice(index, 1);
    await this.save();
    return true;
  }
}
