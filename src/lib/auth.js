import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
const sessions=new Map(),TTL=8*60*60*1000;
const hash=(value,salt)=>scryptSync(String(value),salt,64).toString('hex');
const equal=(a,b)=>{const x=createHash('sha256').update(String(a)).digest(),y=createHash('sha256').update(String(b)).digest();return timingSafeEqual(x,y);};
function cookieMap(req){return Object.fromEntries((req.headers.cookie??'').split(';').map(p=>{const i=p.indexOf('=');return i<0?['','']:[p.slice(0,i).trim(),decodeURIComponent(p.slice(i+1).trim())];}).filter(x=>x[0]));}
export function createAuth({store,username,password,secure=process.env.NODE_ENV==='production'}={}){
 if(!username||!password)throw new Error('Set LIBRARIAN_USERNAME and LIBRARIAN_PASSWORD before starting the server.');
 const adminHash=hash(password,'library-system-admin-v1');
 return async function auth(req,res,next){
  const jar=cookieMap(req),sid=jar.library_session,csrf=jar.library_csrf,session=sid?sessions.get(sid):null;
  if(session&&session.expiresAt<=Date.now())sessions.delete(sid);
  const active=session&&session.expiresAt>Date.now()?session:null;
  const publicPaths=['/','/app','/styles.css','/app.js','/api/health','/api/books','/api/auth/status','/api/auth/register','/api/auth/login'];
  const safe=['GET','HEAD','OPTIONS'].includes(req.method);
  if(req.path==='/api/auth/status'){const token=csrf||randomBytes(24).toString('hex');if(!csrf)res.set('Set-Cookie',`library_csrf=${token}; Path=/; SameSite=Strict${secure?'; Secure':''}`);return res.json({authenticated:Boolean(active),user:active?.user??null,csrfToken:token});}
  if(req.path==='/api/auth/register'&&req.method==='POST'){
   if(!csrf||!equal(csrf,req.headers['x-csrf-token']??''))return res.status(403).json({error:'Invalid security token'});
   const {name,email,password:pass}=req.body??{};
   if(typeof name!=='string'||name.trim().length<2||typeof email!=='string'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||typeof pass!=='string'||pass.length<8)return res.status(400).json({error:'Enter a name, valid email, and password of at least 8 characters'});
   if(store.all('users').some(u=>u.email.toLowerCase()===email.trim().toLowerCase()))return res.status(409).json({error:'An account with this email already exists'});
   const existingMember=store.all('members').find(m=>m.email.toLowerCase()===email.trim().toLowerCase());
   if(existingMember?.userId)return res.status(409).json({error:'This library member already has a reader account'});
   const id=randomBytes(16).toString('hex'),salt=randomBytes(16).toString('hex'),user={id,name:name.trim(),email:email.trim(),role:'user',salt,passwordHash:hash(pass,salt),createdAt:new Date().toISOString()};
   await store.insert('users',user);
   if(existingMember)await store.update('members',existingMember.id,{userId:id,name:user.name,email:user.email});
   else await store.insert('members',{id:randomBytes(16).toString('hex'),userId:id,name:user.name,email:user.email,createdAt:new Date().toISOString()});
   const token=randomBytes(24).toString('hex'),sessionId=randomBytes(32).toString('hex'),publicUser={id,name:user.name,email:user.email,role:'user'};
   sessions.set(sessionId,{user:publicUser,expiresAt:Date.now()+TTL,csrf:token});
   res.set('Set-Cookie',[`library_session=${sessionId}; Path=/; HttpOnly; SameSite=Strict${secure?'; Secure':''}`,`library_csrf=${token}; Path=/; SameSite=Strict${secure?'; Secure':''}`]);
   return res.status(201).json({user:publicUser,csrfToken:token});
  }
  if(req.path==='/api/auth/login'&&req.method==='POST'){
   if(!csrf||!equal(csrf,req.headers['x-csrf-token']??''))return res.status(403).json({error:'Invalid security token'});
   const {email,username:adminName,password:pass}=req.body??{};
   let user=null;
   if(adminName===username&&typeof pass==='string'&&equal(hash(pass,'library-system-admin-v1'),adminHash))user={id:'configured-admin',name:'Administrator',email:'',role:'admin'};
   else {const found=store.all('users').find(u=>u.email.toLowerCase()===(email??'').trim().toLowerCase());if(found&&typeof pass==='string'&&equal(hash(pass,found.salt),found.passwordHash))user={id:found.id,name:found.name,email:found.email,role:'user'};}
   if(!user)return res.status(401).json({error:'Email or password is incorrect'});
   const token=randomBytes(24).toString('hex'),sessionId=randomBytes(32).toString('hex');sessions.set(sessionId,{user,expiresAt:Date.now()+TTL,csrf:token});
   res.set('Set-Cookie',[`library_session=${sessionId}; Path=/; HttpOnly; SameSite=Strict${secure?'; Secure':''}`,`library_csrf=${token}; Path=/; SameSite=Strict${secure?'; Secure':''}`]);
   return res.json({user,csrfToken:token});
  }
  if(req.path==='/api/auth/logout'&&req.method==='POST'){if(!active)return res.status(401).json({error:'Sign in required'});if(!csrf||!equal(csrf,active.csrf)||!equal(req.headers['x-csrf-token']??'',active.csrf))return res.status(403).json({error:'Invalid security token'});sessions.delete(sid);res.set('Set-Cookie',[`library_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`,`library_csrf=; Path=/; SameSite=Strict; Max-Age=0`]);return res.json({authenticated:false});}
  if(!active&&(publicPaths.includes(req.path)||req.path.startsWith('/api/books/'))&&safe)return next();
  if(!active)return res.status(401).json({error:'Sign in required'});
  if((req.path.startsWith('/api/members')||req.path.startsWith('/api/loans'))&&active.user.role!=='admin')return res.status(403).json({error:'Administrator access required'});
  if(publicPaths.includes(req.path)&&safe)return next();
  if(!safe&&(!csrf||!equal(csrf,active.csrf)||!equal(req.headers['x-csrf-token']??'',active.csrf)))return res.status(403).json({error:'Invalid security token'});
  req.user=active.user;
  if(req.path.startsWith('/api/me'))return active.user.role==='user'?next():res.status(403).json({error:'User account required'});
  if(req.path.startsWith('/api/members')||req.path.startsWith('/api/loans')||req.path.startsWith('/api/books')&&!safe)return active.user.role==='admin'?next():res.status(403).json({error:'Administrator access required'});
  if(req.path.startsWith('/api/'))return active.user.role==='admin'?next():res.status(403).json({error:'Administrator access required'});
  return next();
 };
}
