# PERSONAL LMS contributor guide

Preserve learner-owned work and external content rights. Run the relevant tests after changes. Credentials belong on the server. Public registration creates students only. Every private query or mutation must check the signed-in account and the scope of the requested resource. Keep student programs in an explicitly approved isolated execution service. Never run them on the application host.

| Role | Ownership and review point |
|---|---|
| Engineering manager | Integrate the working tree, resolve schema/API contracts, retain verification results in PROGRESS.md. |
| Product manager | Own docs/PRD.md, journeys and TASKS.md acceptance criteria. |
| Designer | Own themes, responsive shell, focus behavior, visual states and review at small and large widths. |
| Frontend engineer | Implement public and learner routes and data-backed analytics. |
| Database engineer | Maintain forward migrations, constraints and transaction behavior. |
| Curriculum editor | Curate canonical metadata and original exercises, verify source attribution and stable roadmap membership. |
| AI teaching engineer | Maintain tutor modes, consent, recommendation rules and usage reconciliation. |
| Execution and security engineer | Review judge eligibility, output isolation, auth and privacy boundaries. |
| QA engineer | Exercise built routes, writes, ownership, failure handling and regressions. |
| Reliability engineer | Maintain CI, deploy and restore instructions, health checks and release gates. |

One contributor may hold several roles. In this build parallel contributors worked on the database/curriculum, learner interface, classrooms, coaching, workspace and QA/operations. The coordinator owned product requirements, accounts, integration and release records. Keep branches scoped to these areas and review shared migrations before merging. Get explicit approval for expenses, production secrets, destructive actions and irreversible deployment.
