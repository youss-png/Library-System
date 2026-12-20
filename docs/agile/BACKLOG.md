# Product Backlog

P0 = essential; P1 = important; P2 = future enhancement. Update status during real team ceremonies.

| ID | User story | Priority | Status | Acceptance evidence |
|---|---|---:|---|---|
| LIB-01 | As a librarian, I can list and search books. | P0 | Implemented | API and dashboard |
| LIB-02 | As a librarian, I can add and edit books. | P0 | Implemented | POST/PATCH routes |
| LIB-03 | As a librarian, I can remove an available book. | P0 | Implemented | DELETE route |
| LIB-04 | As a librarian, I can register members. | P0 | Implemented | POST members |
| LIB-05 | As a librarian, I can check out and return books. | P0 | Implemented | Loan lifecycle |
| LIB-06 | As a maintainer, I can run repeatable automated tests. | P0 | Implemented | node:test suite |
| LIB-07 | As a reviewer, I can see CI checks on PRs. | P0 | Implemented | GitHub Actions |
| LIB-08 | As a team, we can explain system behavior with diagrams and SRS. | P0 | Implemented | docs directory |
| LIB-09 | As an administrator, I can authenticate and authorize librarians. | P1 | Planned | Login, roles, protected routes |
| LIB-10 | As a librarian, I can browse borrowing history by date. | P1 | Planned | History page and filters |
| LIB-11 | As an administrator, I can export/import catalogue data. | P2 | Planned | CSV export/import |
| LIB-12 | As a maintainer, I can use a production database adapter. | P1 | Planned | SQLite/Postgres adapter |
| LIB-13 | As deployment owner, I can deploy to a selected host. | P0 | Blocked | Hosting account and secrets required |

## Definition of Ready
Story has user value, acceptance criteria, dependencies, priority and a testable outcome.

## Definition of Done
Implementation complete, tests pass, docs updated, feature branch commits exist, PR reviewed, CI passes and PR merged.
