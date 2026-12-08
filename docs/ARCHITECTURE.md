# Architecture

The Next.js App Router application serves public HTML, authenticated layouts, form handlers and server actions. PostgreSQL is the system of record. For a single local process, PGlite runs PostgreSQL inside the Node process and writes a private data directory. Production selects an independent PostgreSQL server through DATABASE_URL. The adapter runs versioned SQL migrations transactionally and seeds original curriculum once.

| Boundary | State and behavior |
|---|---|
| Accounts | Salted scrypt password hashes; opaque random session tokens with digests in the database. Authorization resolves the current role for each request. |
| Curriculum | Roadmap sections map canonical problems into multiple paths. External exercises expose approved metadata. First-party exercises own their statements and private cases. |
| Practice | Drafts are scoped by learner, exercise and language. Manual progress, imported completion and verified evaluation are distinct. Notes and bookmarks are learner-owned. |
| Study | Local recommendations use prerequisites, available time, previous progress and confidence. The rules-based coach operates offline. A separately enabled compatible chat endpoint can generate responses. |
| Classroom | Teacher actions scope resources through course ownership; student submissions require enrollment. Administrators manage approved sources and audit events. |
| Integrations | The web process makes bounded HTTP requests to explicitly configured providers. It never compiles or runs student programs. No LeetCode credentials are requested. |

The offline dependency set includes Next 14, React 18, TypeScript, Zod, Recharts, Vitest and Tailwind. The application uses parameterized SQL and local database sessions. Auth.js integration and adoption of Prisma Client for application queries remain open stack requirements. Installable release builds use the lockfile. Dependency support and advisories must be reviewed before public release.

The application currently uses synchronous bounded provider requests and database records. No Redis or BullMQ worker is deployed. Add a durable queue, reconciliation of abandoned submissions and idempotent retry semantics before offering high-volume judging. No notification scheduler is provisioned.
