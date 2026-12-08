# Task board

“Verified locally” records the tested scope listed below. Production and browser acceptance are tracked separately.

| Work item | Owner | Dependency | Acceptance and evidence | Status |
|---|---|---|---|---|
| Foundation and role management | Backend / manager | Schema | Register, log in, expire/revoke sessions, deny privileged reads, provision teacher. Built-handler journey and role CLI check. | Verified locally for registration, login, revocation, role access and provisioning |
| Schema and curriculum | Database / curriculum | Source selection | Repeatable migrations, original exercises, shared canonical progress, restart persistence. Database tests and seed. | Verified locally on PGlite |
| Public and learner routes | Designer / frontend | Auth and curriculum | Render requested paths, save draft/note, read updated analytics as the same account. Handler journey. | Verified locally; browser layout and accessibility gate pending |
| Study and integrations | AI teaching | Progress and explicit consent | Guide and save a hint, save a planner task, recommend practice, handle remote failure. Provider and model tests and handler journey. | Local workflows verified; live provider pending |
| Practice execution | Execution / security | Licensed problem and isolated judge | Enforce eligibility, quotas, resource parameters, hide private output and preserve grades on failure. Workspace tests. | Adapter tested with simulated responses; infrastructure and compilers pending |
| Teacher / admin | Product / backend | Roles, course schema | Enroll, assign, grade, enforce attempts, manage metadata, export reports. Classroom integration tests and handler journey. | Core flows verified; print/PDF and full browser UX pending |
| Privacy | Backend / security | Ownership constraints | Scoped export and confirmed deletion, retain courses during instructor deletion. Handler and database tests. | Verified for tested export and database semantics; full account-lifecycle staging check pending |
| Integrate editor and requested stack | Frontend / backend | Approved dependency source | Stage and run Monaco; verify supported Next/Auth.js/Prisma Client and shadcn/ui adoption. | Pending; local editor, opaque database sessions, SQL and custom components supplied |
| More content and classroom authoring | Curriculum / product | Licensed material and authoring review | Add authorized company/interview sheets, richer lessons, course-specific completion policies and additional accessibility review. | Starter selections and custom path tools delivered; expansion open |
| Reliability | DevOps / QA | Linux Docker and PostgreSQL; service consent | CI browser tests pass, restore backup into independent DB, test release rollback and monitoring. | Runbook, workflow and compose supplied; deployment and restore drill pending |
| External notifications / services | DevOps | Provider, secrets, consent and scheduling | Deliver opted-in notifications with a monitored retryable job. | In-app reminders available; external service not configured |
