# Library Desk — Library Management System

A lightweight, beginner-friendly library management application built with native Node.js modules. It includes a browser dashboard and a JSON REST API for books, members and loans. No database server, framework dependency, or prescribed folder convention is required.

## Features
- Responsive dashboard for collection, members and circulation.
- Book CRUD, title/author/ISBN search, duplicate ISBN validation.
- Member registration with duplicate-email validation.
- Check-out and return workflow with availability checks.
- JSON REST API and a small dependency-free HTTP framework.
- Optional local JSON persistence in `data/library.json`.
- Node's built-in test runner and GitHub Actions CI.
- Docker and Docker Compose support.

## Requirements
Node.js 20+ and npm. No external database is required.

## Run locally
```bash
git clone https://github.com/youss-png/Library-System.git
cd Library-System
npm install
npm start
```
Open **http://localhost:3000**. For development use `npm run dev`. Configure another port with `PORT=4000 npm start`.

## Tiny Hello World (framework API)
```js
import { createApp } from './src/lib/http-app.js';
const app = createApp();
app.get('/', (_req, res) => res.send('Hello World!'));
app.listen(3000, () => console.log('http://localhost:3000'));
```
The core also supports `post`, `put`, `patch`, `delete`, `status`, `set`, `type`, `json`, `html`, and `redirect`.

## API reference
All endpoints are prefixed by `/api`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/books?q=term` | List/search books |
| POST | `/api/books` | Create: title, author, optional isbn |
| GET | `/api/books/:id` | Get a book |
| PATCH | `/api/books/:id` | Update title, author or ISBN |
| DELETE | `/api/books/:id` | Delete an available book |
| GET | `/api/members` | List members |
| POST | `/api/members` | Register: name, email |
| DELETE | `/api/members/:id` | Delete member |
| GET | `/api/loans` | List loans |
| POST | `/api/loans` | Checkout: bookId, memberId |
| POST | `/api/loans/:id/return` | Return loan |

Example:
```bash
curl -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d '{"title":"Dune","author":"Frank Herbert"}'
```

## Tests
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

## Structure
```text
src/                  # HTTP core, routes, JSON store, server
public/               # Dashboard UI
test/                 # Unit and integration tests
docs/SRS.md           # Software requirements
docs/ARCHITECTURE.md  # Architecture and UML
docs/diagrams/        # Use-case, sequence and activity models
docs/agile/           # Backlog, milestones, Scrum log
.github/workflows/    # CI workflow
```

## Deployment status
The app is container-ready and listens on the configured `PORT`, but a public deployment has **not yet been configured**. There is therefore no live URL to report. After choosing a host, configure persistent storage and deployment credentials in repository secrets, then add the verified HTTPS URL here.

## Team workflow
Create one `feature/<name>` branch per feature, commit under the actual contributor's GitHub identity, open a PR into `main`, review and merge only after CI passes. Never invent teammate commits or meeting records.

Read [SRS](docs/SRS.md), [Architecture](docs/ARCHITECTURE.md), [Backlog](docs/agile/BACKLOG.md), [Milestones](docs/agile/MILESTONES.md) and [Scrum notes](docs/agile/MEETINGS.md).
