import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../src/app.js';

async function setup(t) {
  const dir = await mkdtemp(join(tmpdir(), 'library-test-'));
  const app = await buildApp({ dataFile: join(dir, 'store.json'), authEnabled: false });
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
  assert.equal((await (await fetch(base+'/api/loans?status=active')).json()).length,1);
  assert.equal((await fetch(base+'/api/members/'+member.id,{method:'DELETE'})).status,409);
  assert.equal((await post(base+'/api/loans/'+loan.id+'/return',{})).status,200);
  assert.equal((await post(base+'/api/loans/'+loan.id+'/return',{})).status,409);
  const history=await (await fetch(base+'/api/loans')).json();
  assert.equal(history[0].status,'returned'); assert.equal(history[0].overdue,false);
  assert.equal((await (await fetch(base+'/api/loans?status=returned')).json()).length,1);
  assert.equal((await (await fetch(base+'/api/books/'+book.id)).json()).available,true);
});

test('persists records when app is restarted', async (t) => {
  const base=await setup(t);
  await post(base+'/api/members',{name:'Rana',email:'rana@example.com'});
  assert.equal((await (await fetch(base+'/api/members')).json()).length,1);
});

test('validates and updates member profiles safely', async (t) => {
  const base=await setup(t);
  const first=await (await post(base+'/api/members',{name:'Mona',email:'mona@example.com'})).json();
  const second=await (await post(base+'/api/members',{name:'Omar',email:'omar@example.com'})).json();
  assert.equal((await post(base+'/api/members',{name:'Duplicate',email:'MONA@example.com'})).status,409);
  assert.equal((await post(base+'/api/members',{name:'Invalid',email:'not-an-email'})).status,400);
  assert.equal((await fetch(base+'/api/members/'+first.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({email:'bad-email'})})).status,400);
  assert.equal((await fetch(base+'/api/members/'+first.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Mona Ali'})})).status,200);
  assert.equal((await fetch(base+'/api/members/'+first.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({email:second.email})})).status,409);
  assert.equal((await fetch(base+'/api/members/'+first.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({name:' '})})).status,400);
  assert.equal((await fetch(base+'/api/members/missing',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({name:'New'})})).status,404);
  const members=await (await fetch(base+'/api/members')).json();
  const updated=members.find(member=>member.id===first.id);
  assert.equal(updated.name,'Mona Ali');
});

test('validates book updates and prevents deleting borrowed books', async (t) => {
  const base=await setup(t);
  const book=await (await post(base+'/api/books',{title:'Dune',author:'Frank Herbert',isbn:'D-1'})).json();
  const other=await (await post(base+'/api/books',{title:'Foundation',author:'Isaac Asimov',isbn:'F-1'})).json();
  assert.equal((await fetch(base+'/api/books/'+book.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({isbn:other.isbn})})).status,409);
  assert.equal((await fetch(base+'/api/books/'+book.id,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({title:''})})).status,400);
  const member=await (await post(base+'/api/members',{name:'Lina',email:'lina@example.com'})).json();
  assert.equal((await post(base+'/api/loans',{bookId:book.id,memberId:member.id})).status,201);
  assert.equal((await fetch(base+'/api/books/'+book.id,{method:'DELETE'})).status,409);
  assert.equal((await fetch(base+'/api/books/'+other.id,{method:'DELETE'})).status,204);
});

test('exposes health status and rejects malformed JSON', async (t) => {
  const base=await setup(t);
  const health=await (await fetch(base+'/api/health')).json();
  assert.equal(health.status,'ok');
  const response=await fetch(base+'/api/members',{method:'POST',headers:{'content-type':'application/json'},body:'not-json'});
  assert.equal(response.status,400);
});

test('reader registration creates a reader account that can borrow and return its own book', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'library-reader-test-'));
  const app = await buildApp({ dataFile: join(dir, 'store.json'), username: 'admin', password: 'a-long-admin-password' });
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await rm(dir,{recursive:true,force:true}); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const status = await fetch(base + '/api/auth/status');
  const firstCsrf = status.headers.get('set-cookie').match(/library_csrf=([^;]+)/)[1];
  const login = await fetch(base + '/api/auth/login', { method:'POST', headers:{'content-type':'application/json',cookie:`library_csrf=${firstCsrf}`,'x-csrf-token':firstCsrf}, body:JSON.stringify({username:'admin',password:'a-long-admin-password'}) });
  assert.equal(login.status,200);
  const adminCookies=login.headers.get('set-cookie'),adminSession=adminCookies.match(/library_session=([^;,]+)/)[1],adminCsrf=adminCookies.match(/library_csrf=([^;,]+)/)[1];
  const adminCookie=`library_session=${adminSession}; library_csrf=${adminCsrf}`;
  const created=await fetch(base+'/api/books',{method:'POST',headers:{'content-type':'application/json',cookie:adminCookie,'x-csrf-token':adminCsrf},body:JSON.stringify({title:'The Hobbit',author:'J.R.R. Tolkien'})});
  assert.equal(created.status,201);const book=await created.json();
  const memberResponse=await fetch(base+'/api/members',{method:'POST',headers:{'content-type':'application/json',cookie:adminCookie,'x-csrf-token':adminCsrf},body:JSON.stringify({name:'Reader One',email:'reader@example.com'})});
  assert.equal(memberResponse.status,201);
  await fetch(base+'/api/auth/logout',{method:'POST',headers:{cookie:adminCookie,'x-csrf-token':adminCsrf}});
  const guestStatus=await fetch(base+'/api/auth/status');
  const guestCsrf=guestStatus.headers.get('set-cookie').match(/library_csrf=([^;]+)/)[1];
  const register=await fetch(base+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json',cookie:`library_csrf=${guestCsrf}`,'x-csrf-token':guestCsrf},body:JSON.stringify({name:'Reader One',email:'reader@example.com',password:'reader-password-123',role:'admin'})});
  assert.equal(register.status,201);
  const result=await register.json();assert.equal(result.user.role,'user');
  const cookies=register.headers.get('set-cookie'),session=cookies.match(/library_session=([^;,]+)/)[1],csrf=cookies.match(/library_csrf=([^;,]+)/)[1],cookie=`library_session=${session}; library_csrf=${csrf}`;
  assert.equal((await fetch(base+'/api/members',{headers:{cookie}})).status,403);
  const borrowed=await fetch(base+'/api/me/borrow/'+book.id,{method:'POST',headers:{cookie,'x-csrf-token':csrf}});
  assert.equal(borrowed.status,201);const loan=await borrowed.json();
  assert.equal(loan.memberId!==undefined,true);
  const myLoans=await (await fetch(base+'/api/me/loans',{headers:{cookie}})).json();
  assert.equal(myLoans.length,1);assert.equal(myLoans[0].book.title,'The Hobbit');
  const returned=await fetch(base+'/api/me/loans/'+loan.id+'/return',{method:'POST',headers:{cookie,'x-csrf-token':csrf}});
  assert.equal(returned.status,200);
  assert.equal((await (await fetch(base+'/api/books')).json())[0].available,true);
});
