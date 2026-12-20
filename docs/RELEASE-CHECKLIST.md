# Release and Deployment Checklist

## Release scope

This release is a single-process Library Desk demonstration using Node.js and a local JSON file. It is suitable for coursework and a small, single-instance demo. It is not production-hardened for public multi-user use.

## 1. Verify the source

Run these commands from the repository root:

```bash
node --version
npm test
npm run check
npm run test:coverage
```

- Use Node.js 20 or newer.
- Confirm the test command exits with code 0.
- Confirm syntax checks exit with code 0.
- Review coverage output; this project does not currently enforce a coverage threshold.
- Confirm the GitHub Actions workflow passes on Node.js 20, 22 and 24 before merging a release PR.

## 2. Run locally

```bash
npm install
npm start
```

Open `http://localhost:3000` and verify:

- The dashboard loads.
- A book can be created, searched, updated and deleted when it is not on loan.
- A member can be registered and their details updated.
- An available book can be checked out and then returned.
- Active, returned and overdue loan views show the expected records.
- Restarting the server retains the JSON data in `data/library.json`.

Use a disposable test dataset for manual checks. Do not use real personal information.

## 3. Verify Docker

With Docker Engine and the Compose plugin installed:

```bash
docker compose config
docker compose up --build -d
docker compose ps
```

Check `http://localhost:3000/api/health` and open the dashboard at `http://localhost:3000`. Then stop and restart the container and confirm the named `library-data` volume retains the test data:

```bash
docker compose down
docker compose up -d
```

To stop the demo and remove its persisted test data, run `docker compose down -v`. Do not use that command if you need to keep the data.

## 4. Deployment limitations and prerequisites

A public deployment is **not configured** by this repository. Do not publish a live URL until a hosting provider has been selected and the deployed application has been tested.

Before any public deployment:

- Choose a host that supports a persistent writable volume.
- Mount persistent storage at `/app/data`; container-local storage is not durable.
- Set `PORT` to the port expected by the host.
- Put the service behind HTTPS and configure host-level access controls.
- Add authentication and authorization before exposing member records or write operations publicly.
- Plan backups and restore testing for the JSON data.
- Use a database/repository adapter for concurrent or multi-instance production use.
- Configure monitoring and verify `/api/health` after deployment.

The current app does not implement user authentication, authorization, email verification, automated backups, or production database support. Docker readiness alone does not mean the app is production-secure.

## 5. GitHub release process

1. Finish work on a feature branch.
2. Open a pull request targeting `main` and link the relevant Issue.
3. Review the changed files and PR diff.
4. Wait for all required GitHub Actions checks to pass.
5. Resolve conflicts and address review feedback.
6. Merge only after confirming the PR is mergeable and checks are green.
7. Verify the merge commit and the CI run on `main`.
8. Create a GitHub Release/tag only when the release has actually been tested.

## 6. Rollback

If a merged change causes a regression, use GitHub's **Revert** action on the relevant merged pull request (or create a reviewed revert commit). Run the full test suite and CI again before merging the revert. Restore data only from a verified backup; reverting code does not automatically roll back JSON data changes.

## Release sign-off

- [ ] Tests pass locally.
- [ ] Syntax checks pass.
- [ ] CI passes on all configured Node.js versions.
- [ ] Dashboard and core workflows manually verified.
- [ ] Docker Compose configuration validated.
- [ ] Persistent volume behavior verified.
- [ ] Deployment limitations clearly communicated.
- [ ] No public URL claimed without a real deployment test.
