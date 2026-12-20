# Team Structure and Contribution Plan

## Team
The team has five students. The connected GitHub account belongs to the team leader (Member 5). The four other members will be added after the leader provides their GitHub usernames. Member 1–4 are role placeholders, not real GitHub identities.

| Member | Role | Feature 1 | Feature 2 | Suggested branches |
|---|---|---|---|---|
| Member 1 | Books / Catalogue | Book catalogue CRUD and validation | Search, filters and book details | `feature/member-1-book-catalogue`, `feature/member-1-book-search` |
| Member 2 | Members | Member registration and profile management | Duplicate email checks and validation | `feature/member-2-member-management`, `feature/member-2-member-validation` |
| Member 3 | Circulation | Checkout and return workflow | Loan history and active/overdue views | `feature/member-3-loan-workflow`, `feature/member-3-loan-history` |
| Member 4 | UI / API Integration | Dashboard usability and responsive states | API integration and client-side error handling | `feature/member-4-dashboard-reports`, `feature/member-4-api-documentation` |
| Member 5 — Team Leader | Integration / Quality / DevOps | Automated tests and code review coordination | CI/CD, deployment readiness and release integration | `feature/leader-testing-quality`, `feature/leader-deployment-readiness` |

Every member must implement at least two meaningful code features. Documentation-only commits, branch creation or issue updates do not count as code features. Each student must commit from their own GitHub account. Never share credentials or create commits that falsely attribute another person's work.

## Feature workflow
1. Pick one assigned feature and its GitHub Issue.
2. Work on that feature's dedicated branch.
3. Make focused commits using your own GitHub account.
4. Add/update tests and relevant docs.
5. Open a PR into `main`, link the issue using `Closes #N`, and request peer review.
6. Merge only after review and passing GitHub Actions.
7. Repeat for the second feature branch.

The ten named feature branches were created from the current `main`. They are starting points, not evidence that the features have been implemented.

## Phase 1 implementation and management checklist
### A. Working demo
- [x] Browser dashboard and REST API implemented.
- [x] Book, member, checkout and return flows available.
- [x] Local run instructions and Hello World sample in README.
- [ ] Team demonstrates the app and records demo notes.

### B. GitHub Project management
- [x] Backlog documented in `docs/agile/BACKLOG.md`.
- [x] Milestones documented in `docs/agile/MILESTONES.md`.
- [x] Ten feature branches created for the five-member allocation.
- [ ] Create GitHub Projects board **Library Desk — Team Sprint Board**.
- [ ] Add team issues to the board with Todo / In Progress / In Review / Done.
- [ ] Add priority, assignee, start date, due date and estimate fields.
- [ ] Add four teammates using their real GitHub usernames and assign tasks.
- [ ] Update issue and board status during team meetings.

### C. Collaboration and CI
- [x] Feature PR workflow established.
- [x] GitHub Actions runs tests and syntax checks.
- [x] Core automated tests included.
- [ ] Each new feature PR references its issue and receives peer review.
- [ ] Track bugs and improvements through Issues.
- [ ] Demonstrate branch history, PR reviews, linked issues and CI results.

### D. Individual contribution
- [ ] Member 1: two feature implementations, commits and PRs.
- [ ] Member 2: two feature implementations, commits and PRs.
- [ ] Member 3: two feature implementations, commits and PRs.
- [ ] Member 4: two feature implementations, commits and PRs.
- [ ] Member 5 (leader): two feature implementations, commits and PRs.
- [ ] Every contribution made by the actual student's GitHub account.

## Phase 1 evaluation checklist
- [ ] Demonstrate the working application.
- [ ] Explain implemented functionality.
- [ ] Show the GitHub Projects board, assignments, dates, estimates and status.
- [ ] Show Issues used for bugs and improvements.
- [ ] Demonstrate PR creation, review and merge.
- [ ] Explain GitHub Actions automation.
- [ ] Show each member's own commits, issues and PRs.

## Course schedule notice
The supplied course notice says no labs during November 21–26 and Phase 1 discussions during November 28–December 3. Confirm the applicable academic year and actual timetable with the instructor before using these as current deadlines.

## Ownership note
The four teammates' GitHub usernames were not supplied. Replace Member 1–4 placeholders with actual names/usernames and assign issues in GitHub. Do not guess usernames or claim assignments until GitHub confirms them.
