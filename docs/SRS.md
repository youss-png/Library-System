# Software Requirements Specification (SRS)
## Library Desk — Version 1.0

### 1. Purpose and scope
Library Desk tracks a library's books, registered members, and book loans. It serves a browser-based interface and a JSON API. It is designed for a course project and small demonstration deployments, not a multi-tenant enterprise platform.

### 2. Stakeholders and user classes
- Librarian / administrator: registers books and members, checks books out and records returns.
- Member: represented in circulation records; member self-service authentication is outside current scope.
- Developer / maintainer: runs, tests, configures and extends the server.

### 3. Operating environment
- Node.js 20+.
- Modern browser with Fetch API and HTML dialog support.
- Optional Docker-compatible runtime.
- Writable local filesystem for JSON persistence. A deployment must mount persistent storage if data must survive container replacement.

### 4. Functional requirements
| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Server listens on configurable PORT (default 3000). | Must |
| FR-02 | UI shows total books, available books, members and active loans. | Must |
| FR-03 | System creates, reads, updates and deletes books. | Must |
| FR-04 | System searches books by title, author or ISBN. | Must |
| FR-05 | Book has title, author, optional ISBN, availability and unique ID. | Must |
| FR-06 | System rejects missing title/author and duplicate non-empty ISBN. | Must |
| FR-07 | System registers members with name and email. | Must |
| FR-08 | System rejects duplicate member emails. | Must |
| FR-09 | System creates loans only for existing members and available books. | Must |
| FR-10 | Creating a loan marks the book unavailable. | Must |
| FR-11 | Returning a loan timestamps the return and marks its book available. | Must |
| FR-12 | System rejects duplicate returns and removal of borrowed books. | Must |
| FR-13 | REST endpoints return JSON and meaningful HTTP status codes. | Must |
| FR-14 | Service exposes a health endpoint. | Should |
| FR-15 | Data persists between restarts using a local JSON file. | Should |
| FR-16 | UI works on desktop and mobile viewports. | Should |

### 5. Non-functional requirements
- NFR-01 Performance: use Node.js built-in modules and avoid mandatory third-party runtime dependencies.
- NFR-02 Usability: common book and circulation workflows are available from the dashboard.
- NFR-03 Reliability: malformed JSON, invalid inputs, missing entities and conflicts are handled without crashing the process.
- NFR-04 Maintainability: separate routing, persistence, business routes, UI assets and tests.
- NFR-05 Portability: support Node.js 20+ and container execution.
- NFR-06 Testability: repeatable tests use isolated temporary data files.
- NFR-07 Security baseline: bound JSON request bodies, avoid exposing filesystem paths, and never use user values as file paths.
- NFR-08 Accessibility: semantic forms, labels, table headings, visible focus and aria-live status.

### 6. Data model
- Book: id (UUID), title, author, isbn, available, createdAt, optional updatedAt.
- Member: id (UUID), name, email, createdAt, optional updatedAt.
- Loan: id (UUID), bookId, memberId, borrowedAt, returnedAt (nullable).

Each loan references one book and one member. A book may have historical loans but no more than one active loan. Member loan limits are not configurable.

### 7. Interface requirements
The UI uses same-origin HTTP requests. The API accepts JSON write requests and returns JSON except 204 no-content responses.

### 8. Constraints and assumptions
- Single-process JSON persistence suits a learning project and small datasets. Concurrent multi-instance writes are not safe.
- Authentication, authorization, fines, reservations, barcode scanning, import/export and notifications are out of scope.
- Email validation is basic; production email verification is not implemented.
- No template engine is bundled; the UI is static HTML/CSS/JS.

### 9. Acceptance criteria
1. `npm start` serves the dashboard at localhost:3000.
2. User can create a book and see it in the collection.
3. User can create a member, check out an available book, and return it.
4. A second checkout of that book returns HTTP 409.
5. Missing resources return HTTP 404; invalid request data returns HTTP 400.
6. `npm test` completes successfully and CI runs on pull requests.
