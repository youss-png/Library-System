import { randomUUID } from 'node:crypto';
import { createApp } from './lib/http-app.js';
import { jsonBody } from './lib/body-parser.js';
import { JsonStore } from './lib/store.js';
import { createAuth } from './lib/auth.js';

const isValidEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export async function buildApp({ dataFile = new URL('../data/library.json', import.meta.url).pathname, username = process.env.LIBRARIAN_USERNAME, password = process.env.LIBRARIAN_PASSWORD, authEnabled = true } = {}) {
  const store = await new JsonStore(dataFile).load();
  const app = createApp();
  app.use(jsonBody);
  if(authEnabled)app.use(createAuth({ store, username, password }));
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
  app.delete('/api/books/:id',async(req,res)=>{const b=store.find('books',req.params.id);if(!b)return res.status(404).json({error:'Book not found'});if(!b.available)return res.status(409).json({error:'Cannot delete a borrowed book'});await store.remove('books',req.params.id);return res.status(204).send('');});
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
    const current=store.find('members',req.params.id);if(!current)return res.status(404).json({error:'Member not found'});
    const patch={};
    if(req.body?.name!==undefined){if(typeof req.body.name!=='string'||!req.body.name.trim())return res.status(400).json({error:'name must be a non-empty string'});patch.name=req.body.name.trim();}
    if(req.body?.email!==undefined){if(typeof req.body.email!=='string'||!isValidEmail(req.body.email.trim()))return res.status(400).json({error:'email must be a valid email address'});const email=req.body.email.trim();if(store.all('members').some(m=>m.id!==req.params.id&&m.email.toLowerCase()===email.toLowerCase()))return res.status(409).json({error:'Email already registered'});patch.email=email;}
    if(!Object.keys(patch).length)return res.status(400).json({error:'At least one of name or email is required'});
    return res.json(await store.update('members',req.params.id,patch));
  });
  app.delete('/api/members/:id',async(req,res)=>{if(!store.find('members',req.params.id))return res.status(404).json({error:'Member not found'});if(store.all('loans').some(l=>l.memberId===req.params.id&&!l.returnedAt))return res.status(409).json({error:'Member has active loans'});await store.remove('members',req.params.id);return res.status(204).send('');});
  app.get('/api/loans',(req,res)=>{let loans=store.all('loans').map(l=>{const overdue=!l.returnedAt&&new Date(l.dueAt??new Date(new Date(l.borrowedAt).getTime()+14*86400000)).getTime()<Date.now();return {...l,status:l.returnedAt?'returned':overdue?'overdue':'active',overdue};});if(req.query.status)loans=loans.filter(l=>l.status===req.query.status);return res.json(loans);});
  app.post('/api/loans',async(req,res)=>{const {bookId,memberId}=req.body??{};if(typeof bookId!=='string'||typeof memberId!=='string')return res.status(400).json({error:'bookId and memberId are required'});const book=store.find('books',bookId),member=store.find('members',memberId);if(!book||!member)return res.status(404).json({error:'Book or member not found'});if(!book.available||store.all('loans').some(l=>l.bookId===bookId&&!l.returnedAt))return res.status(409).json({error:'Book already has an active loan'});const now=new Date(),loan={id:randomUUID(),bookId,memberId,borrowedAt:now.toISOString(),dueAt:new Date(now.getTime()+14*86400000).toISOString(),returnedAt:null};await store.update('books',bookId,{available:false});await store.insert('loans',loan);return res.status(201).json({...loan,status:'active',overdue:false});});
  app.post('/api/loans/:id/return',async(req,res)=>{const loan=store.find('loans',req.params.id);if(!loan)return res.status(404).json({error:'Loan not found'});if(loan.returnedAt)return res.status(409).json({error:'Loan already returned'});loan.returnedAt=new Date().toISOString();await store.save();await store.update('books',loan.bookId,{available:true});return res.json(loan);});
  app.get('/api/me',(req,res)=>res.json({id:req.user.id,name:req.user.name,email:req.user.email,role:req.user.role}));
  app.get('/api/me/loans',(req,res)=>{const member=store.all('members').find(m=>m.userId===req.user.id);return res.json(member?store.all('loans').filter(l=>l.memberId===member.id).map(l=>({...l,book:store.find('books',l.bookId),status:l.returnedAt?'returned':new Date(l.dueAt).getTime()<Date.now()?'overdue':'active'})):[]);});
  app.post('/api/me/borrow/:bookId',async(req,res)=>{const book=store.find('books',req.params.bookId);if(!book)return res.status(404).json({error:'Book not found'});if(!book.available||store.all('loans').some(l=>l.bookId===book.id&&!l.returnedAt))return res.status(409).json({error:'This book is already borrowed'});const member=store.all('members').find(m=>m.userId===req.user.id);if(!member)return res.status(409).json({error:'Member profile is missing'});const now=new Date(),loan={id:randomUUID(),bookId:book.id,memberId:member.id,borrowedAt:now.toISOString(),dueAt:new Date(now.getTime()+14*86400000).toISOString(),returnedAt:null};await store.update('books',book.id,{available:false});await store.insert('loans',loan);return res.status(201).json({...loan,status:'active',overdue:false});});
  app.post('/api/me/loans/:id/return',async(req,res)=>{const member=store.all('members').find(m=>m.userId===req.user.id),loan=store.find('loans',req.params.id);if(!loan||!member||loan.memberId!==member.id)return res.status(404).json({error:'Loan not found'});if(loan.returnedAt)return res.status(409).json({error:'Loan already returned'});loan.returnedAt=new Date().toISOString();await store.save();await store.update('books',loan.bookId,{available:true});return res.json(loan);});
  return app;
}
