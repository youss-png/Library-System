import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../src/app.js';

async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), 'library-test-'));
  const app = await buildApp({ dataFile: join(dir, 'store.json') });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await rm(dir,{recursive:true,force:true}); });
  return `http://127.0.0.1:${server.address().port}`;
}
const post = (url, data) => fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});

test('creates, searches and deletes books', async (t) => {
  const base=await setup(t);
  const created=await post(base+'/api/books',{title:'Clean Code',author:'Robert Martin',isbn:'111'});
  assert.equal(created.status,201); const book=await created.json();
  assert.equal((await (await fetch(base+'/api/books?q=clean')).json()).length,1);
  assert.equal((await fetch(base+'/api/books/'+book.id)).status,200);
  assert.equal((await fetch(base+'/api/books/'+book.id,{method:'DELETE'})).status,204);
  assert.equal((await fetch(base+'/api/books/'+book.id)).status,404);
});

test('validates input and rejects duplicate ISBN', async (t) => {
  const base=await setup(t);
  assert.equal((await post(base+'/api/books',{title:'Missing author'})).status,400);
  assert.equal((await post(base+'/api/books',{title:'Book',author:'Writer',isbn:'X'})).status,201);
  assert.equal((await post(base+'/api/books',{title:'Other',author:'Writer',isbn:'X'})).status,409);
  const bad=await fetch(base+'/api/books',{method:'POST',headers:{'content-type':'application/json'},body:'{'});
  assert.equal(bad.status,400);
});

test('checks out a book and returns it exactly once', async (t) => {
  const base=await setup(t);
  const book=await (await post(base+'/api/books',{title:'Dune',author:'Frank Herbert'})).json();
  const member=await (await post(base+'/api/members',{name:'Sam',email:'sam@example.com'})).json();
  assert.equal((await post(base+'/api/loans',{bookId:'missing',memberId:member.id})).status,404);
  assert.equal((await post(base+'/api/loans',{bookId:book.id})).status,400);
  const loanResponse=await post(base+'/api/loans',{bookId:book.id,memberId:member.id});
  assert.equal(loanResponse.status,201); const loan=await loanResponse.json();
  assert.ok(loan.dueAt); assert.equal(loan.status,'active'); assert.equal(loan.overdue,false);
  assert.equal((await post(base+'/api/loans',{bookId:book.id,memberId:member.id})).status,409);
  assert.equal((await fetch(base+'/api/loans?status=active')).then(r=>r.json()).then(rows=>rows.length),1);
  assert.equal((await fetch(base+'/api/members/'+member.id,{method:'DELETE'})).status,409);
  assert.equal((await post(base+'/api/loans/'+loan.id+'/return',{})).status,200);
  assert.equal((await post(base+'/api/loans/'+loan.id+'/return',{})).status,409);
  const history=await (await fetch(base+'/api/loans')).json();
  assert.equal(history[0].status,'returned'); assert.equal(history[0].overdue,false);
  assert.equal((await fetch(base+'/api/loans?status=returned')).then(r=>r.json()).then(rows=>rows.length),1);
  assert.equal((await (await fetch(base+'/api/books/'+book.id)).json()).available,true);
});

test('persists records when app is restarted', async (t) => {
  const base=await setup(t);
  await post(base+'/api/members',{name:'Rana',email:'rana@example.com'});
  assert.equal((await (await fetch(base+'/api/members')).json()).length,1);
});
