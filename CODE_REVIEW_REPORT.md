# Code Review Report

**Review date:** 2026-11-29  
**Scope:** Repository structure, API, admin web/BFF, Flutter client, configuration, authentication/authorization, file storage, Prisma schema/migrations, tests, and available static checks.

## Architecture

- `backend/`: NestJS 12 TypeScript API, Prisma 7, PostgreSQL 17, OpenAPI, Vitest.
- `admin-web/`: Next.js 16 App Router with server routes acting as a BFF, React 19, TypeScript, Vitest.
- `mobile/`: Flutter/Dart client using Riverpod, GoRouter, Dio, Drift, secure token storage, and Firebase messaging.
- Root npm workspaces include backend and admin web. Flutter is independently managed.
- Five ordered PostgreSQL migrations establish foundation, authentication/academics, academic operations, gap-filling, and notification/messaging tables.

## Skills applied

- `bug-hunter`: traced validation failures to missing installed packages and differentiated environment failures from source failures.
- `architect-review`: reviewed service boundaries, API-first structure, BFF integration, configuration, persistence, and session/token flows.
- `api-security-best-practices`: reviewed auth, access control, validation, throttling, CORS, file handling, and response handling.
- `backend-security-coder`: reviewed secret validation, token handling, storage paths, upload validation, logging redaction, and error responses.
- `api-patterns`: reviewed REST/OpenAPI consistency and client contract use.

## Findings

### P1 — Repository validation is blocked by incomplete dependencies

The existing `node_modules` tree lacks declared dependencies including `@eslint/js`, `unplugin-swc`, `prettier`, and backend runtime packages. Consequently lint, backend tests, and backend typecheck fail before they can evaluate source. Admin typecheck began successfully, but the workspace aggregate typecheck stopped at backend. This is an environment/dependency installation problem; no source change was made to mask it.

### P2 — Admin web test workers crash in this Windows environment

The admin Vitest run reported 7 tests passing in 2 files, while 3 test workers exited with Windows process code `3221226505`; the suite returned failure. This appears to be a worker/runtime issue, and cannot be classified as a product test failure without a stable rerun.

### P2 — Mobile verification did not complete

The root `verify:mobile` script invokes `bash`, unavailable in this Windows environment (WSL reports no installed distributions). Direct Flutter commands attempted dependency resolution, then Dart 3.14 exited with a `DartWorker` thread startup error. Analyze/test results are not claimed.

### P1 — High severity ReDoS advisories in Prisma configuration dependency

`npm audit --omit=dev --audit-level=high` reported three high advisories for `effect <=3.22.0` (ReDoS in `Schema.TemplateLiteral` compiled regex), reached through `@prisma/config` and `prisma`. npm only offered `npm audit fix --force`, which proposes downgrading Prisma to 6.12.0; that is a breaking major-version change and was not applied. Confirm the locked versions after dependencies are restored, then update Prisma and `@prisma/config` within a compatible 7.x release that resolves the vulnerable range and rerun migration/client checks. The audit output indicates a transitive tooling/config path; runtime exploitability in the deployed API was not established.

## Security review

No confirmed critical or high-risk source vulnerability was established in the reviewed paths. Positive controls observed include production secret length/placeholder checks, Argon2id password hashing, short-lived signed access tokens, opaque hashed refresh tokens with rotation/reuse detection, server-side current-role loading, explicit permission guards, throttling, strict DTO validation, constrained file content checks, signed object URLs, secure HttpOnly/SameSite session cookies, same-origin checks on state-changing BFF routes, Helmet, explicit CORS origins, and credential redaction in request logs.

Tracked secret hygiene check passed: 361 tracked files and the three environment templates were clean. This check is pattern-based and does not constitute a guarantee that every credential format is detected.

## API, database, frontend, and performance notes

- API is versioned under `/api/v1`; OpenAPI is exported and generated types are checked into the admin client. The contract check could not be run because the static verification chain is blocked by missing packages.
- Prisma uses parameterized ORM operations; migration SQL defines foreign keys and relevant lookup/uniqueness indexes, including notification recipient/time and delivery retry indexes.
- Admin server proxy constrains path segments, strips hop-by-hop and cookie headers, uses no-store upstream fetches, and refreshes server-held credentials.
- API request guards reload roles and permissions from the database on requests, favoring prompt revocation at the cost of an extra query per protected request. Measure this under expected traffic before adding caching, since caching changes revocation behavior.
- List query pagination and query-plan performance were not exhaustively measured; no database was available for safe query-plan validation.
- No production build or migration command was run because dependency verification was blocked and database migration safety could not be established in this environment.

## Fixes

No production-code fixes were made: inspection did not confirm a source defect that could be safely changed with the available validation environment. The report itself is the only file created by this review. Existing user changes were preserved.

## Validation results

| Check | Result |
|---|---|
| Secret hygiene (`npm run secrets:check`) | Passed |
| Lint | Blocked: `@eslint/js` missing from installed dependencies |
| Backend typecheck | Failed before meaningful source validation: declared packages and generated Prisma client missing |
| Admin typecheck | Started; aggregate run terminated when backend typecheck failed |
| Backend tests | Blocked: `unplugin-swc` missing |
| Admin tests | Failed due 3 worker crashes; 7 tests passed in 2 files |
| Format check | Blocked: Prettier executable unavailable |
| Mobile analyze/test | Incomplete: Flutter package resolution still running; root script is incompatible with this Windows shell |
| Admin production build | Bundle compile passed; TypeScript phase failed with Windows `VirtualAlloc` allocation error |
| Dependency audit | Failed: 3 high advisories for transitive `effect` via Prisma config; no remediation applied |
| Database migrations/integration | Not run; requires a verified disposable test database |

## Recommended next steps

1. Restore dependencies from the existing lockfile using the project’s normal supported environment, then rerun `npm run verify:static`, backend tests/e2e, and web tests/build.
2. Run Flutter `pub get`, `analyze`, and `test` directly on this Windows host or use the documented Unix/CI environment.
3. Rerun the admin suite with a supported Node/Vitest runtime and investigate worker stability if the crash reproduces.
4. Run dependency audit and review findings against the lockfile.
5. Run migration and query-plan checks against an isolated disposable PostgreSQL test database.
