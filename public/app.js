const $=(s)=>document.querySelector(s);
const state={books:[],members:[],loans:[]};
let csrfToken='';
const esc=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,options={}){const response=await fetch('/api'+path,{...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(['POST','PUT','PATCH','DELETE'].includes(options.method)?{'X-CSRF-Token':csrfToken}:{}),...(options.headers||{})}});if(response.status===204)return null;const data=await response.json();if(!response.ok)throw new Error(data.error||'Request failed');return data;}
function notify(message,error=false){$('#notice').textContent=message;$('#notice').style.color=error?'#a4493d':'#477450';}
async function refresh(){try{[state.books,state.members,state.loans]=await Promise.all([api('/books'),api('/members'),api('/loans')]);render();}catch(e){notify(e.message,true);}}
function render(){
 const active=state.loans.filter(l=>!l.returnedAt);
 $('#total-books').textContent=state.books.length;$('#available-books').textContent=state.books.filter(b=>b.available).length;$('#total-members').textContent=state.members.length;$('#active-loans').textContent=active.length;
 const q=$('#search').value.toLowerCase(),books=state.books.filter(b=>[b.title,b.author,b.isbn].join(' ').toLowerCase().includes(q));
 $('#books').innerHTML=books.length?books.map(b=>`<tr><td>${esc(b.title)}<br><small>${esc(b.author)}</small></td><td>${esc(b.isbn||'—')}</td><td><span class="pill ${b.available?'':'out'}">${b.available?'Available':'On loan'}</span></td><td><button class="link-btn" data-edit-book="${esc(b.id)}">Edit</button>${b.available?`<button class="link-btn" data-delete="${esc(b.id)}">Remove</button>`:''}</td></tr>`).join(''):'<tr><td colspan="4" class="empty">No books found. Add your first book to get started.</td></tr>';
 $('#members').innerHTML=state.members.length?state.members.map(m=>`<li><span>${esc(m.name)}<br><small>${esc(m.email)}</small></span><span><button class="link-btn" data-edit-member="${esc(m.id)}">Edit</button><button class="link-btn" data-delete-member="${esc(m.id)}">Remove</button></span></li>`).join(''):'<li>No members yet.</li>';
 $('#loan-book').innerHTML='<option value="">Choose available book</option>'+state.books.filter(b=>b.available).map(b=>`<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('');
 $('#loan-member').innerHTML='<option value="">Choose member</option>'+state.members.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
 $('#loans').innerHTML=active.length?active.map(l=>{const b=state.books.find(x=>x.id===l.bookId),m=state.members.find(x=>x.id===l.memberId);return `<li><span>${esc(b?.title||'Book')}<br><small>${esc(m?.name||'Member')}</small></span><button class="link-btn" data-return="${esc(l.id)}">Return</button></li>`;}).join(''):'<li>No active loans.</li>';
}
$('#search').addEventListener('input',render);$('#add-book').addEventListener('click',()=>$('#book-dialog').showModal());
$('#close-dialog').addEventListener('click',()=>$('#book-dialog').close());$('#cancel-book').addEventListener('click',()=>$('#book-dialog').close());
$('#book-form').addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));try{await api('/books',{method:'POST',body:JSON.stringify(data)});e.currentTarget.reset();$('#book-dialog').close();notify('Book added.');await refresh();}catch(err){notify(err.message,true);}});
$('#member-form').addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));try{await api('/members',{method:'POST',body:JSON.stringify(data)});e.currentTarget.reset();notify('Member added.');await refresh();}catch(err){notify(err.message,true);}});
$('#books').addEventListener('click',async e=>{const id=e.target.dataset.editBook;if(!id)return;const book=state.books.find(item=>item.id===id);if(!book)return;const title=window.prompt('Book title',book.title);if(title===null)return;const author=window.prompt('Book author',book.author);if(author===null)return;const isbn=window.prompt('ISBN (leave blank if none)',book.isbn||'');if(isbn===null)return;try{await api('/books/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({title,author,isbn})});notify('Book updated.');await refresh();}catch(err){notify(err.message,true);}});
$('#members').addEventListener('click',async e=>{const id=e.target.dataset.editMember;if(!id)return;const member=state.members.find(item=>item.id===id);if(!member)return;const name=window.prompt('Member name',member.name);if(name===null)return;const email=window.prompt('Member email',member.email);if(email===null)return;try{await api('/members/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({name,email})});notify('Member updated.');await refresh();}catch(err){notify(err.message,true);}});
$('#members').addEventListener('click',async e=>{const id=e.target.dataset.deleteMember;if(!id)return;if(!window.confirm('Remove this member?'))return;try{await api('/members/'+encodeURIComponent(id),{method:'DELETE'});notify('Member removed.');await refresh();}catch(err){notify(err.message,true);}});
$('#loan-form').addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));try{await api('/loans',{method:'POST',body:JSON.stringify(data)});e.currentTarget.reset();notify('Book checked out.');await refresh();}catch(err){notify(err.message,true);}});
$('#books').addEventListener('click',async e=>{const id=e.target.dataset.delete;if(!id)return;try{await api('/books/'+encodeURIComponent(id),{method:'DELETE'});notify('Book removed.');await refresh();}catch(err){notify(err.message,true);}});
$('#loans').addEventListener('click',async e=>{const id=e.target.dataset.return;if(!id)return;try{await api('/loans/'+encodeURIComponent(id)+'/return',{method:'POST',body:'{}'});notify('Book returned.');await refresh();}catch(err){notify(err.message,true);}});
refresh();

async function showLogin(){
 const response=await fetch('/api/auth/status');
 const data=await response.json();
 csrfToken=data.csrfToken||'';
 $('#login-screen').hidden=data.authenticated;
 $('#dashboard').hidden=!data.authenticated;
 $('#logout').hidden=!data.authenticated;
 if(data.authenticated) await refresh();
}
$('#login-form').addEventListener('submit',async e=>{
 e.preventDefault();
 const data=Object.fromEntries(new FormData(e.currentTarget));
 try{
  const response=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrfToken},body:JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok) throw new Error(result.error||'Sign in failed');
  csrfToken=result.csrfToken;
  e.currentTarget.reset();
  $('#login-error').textContent='';
  await showLogin();
 }catch(error){$('#login-error').textContent=error.message;}
});
$('#logout').addEventListener('click',async()=>{
 try{await api('/auth/logout',{method:'POST',body:'{}'});csrfToken='';await showLogin();}
 catch(error){notify(error.message,true);}
});
showLogin().catch(error=>{$('#login-error').textContent=error.message;});
