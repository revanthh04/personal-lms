# Verification record · 8 December 2026

| Check | Result and evidence |
|---|---|
| Clean install | A fresh directory containing only package.json and package-lock.json installed 499 packages with npm ci using the local package cache. |
| Static checks | Next production compilation, TypeScript checking and lint passed. Standalone npm run lint reported zero warnings and errors. |
| Automated suite | 25 Vitest tests across seven files passed. Coverage includes database setup and restart, rollback, retention of shared classroom records, enrollment and grade ownership, timed attempts, content imports, recommendations, password hashing, judging boundaries and provider failure paths. |
| First learner session | The production request handler registered a student, denied an administrator view, loaded the foundation roadmap and exercise, saved Java code and a practice note, and recorded a manual solve. A second learner could not read the first learner’s draft or note. |
| Restart and analytics | An independent process reopened the same temporary PGlite directory. A fresh login retrieved the draft and note. Rendered analytics reported one solved problem. |
| Imports and export | The learner imported an external completion date. Their downloaded JSON contained two progress rows, a distinct imported status and their own saved draft. |
| Study and classroom | The same handler saved and displayed a local hint, a planner task, a course and a cohort, enrolled another learner, exported the teacher report and rendered every specified teacher/admin section. A trusted fixture provisioned roles between checks. |
| Operator provisioning | The supplied role command promoted a test account against its own disposable database. |
| Release infrastructure | Compose configuration was validated. Docker runtime, external PostgreSQL, Chromium interactions, axe accessibility, external judge, Monaco rendering, live model responses, restore drill and hosted deployment require staging verification. |

The journey uses real Node HTTP parsing and the production Next.js handler with in-memory transport. This environment rejected loopback listening with EPERM and Chromium launch aborted. UI rendering in a desktop or mobile browser, proxy behavior and TLS remain unverified. Test fixtures never contact paid providers or submit code to an external site.

## Reproduce

Run npm ci, npm test, npm run build, then npm run verify:journey from the source root. The journey uses fresh ephemeral data and runs the initial and restart phases in separate Node processes. See docs/OPERATIONS.md for the separate Playwright/axe and PostgreSQL workflow.
