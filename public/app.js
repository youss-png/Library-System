const $ = (selector) => document.querySelector(selector);
const state = { books: [], members: [], loans: [] };
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path, options = {}) {
  const response = await fetch('/api' + path, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
function notify(message, error = false) { $('#notice').textContent = message; $('#notice').style.color = error ? '#a4493d' : '#477450'; }
async function refresh() {
  try {
    [state.books, state.members, state.loans] = await Promise.all([api('/books'), api('/members'), api('/loans')]);
    render();
  } catch (error) { notify(error.message, true); }
}
function render() {
  const active = state.loans.filter((loan) => !loan.returnedAt);
  $('#total-books').textContent = state.books.length;
  $('#available-books').textContent = state.books.filter((book) => book.available).length;
  $('#total-members').textContent = state.members.length;
  $('#active-loans').textContent = active.length;
  const query = $('#search').value.toLowerCase();
  const books = state.books.filter((b) => [b.title,b.author,b.isbn].join(' ').toLowerCase().includes(query));
  $('#books').innerHTML = books.length ? books.map((b) => `<tr><td>${esc(b.title)}<br><small>${esc(b.author)}</small></td><td>${esc(b.isbn || '—')}</td><td><span class="pill ${b.available?'':'out'}">${b.available?'Available':'On loan'}</span></td><td>${b.available?`<button class="link-btn" data-delete="${esc(b.id)}">Remove</button>`:''}</td></tr>`).join('') : '<tr><td colspan="4" class="empty">No books found. Add your first book to get started.</td></tr>';
  $('#members').innerHTML = state.members.length ? state.members.map((m) => `<li><span>${esc(m.name)}</span><span>${esc(m.email)}</span></li>`).join('') : '<li>No members yet.</li>';
  $('#loan-book').innerHTML = '<option value="">Choose available book</option>' + state.books.filter((b)=>b.available).map((b)=>`<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('');
  $('#loan-member').innerHTML = '<option value="">Choose member</option>' + state.members.map((m)=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('');
  $('#loans').innerHTML = active.length ? active.map((l) => { const b=state.books.find((x)=>x.id===l.bookId); const m=state.members.find((x)=>x.id===l.memberId); return `<li><span>${esc(b?.title || 'Book')}<br><small>${esc(m?.name || 'Member')}</small></span><button class="link-btn" data-return="${esc(l.id)}">Return</button></li>`; }).join('') : '<li>No active loans.</li>';
}
$('#search').addEventListener('input', render);
$('#add-book').addEventListener('click', () => $('#book-dialog').showModal());
$('#close-dialog').addEventListener('click', () => $('#book-dialog').close());
$('#cancel-book').addEventListener('click', () => $('#book-dialog').close());
$('#book-form').addEventListener('submit', async (event) => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
  try { await api('/books', { method:'POST', body:JSON.stringify(data) }); event.currentTarget.reset(); $('#book-dialog').close(); notify('Book added.'); await refresh(); }
  catch(error) { notify(error.message,true); }
});
$('#member-form').addEventListener('submit', async (event) => {
  event.preventDefault(); const data=Object.fromEntries(new FormData(event.currentTarget));
  try { await api('/members',{method:'POST',body:JSON.stringify(data)}); event.currentTarget.reset(); notify('Member added.'); await refresh(); } catch(error){notify(error.message,true);}
});
$('#loan-form').addEventListener('submit', async (event) => {
  event.preventDefault(); const data=Object.fromEntries(new FormData(event.currentTarget));
  try { await api('/loans',{method:'POST',body:JSON.stringify(data)}); event.currentTarget.reset(); notify('Book checked out.'); await refresh(); } catch(error){notify(error.message,true);}
});
$('#books').addEventListener('click', async (event) => {
  const id=event.target.dataset.delete; if(!id)return;
  try { await api('/books/'+encodeURIComponent(id),{method:'DELETE'}); notify('Book removed.'); await refresh(); } catch(error){notify(error.message,true);}
});
$('#loans').addEventListener('click', async (event) => {
  const id=event.target.dataset.return; if(!id)return;
  try { await api('/loans/'+encodeURIComponent(id)+'/return',{method:'POST'}); notify('Book returned.'); await refresh(); } catch(error){notify(error.message,true);}
});
refresh();