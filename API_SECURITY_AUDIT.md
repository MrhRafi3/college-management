# API Security Audit

**Date:** 2026-11-29  
**Project:** `E:\flutter Project\college-management`  
**Review method:** API Security Best Practices skill; source review across NestJS controllers, services, DTOs, guards, app configuration, Prisma schema/migrations, Next.js BFF routes, and mobile auth/network code. Read-only subreviews covered authorization, auth/session handling, storage/uploads, and third-party integration.

## Overall status

API security is **partially effective, with one high-severity attendance integrity flaw fixed**. Authentication, DTO validation, permission checks, signed private downloads, and upload content validation have substantial controls. Remaining concerns are the lack of broad API throttling, password-change session persistence (fixed), upload memory exposure under concurrency, and a vulnerable transitive dependency requiring a compatible Prisma update. Runtime verification could not complete because dependencies are incomplete and disk space is exhausted.

## API architecture and inventory

The API is a NestJS REST service under `/api/v1`. No GraphQL, payment, or separate staff API was found. Staff functions are represented by teacher/admin roles. The admin web app uses Next.js server routes as a BFF; the Flutter client calls the API directly with Bearer tokens. External integration found: Firebase Cloud Messaging (fixed Google endpoints); no user-controlled outbound URL was found in that integration.

All route names below are relative to `/api/v1`:

| Controller/module | Routes |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/accept-teacher-invite`, `/auth/me/change-password`; `GET /auth/me`; `PATCH /auth/me/profile` |
| Verification | `POST /auth/register/student`; `GET /verification/status`; `POST /verification/resubmit`; `GET /admin/verifications`, `/admin/verifications/:id`; `POST /admin/verifications/:id/under-review`, `/approve`, `/reject` |
| Academics | `GET /academics/catalog`, `/admin/academics/overview`; `POST` and `PATCH /admin/academics/{programs,departments,sessions,terms,batches,sections,subjects,offerings}` (PATCH routes use `/:id`) |
| Students | `GET /students/me/academic`; `GET /admin/students`; `PATCH /admin/students/:profileId/enrollment` |
| Teachers | `POST /admin/teachers`; `GET /admin/teachers`, `/teachers/me/assignments`, `/teachers/me/classes/:sectionId`, `/students/me/teachers`; `PUT /admin/teachers/:id/assignments`, `/admin/teachers/:id/permissions` |
| Routine | `GET /admin/routine`, `/admin/routine/exceptions`, `/students/me/routine`, `/teachers/me/routine`; `POST /admin/routine`, `/admin/routine/:id/publish`, `/admin/routine/:id/archive`, `/admin/routine/:id/exceptions`; `PATCH /admin/routine/:id`; `DELETE /admin/routine/exceptions/:exceptionId` |
| Attendance | `POST /teachers/me/attendance/sessions`; `GET /teachers/me/attendance/sessions`, `/admin/attendance/sessions`, `/attendance/sessions/:id`, `/students/me/attendance`; `PATCH /attendance/sessions/:id/correct` |
| Notices | `GET /admin/notices`, `/students/me/notices`, `/teachers/me/notices`; `POST /admin/notices`, `/admin/notices/:id/publish`, `/admin/notices/:id/unpublish`, `/admin/notices/:id/archive`; `PATCH /admin/notices/:id`; `GET /notices/:id/download` |
| Notifications | `GET /notifications`, `/notifications/unread-count`, `/notifications/preferences`, `/notifications/devices`; `PATCH /notifications/:id/read`; `POST /notifications/read-all`, `/notifications/devices`, `/notifications/devices/unregister`; `PUT /notifications/preferences`; `DELETE /notifications/devices/:id` |
| Materials | `POST /teachers/me/materials`; `GET /teachers/me/materials`, `/students/me/materials`, `/admin/materials`, `/materials/:id/download`; `PATCH /teachers/me/materials/:id/status` |
| Assignments | `POST /teachers/me/assignments`, `/teachers/me/assignments/:id/publish`, `/teachers/me/assignments/:id/archive`, `/teachers/me/submissions/:submissionId/review`, `/teachers/me/submissions/:submissionId/grade`, `/students/me/assignments/:id/submit`; `GET /teachers/me/assignments/list`, `/teachers/me/assignments/:id/submissions`, `/students/me/assignments`, `/admin/assignments`, `/assignments/submissions/:submissionId/download` |
| Results | `POST /admin/grading-scales`, `/admin/exams`, `/admin/exams/:id/review`, `/admin/exams/:id/publish`, `/admin/exams/:id/archive`, `/exams/:id/marks`; `GET /admin/grading-scales`, `/admin/exams`, `/teachers/me/exams`, `/exams/:id`, `/students/me/exams`, `/students/me/results` |
| Audit | `GET /admin/audit-logs` |
| Storage | `GET /storage/download` (HMAC-signed object key and expiry; deliberately public to support signed downloads) |

Routes and guards were verified from controller decorators and service calls. Admin/BFF routes include auth login/logout/refresh/session, health, and authenticated catch-all API proxy; proxy path is constrained before forwarding.

## Findings and fixes

### P1 — Cross-section attendance correction (fixed)

- **Affected endpoint:** `PATCH /api/v1/attendance/sessions/:id/correct`
- **Root cause:** The service checked session access (teacher assignment or admin permission) but upserted submitted student IDs without checking the session’s section enrollment. A teacher assigned to a session could alter/create a record for a different section’s student.
- **Fix:** Before any upsert, the service now rejects duplicate student IDs and verifies every student has an active enrollment in the session’s section and an active, verified account. The check runs inside the same database transaction.
- **Regression coverage:** E2E case moves the fixture student to another section temporarily, asserts a teacher’s cross-section correction returns 400, restores the fixture in `finally`, then continues the admin correction workflow.
- **Files:** `backend/src/attendance/attendance.service.ts`, `backend/test/phase4-6-modules.e2e-spec.ts`.

### P2 — Password change did not invalidate existing sessions (fixed)

- **Affected endpoint:** `POST /api/v1/auth/me/change-password`
- **Root cause:** Password hash changed but access-token version and active refresh sessions remained valid. A stolen session on another device could remain usable until refresh expiry.
- **Fix:** Password change increments `tokenVersion` and revokes all active refresh sessions atomically with the password update and audit record. Existing access tokens are rejected by the JWT guard; clients must sign in again.
- **Regression coverage:** E2E assertion verifies the pre-change access token receives 401 after a successful password change.
- **Files:** `backend/src/auth/auth.service.ts`, `backend/test/phase4-6-modules.e2e-spec.ts`.

### P2 — Most API routes do not have effective throttling (open)

`ThrottlerModule.forRoot` configures 120 requests/minute in `backend/src/app.module.ts`, but no global `APP_GUARD` is registered. Throttler guards are attached to auth, student registration, and notifications only. Most CRUD, query, and upload routes have no rate limit. This increases brute-force/automated abuse and resource exhaustion exposure on those routes. The configured store is process-local, so it would not coordinate limits between API instances. Add an explicit global/distributed policy after establishing trusted-proxy IP behavior and realistic traffic budgets; then verify exceptions and limits with e2e tests.

### P2 — Memory-backed file uploads can amplify concurrent memory use (open)

All upload endpoints use Multer `memoryStorage`; limits are 5 MiB for college-ID images and 25 MiB for other resources. Concurrent uploads can consume substantial process memory, and most upload routes lack throttling. File validation is otherwise strong: content-byte detection, MIME/extension checks, allowlists, size checks, generated object keys, private storage, and ownership/permission checks before signed downloads. Set ingress/concurrency/body limits or adopt streaming storage based on the deployment’s memory envelope. Malware scanning is not present.

### P2 — Vulnerable transitive Prisma configuration dependency (open)

`npm audit --omit=dev --audit-level=high` reported three high advisories for `effect <=3.22.0`, ReDoS in `Schema.TemplateLiteral`, through `@prisma/config`/`prisma`; the lockfile has `effect` 3.20.0. npm’s automatic `--force` path proposed a Prisma 6.12.0 downgrade, which would break the Prisma 7 application. Do not apply that downgrade. Update to a compatible Prisma 7 release whose dependency graph resolves the vulnerable range, then regenerate the client and verify migrations/build. Runtime reachability of the vulnerable config parser in the deployed API was not established; exposure is primarily in config/tooling paths based on the audit chain.

### P3 — Login can reveal account existence through timing/status (open)

Invalid email and wrong password share a 401 message, but missing users skip Argon2 verification while existing users perform it. A valid password for a disabled/pending account also receives a distinct 403 status/code. This can aid account enumeration. Consider a dummy Argon2 verification for nonexistent users and a generic external response for blocked accounts while retaining internal audit detail. Validate with timing distributions, not a brittle single-request test.

## Authentication and authorization review

- Argon2id password hashes; plaintext passwords are not stored.
- Access JWT uses fixed HS256 header, HMAC comparison, required claims, expiry check, opaque `jti`, and DB-backed `tokenVersion` revocation. Refresh tokens are random opaque values; only SHA-256 hashes are persisted. Rotation and reuse detection revoke token families.
- Logout revokes the requested session or all user sessions; password change now also increments token version and revokes active refresh sessions.
- No password-reset/recovery or MFA endpoint was found. Teacher invitation is the account activation path.
- Non-public controllers enforce `JwtAuthGuard`; admin functions generally add `PermissionsGuard` with capability checks; student features use `VerifiedStudentGuard`. Services additionally scope teacher offerings/sections and student-owned resources. The attendance correction exception was fixed above.
- Notifications derive `userId` from authenticated context and scope reads/updates/deletes to that user.
- BFF session is AES-GCM encrypted in an HttpOnly, SameSite=Lax cookie. Mutating BFF routes check Origin/Referer against Host. API clients use Bearer tokens rather than cookies.
- Request logs redact authorization, cookies, passwords, refresh tokens, and OTP. Internal 500s use a generic message; known Prisma unique/not-found errors are mapped to generic responses.

## Input, data, and database protection

- Global Nest `ValidationPipe` uses transformation, `whitelist`, and `forbidNonWhitelisted`; DTOs validate body/query/path values. Prisma ORM operations are parameterized; inspected API source had no raw SQL except health `SELECT 1`.
- Ownership values for user-facing queries are derived from authenticated user context, not body-supplied actor IDs. File IDs are checked against owner/assignment/permission before download URL issuance.
- Student profile and academic records are returned only from self/admin/teacher-scoped routes; directory output deliberately omits teacher email/phone. Sensitive database fields such as `passwordHash` are not selected in profile responses.
- CORS uses a configured origin allowlist with credentials and no wildcard. Production secret checks reject missing, short, placeholder, or colliding signing/JWT secrets. Actual secrets were not reproduced.
- API TLS termination is deployment-dependent; configure HTTPS at the trusted ingress and ensure forwarded host/IP headers cannot be supplied by untrusted clients.

## CORS, headers, file handling, and third parties

- Backend Helmet is enabled, CORS allows configured origins only, and BFF CSP is present. CORS is not a substitute for auth; API authorization is server-side.
- Registration/resubmission, material, assignment, and notice upload routes cap bytes and validate file content. Local storage enforces path containment; download URLs are purpose-bound HMACs with expiry, attachment disposition by default, `nosniff`, and `no-store`.
- Upload bytes are buffered in process memory; see P2 item above. No malware scanning integration was found.
- Firebase Messaging uses fixed provider endpoints; credentials are environment supplied and log redaction avoids secrets. No payment API integration was found.

## Tests and validation

Performed source-level review and added regression coverage, but could not execute the backend suite in this environment:

| Check | Result |
|---|---|
| Secret hygiene (`npm run secrets:check`, from preceding project review) | Passed: 361 tracked files and 3 env templates scanned; pattern-based only |
| Backend unit/e2e tests | Not run: `unplugin-swc` and other declared packages missing from current install |
| Dependency restore | `npm install --ignore-scripts --package-lock=false` failed with ERESOLVE; legacy-peer-deps retry failed with ENOSPC. The lockfile was not intentionally changed by these install attempts. |
| API negative tests | Regression assertions added for attendance cross-section and post-password-change invalidation; execution blocked with test suite |
| Dependency audit | Reported 3 high transitive `effect` advisories through Prisma config |
| Local API unauthorized/CORS/rate-limit probes | Not run: no validated running local API/test database was available |

No destructive tests were run and no production data or external systems were accessed.

## Remaining risks and recommendations

1. Resolve the `effect` advisory through a compatible Prisma 7 upgrade; run `prisma generate`, migration validation against an isolated test DB, backend unit/e2e, and build.
2. Establish API-wide rate-limit and upload concurrency budgets; use a distributed store in multi-instance deployments and trust client IP headers only from known proxies.
3. Re-run the two new e2e regressions plus full auth/authorization tests after dependencies and test database are available.
4. Consider genericizing login responses and performing dummy Argon2 verification for nonexistent accounts to reduce enumeration signals.
5. Add malware scanning if file uploads will be broadly distributed, and enforce TLS at the deployment ingress.
