import { randomUUID } from 'node:crypto';
import { createApp } from './lib/http-app.js';
import { jsonBody } from './lib/body-parser.js';
import { JsonStore } from './lib/store.js';
import { createAuth } from './lib/auth.js';

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export async function buildApp({ dataFile = new URL('../data/library.json', import.meta.url).pathname, auth = true, username = process.env.LIBRARIAN_USERNAME, password = process.env.LIBRARIAN_PASSWORD } = {}) {
  const store = await new JsonStore(dataFile).load();
  const app = createApp();
  app.use(jsonBody);
  if (auth) app.use(createAuth({ username, password }));
  app.get('/api/health', (_req,res) => res.json({status:'ok',service:'library-system'}));
  app.get('/api/books',(req,res) => {
    let books=store.all('books');
    if(req.query.q){const q=req.query.q.toLowerCase();books=books.filter(b=>[b.title,b.author,b.isbn].some(v=>v?.toLowerCase().includes(q)));}
    return res.json(books);
  });
  app.post('/api/books',async(req,res)=>{
    const {title,author,isbn=''}=req.body??{};
    if(typeof title!=='string'||!title.trim()||typeof author!=='string'||!author.trim())return res.status(400).json({error:'title and author are required'});
    if(typeof isbn!=='string')return res.status(400).json({error:'isbn must be a string'});
    if(isbn.trim()&&store.all('books').some(b=>b.isbn===isbn.trim()))return res.status(409).json({error:'ISBN already exists'});
    const book={id:randomUUID(),title:title.trim(),author:author.trim(),isbn:isbn.trim(),available:true,createdAt:new Date().toISOString()};
    await store.insert('books',book);return res.status(201).json(book);
  });
  app.get('/api/books/:id',(req,res)=>{const b=store.find('books',req.params.id);return b?res.json(b):res.status(404).json({error:'Book not found'});});
  app.patch('/api/books/:id',async(req,res)=>{
    const current=store.find('books',req.params.id);if(!current)return res.status(404).json({error:'Book not found'});
    const patch={};
    for(const key of ['title','author','isbn'])if(req.body?.[key]!==undefined){if(typeof req.body[key]!=='string'||!req.body[key].trim())return res.status(400).json({error:key+' must be a non-empty string'});patch[key]=req.body[key].trim();}
    if(patch.isbn&&store.all('books').some(b=>b.id!==req.params.id&&b.isbn===patch.isbn))return res.status(409).json({error:'ISBN already exists'});
    return res.json(await store.update('books',req.params.id,patch));
  });
  app.delete('/api/books/:id',async(req,res)=>{
    const b=store.find('books',req.params.id);if(!b)return res.status(404).json({error:'Book not found'});
    if(!b.available)return res.status(409).json({error:'Cannot delete a borrowed book'});
    await store.remove('books',req.params.id);return res.status(204).send('');
  });
  app.get('/api/members',(_req,res)=>res.json(store.all('members')));
  app.post('/api/members',async(req,res)=>{
    const {name,email}=req.body??{};
    if(typeof name!=='string'||!name.trim()||typeof email!=='string'||!email.trim())return res.status(400).json({error:'name and email are required'});
    if(!isValidEmail(email.trim()))return res.status(400).json({error:'email must be a valid email address'});
    if(store.all('members').some(m=>m.email.toLowerCase()===email.trim().toLowerCase()))return res.status(409).json({error:'Email already registered'});
    const member={id:randomUUID(),name:name.trim(),email:email.trim(),createdAt:new Date().toISOString()};
    await store.insert('members',member);return res.status(201).json(member);
  });
  app.patch('/api/members/:id',async(req,res)=>{
    const current=store.find('members',req.params.id);
    if(!current)return res.status(404).json({error:'Member not found'});
    const patch={};
    if(req.body?.name!==undefined){
      if(typeof req.body.name!=='string'||!req.body.name.trim())return res.status(400).json({error:'name must be a non-empty string'});
      patch.name=req.body.name.trim();
    }
    if(req.body?.email!==undefined){
      if(typeof req.body.email!=='string'||!req.body.email.trim())return res.status(400).json({error:'email must be a non-empty string'});
      const email=req.body.email.trim();
      if(!isValidEmail(email))return res.status(400).json({error:'email must be a valid email address'});
      if(store.all('members').some(m=>m.id!==req.params.id&&m.email.toLowerCase()===email.toLowerCase()))return res.status(409).json({error:'Email already registered'});
      patch.email=email;
    }
    if(Object.keys(patch).length===0)return res.status(400).json({error:'At least one of name or email is required'});
    return res.json(await store.update('members',req.params.id,patch));
  });
  app.delete('/api/members/:id',async(req,res)=>{
    if(!store.find('members',req.params.id))return res.status(404).json({error:'Member not found'});
    const active=store.all('loans').some(l=>l.memberId===req.params.id&&!l.returnedAt);
    if(active)return res.status(409).json({error:'Member has active loans'});
    await store.remove('members',req.params.id);return res.status(204).send('');
  });
  app.get('/api/loans',(req,res)=>{
    const now=Date.now();
    let loans=store.all('loans').map(loan=>{
      const dueAt=loan.dueAt??new Date(new Date(loan.borrowedAt).getTime()+14*24*60*60*1000).toISOString();
      const overdue=!loan.returnedAt&&new Date(dueAt).getTime()<now;
      return {...loan,dueAt,status:loan.returnedAt?'returned':overdue?'overdue':'active',overdue};
    });
    if(req.query.status==='active')loans=loans.filter(loan=>!loan.returnedAt);
    if(req.query.status==='returned')loans=loans.filter(loan=>Boolean(loan.returnedAt));
    if(req.query.status==='overdue')loans=loans.filter(loan=>loan.overdue);
    return res.json(loans);
  });
  app.post('/api/loans',async(req,res)=>{
    const {bookId,memberId}=req.body??{};
    if(typeof bookId!=='string'||typeof memberId!=='string')return res.status(400).json({error:'bookId and memberId are required'});
    const book=store.find('books',bookId),member=store.find('members',memberId);
    if(!book||!member)return res.status(404).json({error:'Book or member not found'});
    if(!book.available||store.all('loans').some(loan=>loan.bookId===bookId&&!loan.returnedAt))return res.status(409).json({error:'Book already has an active loan'});
    const borrowedAt=new Date();
    const dueAt=new Date(borrowedAt.getTime()+14*24*60*60*1000).toISOString();
    const loan={id:randomUUID(),bookId,memberId,borrowedAt:borrowedAt.toISOString(),dueAt,returnedAt:null};
    await store.update('books',bookId,{available:false});await store.insert('loans',loan);
    return res.status(201).json({...loan,status:'active',overdue:false});
  });
  app.post('/api/loans/:id/return',async(req,res)=>{
    const loan=store.find('loans',req.params.id);if(!loan)return res.status(404).json({error:'Loan not found'});
    if(loan.returnedAt)return res.status(409).json({error:'Loan already returned'});
    const book=store.find('books',loan.bookId);if(!book)return res.status(409).json({error:'Loan book no longer exists'});
    loan.returnedAt=new Date().toISOString();await store.save();await store.update('books',loan.bookId,{available:true});
    return res.json(loan);
  });
  return app;
}
