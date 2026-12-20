# Solo Development Plan

## Project ownership
This is an individual course project. The repository owner is the only developer and is responsible for planning, implementation, testing, documentation, integration and release. Do not describe placeholder teammates or claim contributions from other accounts.

## Workstreams and feature branches

| Workstream | Scope | Branch |
|---|---|---|
| Backend API | Book/member CRUD, validation, REST contracts and error handling | `feature/solo-backend-api` |
| Circulation | Checkout, return, loan history and availability rules | `feature/solo-circulation` |
| Frontend | Dashboard, responsive layout, forms, search and API feedback | `feature/solo-frontend` |
| Quality | Automated tests, edge cases and CI reliability | `feature/solo-testing` |
| Release & documentation | SRS, diagrams, README, Docker and deployment readiness | `feature/solo-release-docs` |

The workstreams are separate so changes can be reviewed and merged in a controlled order. All PRs target `main`. Branches are implementation workspaces, not evidence of completion.

## Suggested implementation order
1. Inspect the current main branch and reproduce the app locally.
2. Complete backend API behavior and validation.
3. Complete circulation and loan history.
4. Improve frontend workflows and responsive behavior.
5. Add/expand automated tests and verify CI.
6. Finalize documentation, Docker and deployment readiness.
7. Open a PR for each workstream, verify CI, then merge into `main`.

## Definition of Ready
- User value and scope are clear.
- Acceptance criteria can be tested.
- Dependencies and affected API/UI areas are identified.
- A dedicated feature branch exists from the latest `main`.

## Definition of Done
- Implementation is complete and manually verified.
- Automated tests cover normal and failure cases.
- README/API docs are updated where needed.
- PR targets `main` and links its Issue.
- GitHub Actions passes.
- PR is merged and the issue is closed only after verification.

## Individual contribution evidence
Use the repository owner's actual GitHub account for all personal commits and PRs. Do not manufacture other contributors, reviews, meeting attendance or commit identities. Keep a short development log with dates, decisions, tests and links to actual PRs.

## Phase 1 checklist
- [x] Working Node.js application with browser dashboard and REST API.
- [x] Books, members, checkout and return workflows.
- [x] Automated tests and GitHub Actions workflow.
- [x] SRS, architecture/UML and agile planning documents.
- [ ] Verify all features locally and capture demo evidence.
- [ ] Review/merge the remaining solo planning PR.
- [ ] Create the GitHub Projects board manually (repository owner action).
- [ ] Add the solo Issues and configure Status, Priority, Due date and Estimate fields.
- [ ] Complete and merge remaining implementation PRs.
- [ ] Deploy publicly only after selecting a host and configuring credentials/persistent storage.

## GitHub Projects board setup
Create a board named **Library Desk — Solo Project Board** from the repository's Projects tab. Add Issues #10–#14. Recommended fields:
- Status: Todo, In Progress, In Review, Done.
- Priority: P0, P1, P2.
- Estimate: 1, 2, 3, 5, 8 points.
- Due date: set dates that match the actual course timetable.

The board is intentionally not created by this plan; create it from the GitHub UI and link it to this repository.
