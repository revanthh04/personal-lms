# Database and curriculum

PERSONAL LMS uses PostgreSQL SQL throughout. The server connects to a PostgreSQL pool when `DATABASE_URL` is set. In development the same migrations can run against a single PGlite process on disk. Set `PGLITE_DIR` to change the development directory (default `.data/personal-lms`). Give every test its own directory. Stop the app before running another PGlite process, including an operator CLI, against the same directory. Multi-instance deployments use PostgreSQL.

## Schema ownership

`lib/db.ts` owns initialization, parameterized queries and transaction boundaries. On first use, the process lists and sorts SQL files in `db/migrations`. It applies unapplied files, loads the initial curriculum, and records successful steps in `schema_migrations` in the same transaction. Concurrent PostgreSQL workers serialize startup using a transaction-scoped advisory lock. Add a new numbered migration for future changes. Preserve existing migration files after release. The seed uses stable textual identifiers and conflict-safe inserts.

`prisma/schema.prisma` describes application tables, scalar fields, primary keys, unique constraints, relations and referential actions. The application currently executes SQL through pg/PGlite. The offline build does not include a Prisma Client or CLI. SQL owns CHECK constraints, partial/expression indexes, triggers, the migration journal, and the aggregate view. A Prisma migration generated from the mapping alone would omit database behavior. Verify Prisma CLI compatibility and introspection against an isolated PostgreSQL copy before adopting it for additional tooling.

| Area | Relationships and invariants |
| --- | --- |
| Identity | Each normalized email is unique. The user creation trigger creates a Java profile in the same transaction. Every session references an account and stores a token digest plus expiry. |
| Paths | A section belongs to one roadmap. A roadmap membership references a matching roadmap/section pair and one canonical problem. A user has one progress row per canonical problem across all paths. Source URLs are unique after trailing-slash normalization. |
| Topics | Lessons belong to topics. Topic prerequisites connect two distinct topics. Problem tags use a composite key. |
| Practice | Code drafts have one row per learner, problem and language. Notes and bookmarks belong to their learner. Private evaluation cases belong to original exercises in the seed. A hidden case result cannot store output. |
| Teaching | Course ownership ties a teacher to cohorts, folders, lessons, assignments and assessments. Enrollment is unique per learner and cohort. A course owner must transfer their courses before account deletion. Deleting a learner removes their personal submissions and leaves peers' work in place. |
| Planning | Study tasks, interviews, tutor conversations, revision schedules and notification preferences are scoped to the learner. Revision reviews reference an existing learner/problem schedule. Each learner can have one active interview and one open study interval. |
| Reporting | The learning_analytics view aggregates actual progress and distinguishes verified solves. AI usage rows track request status, token counts when available and cost estimates when prices are configured. Audit events retain action, entity and timestamp. |

## Initial curriculum

The selected foundation sequence covers loops and conditions, arrays, strings, frequency counting, prefix sums, two pointers and sliding windows. Each topic has an original lesson and exercise with public and private cases. The original material is explicitly distinguished from external problem metadata. Seeded paths include a Striver-aligned companion, selected LeetCode 75 and Top Interview 150 references, and an interview foundation path. No user accounts, submissions or performance records are seeded. The app derives roadmap totals from the membership rows.

Administrators can import metadata through the curriculum UI. Keep canonical IDs stable when the same exercise appears in a second path. A new path membership should reuse the problem record and its existing progress.

## Verification

Run `npm test -- db/tests` to exercise a temporary disk database. Tests apply the actual migrations and initial seed, restart with the same directory, verify shared canonical progress and private drafts, reject constraint violations atomically and check the scope of account deletion. Production PostgreSQL, Docker, backup and restore instructions are in `docs/OPERATIONS.md`.
