# Library Desk

A lightweight library management system with a public book catalogue, reader accounts, self-service borrowing, and an administrator dashboard.

## Features
- Public homepage and searchable book catalogue (no account required).
- Reader registration and sign-in.
- Readers can borrow available books themselves, view their own loans, and mark their own loans returned.
- A separately configured administrator can manage books, members, and all loans.
- Passwords are stored as salted scrypt hashes; sessions use HttpOnly SameSite cookies and CSRF tokens.
- JSON persistence, Node.js tests, GitHub Actions CI, and Docker support.

## Run locally
Requires Node.js 20 or newer.
```sh
npm start
```
Set the administrator credentials first:
```sh
export LIBRARIAN_USERNAME=admin
export LIBRARIAN_PASSWORD='use-a-long-unique-password'
npm start
```
Open http://localhost:3000. Reader registration is available on the homepage. Administrator sign-in is at /app.

For PowerShell:
```powershell
$env:LIBRARIAN_USERNAME = "admin"
$env:LIBRARIAN_PASSWORD = "use-a-long-unique-password"
npm start
```

## Borrowing rules
Reader registration always creates a reader account; it never accepts a role field. Administrator access is provisioned only through the server environment variables. Borrowing is self-service for available books, with a 14-day due date. Readers can only see and return their own loans.

## API overview
- Public: `GET /api/books`, `GET /api/books/:id`, `GET /api/health`
- Authentication: `GET /api/auth/status`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`
- Reader: `GET /api/me`, `GET /api/me/loans`, `POST /api/me/borrow/:bookId`, `POST /api/me/loans/:id/return`
- Administrator: book write endpoints, `/api/members`, and `/api/loans`

## Docker
Set `LIBRARIAN_USERNAME` and `LIBRARIAN_PASSWORD` in the environment before starting Docker Compose. Do not commit real credentials.
