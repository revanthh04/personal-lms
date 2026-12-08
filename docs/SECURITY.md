# Security review and release checks

| Control | Implementation or release requirement |
|---|---|
| Passwords and sessions | Registration accepts a minimum of 12 characters. Passwords use a per-account salt and scrypt. The server stores digests of random 256-bit session tokens. Cookies are HttpOnly, SameSite=Lax and Secure when AUTH_ORIGIN uses HTTPS. Expiration is checked at lookup. |
| Origins and abuse | Mutations require the configured origin. The database stores fixed-window limits for account operations and model/judge use. Put TLS, ingress body limits and network-level abuse controls in front of a public deployment. |
| Privileges | Self-registration grants student access. Scoped server queries enforce ownership. Provision privileged roles with a trusted operator command. |
| Curriculum and imports | Original statements and reviewed metadata only. History imports accept bounded JSON, validate dates and slugs, and never confer verified status. |
| Code | Private case inputs stay server-side. Judge access requires an explicitly configured private endpoint. An operator must verify host isolation, network denial, limits and supported language IDs before enabling execution. |
| AI | Keys stay on the server. Users opt into sending limited context. Model text is rendered as text and cannot invoke tools or change grades. Confirm pricing, retention and request caps before enabling a model. |
| Privacy | Personal records are owner-scoped. Account deletion requires the password and typed confirmation. Restore and retention procedures must address the presence of personal records in backups. |
| Release | Recheck dependency support and advisories, apply a supported Next release, verify production PostgreSQL and HTTPS headers, provision restricted database credentials, run browser/accessibility checks and perform a restore drill. |

Operational evidence and remaining gates are in PROGRESS.md and docs/QA.md. No independent penetration test, provider isolation certification or restore drill is represented by this checklist. Reference guidance: OWASP Password Storage and Session Management Cheat Sheets.
