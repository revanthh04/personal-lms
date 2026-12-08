# PERSONAL LMS

A full-stack DSA learning workspace with independent study, classroom assignments and administrator tools. Start with Java foundations, save drafts and notes, and track one canonical problem across multiple roadmaps.

## Run locally

Use Node 22 LTS and npm. From the project directory:

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000/register and create a student account. Dashboard → Roadmaps → the Striver-aligned path → Checkpoint Counter is the first practice journey. Choose Java, save a draft and note, update Progress and open Analytics. Sign out and back in to recover your work. Local data lives in .data/personal-lms. Only one application or administrative process may open that directory at once. For a different port, change AUTH_ORIGIN to match.

To try a classroom, register a separate teacher account. Stop the local development server before using the role command with the embedded database, then restart it. For shared PostgreSQL, export the same DATABASE_URL in the operator shell and web process.

```sh
npm run role -- teacher@example.com teacher
npm run role -- owner@example.com admin
```

Use addresses you registered. The curriculum seed creates no accounts, passwords or performance records. Initial pathways contain curated selections with links to the source sheets. They can be extended through administrator-reviewed imports.

## Verify and deploy

```sh
npm test
npm run lint
npm run build
npm run verify:journey
```

For a local production-mode preview, set ALLOW_LOCAL_DB=1 before running npm start. Docker and external PostgreSQL instructions, backups, health monitoring and rollback are in [Operations](docs/OPERATIONS.md). Live judging and model tutoring require explicit server configuration. See [Workspace](docs/WORKSPACE.md), [.env.example](.env.example) and [Security](docs/SECURITY.md). No external judge, email scheduler or public deployment is provisioned with this source.

See [Progress](PROGRESS.md) and [QA](docs/QA.md) for verified results, [Tasks](TASKS.md) for release gates, and [Architecture](docs/ARCHITECTURE.md), [Database](docs/DATABASE.md), [Product](docs/PRD.md) and [Responsibilities](AGENTS.md) for implementation details.
