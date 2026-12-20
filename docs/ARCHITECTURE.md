# Architecture and Technical Design

## Overview
Library Desk is a layered monolith. The Node.js HTTP server routes requests to library use cases, which read and write a JSON store. Static dashboard assets are served by the same origin.

### Components
- HTTP application (`src/lib/http-app.js`): route registration, path parameters, query parsing, middleware chain and response helpers.
- JSON body middleware (`src/lib/body-parser.js`): bounded JSON parsing for write methods.
- Library application (`src/app.js`): books, members and loans rules.
- JSON store (`src/lib/store.js`): asynchronous local JSON persistence.
- Server entry point (`src/server.js`): port binding and browser assets.
- Browser client (`public/`): fetch-based UI.

## Design decisions
1. No mandatory third-party dependencies.
2. JSON persistence is suitable for a local demo; replace with a repository adapter and database for multi-user production workloads.
3. API and UI share one server to simplify local development and avoid CORS configuration.
4. Static HTML avoids forcing a template engine.
5. UUIDs prevent public resource IDs from depending on array positions.

## API error contract
- 400: invalid JSON or required fields.
- 404: unknown book, member, or loan.
- 409: duplicate ISBN/email, unavailable book, repeated return, or blocked deletion.
- 413: request body exceeds 1 MB.
- 500: unexpected handler failure with a generic client response.

## Extension points
- Persistence: replace `JsonStore` with a repository implementation backed by SQLite, PostgreSQL, or another store.
- Authentication: add authentication middleware before library routes.
- Views: introduce a rendering adapter around a selected engine.
- Content negotiation: expand `req.accepts` and response representations.
- Observability: add structured logs, metrics and readiness probes.

## UML class model (PlantUML)
```plantuml
@startuml
class HttpApp
class LibraryApplication
class JsonStore
class Book { id: UUID; title: String; author: String; isbn: String; available: Boolean }
class Member { id: UUID; name: String; email: String }
class Loan { id: UUID; borrowedAt: DateTime; returnedAt: DateTime? }
HttpApp --> LibraryApplication : dispatches
LibraryApplication --> JsonStore : reads/writes
Loan "*" --> "1" Book
Loan "*" --> "1" Member
@enduml
```

## Sequence model: check out a book
```plantuml
@startuml
actor Librarian
participant Dashboard
participant API
participant JsonStore
Librarian -> Dashboard: Submit checkout form
Dashboard -> API: POST /api/loans(bookId, memberId)
API -> JsonStore: Find book and member
JsonStore --> API: Book and member
API -> API: Validate book.available
API -> JsonStore: Save loan and mark book unavailable
JsonStore --> API: Persisted
API --> Dashboard: 201 Created + loan JSON
Dashboard --> Librarian: Refresh active loans
@enduml
```

## Component / deployment model
```plantuml
@startuml
node "Host / Container" {
  component "Node.js server" {
    component "HTTP Router"
    component "Library API"
    component "Static UI"
  }
  database "JSON file / mounted volume" as Data
}
actor User
User --> "HTTP Router" : HTTP
"HTTP Router" --> "Library API"
"HTTP Router" --> "Static UI"
"Library API" --> Data : read/write
@enduml
```

See `docs/diagrams/` for additional use-case and activity diagrams.
