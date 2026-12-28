# Campus Care backend

Phase 2 provides a standalone Express process, PostgreSQL schema and health probes. The React demo still uses its own browser storage and port 4789. No demo data is copied or synchronized. This service has no login, ticket routes, file uploads or notification delivery.

## Local setup

Use Node.js 22.9+ and npm. From PowerShell in the campus-care folder, run

```powershell
Set-Location backend
npm.cmd ci
npm.cmd test
```

Tests use a new in-memory PGlite instance and temporary loopback ports. They ignore DATABASE_URL, require no PostgreSQL server and discard all records on exit. On macOS or Linux use npm in place of npm.cmd.

For a persistent development instance, use a **new, dedicated** PostgreSQL database. Have its owner create it with a non-superuser development role that can create schemas. For example, on a local development cluster with PostgreSQL client tools and an account authorized to create roles and databases, run these commands once. The password is entered at the prompt.

```powershell
createuser --pwprompt --no-superuser --no-createdb --no-createrole campus_care_dev
createdb --owner=campus_care_dev campus_care_dev
Copy-Item .env.example .env
```

Skip creation if an empty development database has already been provisioned. Edit the local .env to set DATABASE_URL for that database, including the percent-encoded password if needed. Keep the file private. Existing shell environment values take precedence over .env, so check the destination before migrating. PORT defaults to 4100.

```powershell
npm.cmd run migrate
npm.cmd start
```

The server binds only to 127.0.0.1. Stop it with Ctrl+C. In another terminal check

```powershell
Invoke-RestMethod http://127.0.0.1:4100/health
Invoke-RestMethod http://127.0.0.1:4100/health/db
```

The first route reports process health. The second runs SELECT 1 and returns HTTP 200 on success or 503 when unavailable. It checks connectivity only. Startup does not run migrations. No credentials or SQL errors appear in responses.

## Database conventions

All tables and the ticket_summary view live in the campus_care schema. Qualify names in queries, for example SELECT * FROM campus_care.ticket_summary. The runner takes a transaction advisory lock, checks the ordered file history and SHA-256 digests, and applies pending SQL files in one transaction. Re-running unchanged files is a no-op. Append numbered files such as 003_example.sql without transaction commands. Never edit already applied files. A failed batch rolls back. Correct deployed changes with a new migration.

- users holds one of the three portal roles. Department staff must have a department. Only four department names are seeded.
- complaints holds the student report. The ticket number is CC- followed by the complaint ID. The view reads the latest status_history event and the current assignment. A new complaint defaults to Submitted in the view. Each follow-up can repeat a status.
- assignments allows one current department per ticket. End the previous assignment before inserting a new one. Future handlers should write the assignment, event and notifications together in a transaction.
- attachments holds one optional photo reference per complaint, limited to JPEG, PNG or WebP metadata up to 5 MiB. No bytes are stored here.
- notifications links a recipient to an event and records read time. feedback allows one optional rating from 1 to 5 and a comment from the original reporter.

Role authorization, transition rules, upload validation and feedback eligibility after closure belong to later authenticated handlers. Database constraints alone do not enforce them. No application data is served during this phase.
