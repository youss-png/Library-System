# Library Desk — Library Management System

**Library Desk** is a lightweight web-based library management system built with native Node.js. It helps a librarian manage a book catalogue, register members, track borrowing and returns, and monitor collection activity through a responsive dashboard.

The project includes a small HTTP framework, JSON REST API, local JSON persistence, automated tests, GitHub Actions CI and Docker support. It is designed as an individual academic project and is easy to run and extend.

## Main features
- Responsive browser dashboard for books, members and circulation.
- Book catalogue: create, view, update, delete available books and search by title, author or ISBN.
- Member registration with duplicate-email validation.
- Checkout and return workflow with availability checks.
- JSON REST API and health endpoint.
- Single-librarian sign-in with protected API routes, secure session cookies and CSRF checks.
- Local JSON persistence.
- Node's built-in test runner, GitHub Actions CI and Docker support.

## Tech stack
- Node.js 20+ (native ES modules).
- HTML, CSS and browser JavaScript.
- JSON file persistence.
- Node.js `node:test`.
- GitHub Actions and Docker.

## Run locally
```bash
git clone https://github.com/youss-png/Library-System.git
cd Library-System
npm install
npm start
```
Open **http://localhost:3000**. Use `npm run dev` for watch mode. Set `PORT=4000` to use another port.

## Librarian sign-in

The dashboard and all library-management API routes require one librarian account. Set `LIBRARIAN_USERNAME` and `LIBRARIAN_PASSWORD` as environment variables before starting the server. Use a long, unique password and never commit real credentials to Git. The application does not provide public registration. Sessions expire after eight hours.

Example (PowerShell):
```powershell
$env:LIBRARIAN_USERNAME = "librarian"
$env:LIBRARIAN_PASSWORD = "replace-with-a-long-random-password"
npm start
```

For Docker Compose, export the same two variables in the shell before running `docker compose up --build`.

## API reference
All endpoints are prefixed by `/api`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Public health check |
| GET | `/api/books?q=term` | List/search books |
| POST | `/api/books` | Create a book: title, author, optional isbn |
| GET | `/api/books/:id` | Get one book |
| PATCH | `/api/books/:id` | Update title, author or ISBN |
| DELETE | `/api/books/:id` | Delete an available book |
| GET | `/api/members` | List members |
| POST | `/api/members` | Register member: name, email |
| PATCH | `/api/members/:id` | Update member name or email |
| DELETE | `/api/members/:id` | Delete member when no active loans |
| GET | `/api/loans` | List loans |
| POST | `/api/loans` | Checkout: bookId, memberId |
| POST | `/api/loans/:id/return` | Return a loan |

Example:
```bash
curl -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d '{"title":"Dune","author":"Frank Herbert"}'
```

## Quality checks
```bash
npm test
npm run check
npm run test:coverage
```

## Docker
```bash
docker compose up --build
```
A named volume stores runtime JSON data.

## Repository structure
```text
src/                  # HTTP core, API routes, JSON store and server
public/               # Dashboard HTML, CSS and browser JavaScript
test/                 # Automated tests
docs/SRS.md           # Software requirements
docs/ARCHITECTURE.md  # Architecture and UML
docs/diagrams/        # Use-case, sequence and activity diagrams
docs/agile/           # Backlog, milestones and development log
.github/workflows/    # GitHub Actions CI
```

## Project management
This is an **individual project**. The repository owner handles backend, frontend, tests, documentation, integration and release.

- [Solo development plan](docs/TEAM-PLAN.md)
- [Phase 1 requirements](docs/phase1/PHASE-1-REQUIREMENTS.md)
- [Product backlog](docs/agile/BACKLOG.md)
- [Milestones](docs/agile/MILESTONES.md)
- [SRS](docs/SRS.md)
- [Architecture](docs/ARCHITECTURE.md)

Create the GitHub Projects board manually from the repository's **Projects** tab:
1. Create **Library Desk — Solo Project Board**.
2. Add Issues #10–#14.
3. Add Status (Todo / In Progress / In Review / Done), Priority, Estimate and Due date fields.
4. Update the board as each issue moves through implementation and review.

## Release checklist
See [Release and Deployment Checklist](docs/RELEASE-CHECKLIST.md) for verification, Docker checks, deployment prerequisites and rollback steps.

## Deployment status
The application is container-ready, but a public deployment has not been configured. No live URL is claimed. A real deployment requires selecting a hosting provider, configuring persistent storage and secrets, then verifying the public HTTPS URL and health endpoint.

## Development workflow
Use one feature branch per workstream, make focused commits, open a PR into `main`, link the relevant Issue, verify tests and CI, then merge. Never commit directly to `main` for feature work.
