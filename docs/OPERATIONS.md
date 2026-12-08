# Operating PERSONAL LMS

## Local development and isolated tests

Use the root README to install dependencies, start Next.js and create the first student account. Use one Next process with a private PGlite data directory for local development. Set `DATABASE_URL` to use an external PostgreSQL database instead. Production requires PostgreSQL unless the operator explicitly enables the local preview override. The health endpoint at `GET /api/health` checks database readiness without returning names, queries, or credentials.

Run these checks on a disposable development host:

```sh
npm ci
npm test
npm run build
npm run verify:journey
```

The journey uses a new private data directory each run. It invokes the built Next server's request handler through a Node HTTP connection in memory. Run Playwright separately against a **disposable localhost instance**. The browser check creates learner accounts and saved work. A dedicated PostgreSQL database is exercised by the CI workflow; a single-process local preview can use PGlite.

```sh
npm install --prefix tests/e2e
tests/e2e/node_modules/.bin/playwright install chromium
ALLOW_LOCAL_DB=1 PGLITE_DIR="$(mktemp -d)" AUTH_ORIGIN=http://localhost:3017 npm run start -- -p 3017
# In another terminal
QA_BASE_URL=http://localhost:3017 npm run verify:browser
```

## Staging and production

The included Compose configuration targets a Linux host with Docker Engine and the Compose plugin. It keeps PostgreSQL private, runs Next as a non-root user and binds the web port to the host loopback address. Terminate HTTPS at a reverse proxy configured for the chosen hostname. Forward the original Host header, set the correct forwarded HTTPS scheme, and restrict inbound traffic to the proxy. Apply an ingress body limit suitable for small LMS form submissions. Use a separate database, hostname, key set and secret store for staging.

1. Review the project's dependency lock, patch status, staging browser/permission checks and integration availability before enabling public traffic. Pin tested container image digests for a release.
2. Supply a unique high-entropy URL-safe `POSTGRES_PASSWORD` and the exact public HTTPS `AUTH_ORIGIN` in a protected environment file or equivalent deployment secret store. Do not commit secrets. A 32-byte random hex password is URL safe.
3. Build the release and start the isolated stack using `docker compose build` and `docker compose up -d`. The first readiness request applies pending SQL migrations and curriculum seed within a transaction. Startup needs DDL privileges for this migration step.
4. Check `docker compose ps` and `curl --fail http://127.0.0.1:3000/api/health` on the host. Register a staging student, complete the browser journey, then separately verify authorized teacher and administrator functions.
5. The first account is a student. Provision privileged roles from a trusted administrative shell via the README provisioning command. Keep role-management access separate from the public web service.
6. Leave optional paid model adapters, external judging and outbound notifications disabled until their services, authorization, limits and privacy requirements are configured and verified. The sample Compose deployment forwards the core database and origin variables. To enable an integration, explicitly map its documented server variables from the host secret store in a private Compose override.
7. Switch the proxy to the tested deployment after approval. Keep the prior image and a pre-upgrade backup available. Record the image digest, commit, migration names, health results and release time.

## Backups and recovery

Use the database service's bundled PostgreSQL client utilities. Example for a local Compose stack using the default database and login:

```sh
umask 077
backup_dir="$HOME/lms-private-backups"
mkdir -p "$backup_dir"
dump_file="$backup_dir/lms-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker compose exec -T db pg_dump -U lms -d lms -Fc > "$dump_file" &&
  docker compose exec -T db pg_restore --list < "$dump_file" > /dev/null
```

Check both exit statuses. Quarantine failed dumps. Encrypt verified dumps before storing them away from the host, restrict access, and agree a retention policy with the operator. Backups contain personal information. For independent hosted PostgreSQL, enable provider snapshots and point-in-time recovery appropriate to the agreed recovery window.

For a restore drill use an **empty, separately provisioned** PostgreSQL database on an isolated staging target. Connect to that target explicitly using PostgreSQL service files or an operator-managed password file. Never point the drill at the live database. For example:

```sh
pg_restore --exit-on-error --single-transaction --no-owner --no-privileges \
  --dbname='service=lms_restore_drill' "$dump_file"
psql 'service=lms_restore_drill' -c 'SELECT count(*) FROM schema_migrations'
```

Start the corresponding image against the restored database; verify account-scoped drafts, notes, enrollment counts, reports and analytics. Record backup age and actual restore duration. A table-of-contents check alone cannot establish recoverability. For PGlite development snapshots, shut down the sole process cleanly before copying its entire data directory.

## Rollback, logs and failure triage

Keep schema changes backward-compatible where practical. If the previous image supports the current schema, reselect the prior image and verify readiness and sign-in. If the schema is incompatible, restore the pre-release backup into a *new* database, test the previous image against it and plan the traffic switch with the owner. Reconcile work recorded since the backup before switching. Retain the source database during investigation.

Inspect `docker compose logs --tail 100 web db` with restricted operator access. Alerts should watch readiness failures, repeated request errors, database storage, backup age and restore-drill results. Collect timing, route templates and coarse status codes. Redact query strings, cookies, passwords, authorization headers, user prompts, learner code and source text. The stored audit log supports application-level investigation. No alerting account, backup schedule, email provider or production deployment is enabled by these files.

If readiness returns 503, check database health, credentials, disk space, access to the release's `db/migrations` and `db/seed.sql`, and database permissions. Leave the volume in place and correct the underlying issue. If the AI or execution provider is unavailable, the app can continue to serve the learning workflow. Check integration configuration and credentials on the server, without logging secrets or student submissions.
