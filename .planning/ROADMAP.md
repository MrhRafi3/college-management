# Roadmap: SAIC CAMPUS

## Overview

SAIC CAMPUS delivers a unified digital campus platform for SAIC Institute of Management and Technology across a single modular NestJS backend (`/api/v1` + Prisma + PostgreSQL 17), a role-aware Flutter mobile app (Student + Teacher for Android & iOS), and a responsive Next.js Admin Web Portal. Following the completed **Phase 00 — Repository and Environment Audit** (documented in [PHASE_00_AUDIT.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/PHASE_00_AUDIT.md)), this roadmap executes SRS Phases 01 through 09 sequentially with strict RBAC, bilingual (`bn`/`en`) support, and testable acceptance gates at every phase.

## Phases

**Phase Numbering:**
- Integer phases (1–9): Planned milestone work matching SRS Phases 01–09 (Phase 00 completed at initialization)
- Decimal phases (e.g., 2.1, 4.1): Urgent insertions via `/gsd-phase --insert`

- [ ] **Phase 1: Architecture and Foundation** - Monorepo workspace, NestJS + Prisma + PostgreSQL 17 API foundation, Flutter core app shell, Next.js Admin Web shell, storage abstraction, and CI checks
- [ ] **Phase 2: Academic Database and Authentication** - Database-driven academic hierarchy (Diploma 12 depts + BSc 5 depts), RBAC permissions, student registration + ID verification, and teacher invite flow
- [ ] **Phase 3: Mobile Application and Admin Core** - Placeholder-tokenized branding (`SaicTheme`), Bangla/English localization, Light/Dark themes, Student/Teacher/Admin dashboards, and profile management
- [ ] **Phase 4: Academic Management** - Admin Web academic CRUD, enrollment/teacher assignment workflows, conflict-checked class routines, schedule exceptions, and Teacher Directory
- [ ] **Phase 5: Notices and Notifications** - Audience-targeted notices lifecycle, attachments, in-app notification center, FCM push delivery, preferences, and retry idempotency
- [ ] **Phase 6: Attendance and Assignments** - Idempotent attendance sessions with audit history, cohort assignments, validated submissions, grading, and feedback
- [ ] **Phase 7: Study Resources and Results** - Categorized digital study library with secure file access, examination scheduling, configurable Diploma vs BSc grading rules, and result publication
- [ ] **Phase 8: Performance, Security and Testing** - Offline Drift caching, low-end Android & API load profiling, RBAC/signed-file audit, backup/recovery testing, and all 12 SRS acceptance scenario tests
- [ ] **Phase 9: Pilot and Production Release** - Staging rollout, staff training & student pilot, monitoring/alerts, production readiness, and human-gated mobile/web release checklists

## Phase Details

### Phase 1: Architecture and Foundation
**Goal**: Establish the coordinated `mobile/`, `backend/`, `admin-web/`, and `docs/` monorepo with working NestJS (`/api/v1`, Prisma, PostgreSQL 17, Swagger, logging, private storage adapter), Flutter (Riverpod, GoRouter, Drift), Next.js Admin Web shells, and CI verification checks.
**Depends on**: Phase 00 Audit (complete)
**Requirements**: ARCH-01, ARCH-02, ARCH-03, ARCH-04, ARCH-05, ARCH-06, ARCH-07
**Success Criteria** (what must be TRUE):
  1. NestJS backend boots against PostgreSQL 17, exposes `/api/v1/health` and OpenAPI/Swagger docs, and enforces DTO validation + uniform response/error envelopes.
  2. Flutter mobile app builds cleanly (`dart analyze` + widget smoke test pass) with Riverpod, GoRouter, Drift setup, and secure storage boundary.
  3. Next.js Admin Web portal builds and renders a responsive shell connected to typed `/api/v1` client utilities.
  4. Storage interface handles private file writes and authenticated/signed reads locally without exposing public URLs.
  5. Automated lint, format, and baseline test scripts pass across all three apps.
**Plans:** 9 plans

Plans:
- [ ] 01-01-PLAN.md — Monorepo workspace, `.env.example` templates, D-16 supply-chain gate, `npm install`, and PostgreSQL 17 DB bootstrap
- [ ] 01-02-PLAN.md — Backend tracer slice: Prisma 7 + PostgreSQL 17 migration push and NestJS 12 `/api/v1/health`
- [ ] 01-03-PLAN.md — NestJS API hardening: Zod 4 env/security config, Argon2id/OTP stubs, uniform envelopes, ValidationPipe, Pino redaction, and Swagger
- [ ] 01-04-PLAN.md — Private `StorageProvider` abstraction, magic-byte validation, 5-min HMAC signed downloads, and offline OpenAPI JSON export
- [ ] 01-05-PLAN.md — Admin Web Next.js 16 BFF security core (`api.d.ts`, `proxy.ts`, AES-256-GCM session cookie, CSRF, single-flight refresh lock, proxy routes)
- [ ] 01-06-PLAN.md — Admin Web responsive portal shell (`AdminShell`), Tailwind v4 styling, `/api/health` card, and `/login` page
- [ ] 01-07-PLAN.md — Flutter 3.50.1 Android/iOS scaffold (`edu.saic.campus`), `SaicTheme`, GoRouter, Riverpod, `en`/`bn` l10n, and SRS §6.2 directories
- [ ] 01-08-PLAN.md — Mobile core security & data boundaries (`SecureTokenStorage`, non-credential Drift `AppDatabase`, `DioClient`, Dart DTOs, and tests)
- [ ] 01-09-PLAN.md — OpenAPI contract drift gate (`scripts/openapi-check.mjs`), GitHub Actions CI (`ci.yml`), and full cross-app `npm run verify` gate

### Phase 2: Academic Database and Authentication
**Goal**: Deliver the database-driven academic hierarchy (Diploma 12 + BSc 5 departments), granular RBAC permission model, secure JWT/refresh-token auth, student self-registration with private College ID upload and transactional duplicate prevention, admin verification queue, and invite-only teacher onboarding.
**Depends on**: Phase 1
**Requirements**: ACAD-01, ACAD-02, AUTH-01, AUTH-02, AUTH-03, VERF-01, VERF-02, VERF-03
**Success Criteria** (what must be TRUE):
  1. All 2 programs and 17 initial departments exist via database seed/migrations with zero hardcoded academic structures in app code.
  2. A student can register, upload College ID images privately, verify contact, and sit in `Pending Verification` while protected endpoints deny access (`403`).
  3. Admin can transactionally approve a pending request (blocking duplicate verified/pending Student IDs) or reject with a reason that lets the student edit and resubmit.
  4. Admin can invite a teacher who sets credentials and completes profile without unrestricted self-registration.
  5. Server permission guards enforce `student.verify`, role permissions, and ownership across API tests.
**Plans**: TBD

### Phase 3: Mobile Application and Admin Core
**Goal**: Build the bilingual (`bn`/`en`), accessible, Light/Dark themed UI core across the unified Flutter mobile app and Admin Web Portal, including onboarding/auth screens, Student Dashboard, Teacher Dashboard, Admin Dashboard, and profile management.
**UI hint**: yes
**Depends on**: Phase 2
**Requirements**: UIUX-01, UIUX-02, UIUX-03, DASH-01, DASH-02, DASH-03, PROF-01
**Success Criteria** (what must be TRUE):
  1. Users can switch cleanly between Bangla (`bn`) and English (`en`) and Light/Dark themes with persistent preferences and zero text overflow on small screens while keeping department codes/IDs unlocalized.
  2. Verified students see personalized dashboard widgets filtered strictly by enrollment, while pending/rejected students see verification status/rejection reason screens.
  3. Verified teachers log into the same Flutter app and receive role-based Teacher Dashboard and navigation.
  4. Admins view live student/teacher stats, verification backlog, and active session overview on responsive Admin Web screens.
  5. Protected academic identity fields cannot be modified through student self-profile edits.
**Plans**: TBD

### Phase 4: Academic Management
**Goal**: Enable Admin Web CRUD for the complete academic hierarchy, enrollments, and teacher assignments, plus conflict-detected class routine management (with authorized teacher routine permissions and cancellation/reschedule exceptions) and the Teacher Directory.
**UI hint**: yes
**Depends on**: Phase 3
**Requirements**: ACMG-01, ROUT-01, ROUT-02, ROUT-03, DIRC-01
**Success Criteria** (what must be TRUE):
  1. Admins can create, edit, deactivate, and assign programs, departments, sessions, terms, batches, sections, subjects, enrollments, and teacher assignments with dependency protection.
  2. Routine creation rejects teacher conflicts, classroom conflicts, duplicate entries, invalid time ranges, and recurring-vs-exception overlaps.
  3. Students see only routines matching their active enrollment (e.g., Diploma CST never sees BSc EEE), including cancelled/rescheduled states and effective dates.
  4. Authorized teachers (`routine.manage`) can propose/manage authorized schedules while Admin retains final publication control.
  5. Teacher Directory displays approved teacher info and subjects while omitting private personal contacts.
**Plans**: TBD

### Phase 5: Notices and Notifications
**Goal**: Implement Draft/Scheduled/Published/Archived notices with audience targeting and attachments, paired with an in-app notification center, FCM push notifications, user notification preferences, and retry-safe idempotency.
**UI hint**: yes
**Depends on**: Phase 4
**Requirements**: NOTC-01, NOTF-01, NOTF-02
**Success Criteria** (what must be TRUE):
  1. Admins and authorized teachers can create, schedule, publish, and archive categorized notices targeting specific programs, departments, semesters, batches, or sections.
  2. Notices reach only their intended target audience on mobile and web.
  3. Notification events populate the in-app notification center with read/unread state, deep links, and user preference filtering.
  4. Retried background notification jobs never send duplicate notifications for the same event/recipient.
**Plans**: TBD

### Phase 6: Attendance and Assignments
**Goal**: Deliver teacher-managed attendance sessions with duplicate-safe submissions, student attendance analytics, audit history, and complete assignment lifecycle (creation, attachments, submissions, grading, feedback).
**UI hint**: yes
**Depends on**: Phase 5
**Requirements**: ATND-01, ATND-02, ASGN-01, ASGN-02
**Success Criteria** (what must be TRUE):
  1. Teachers can mark Present/Absent/Late only for assigned classes; duplicate submission retries do not create duplicate attendance records; permissioned corrections write audit history.
  2. Students can view only their own subject-wise/total attendance percentages and receive shortage alerts.
  3. Teachers can publish cohort assignments with file restrictions, review submissions, and record marks/feedback.
  4. Students can upload submissions with accurate lifecycle statuses (`Not Submitted` through `Graded` / `Returned for Revision`) and view grades/feedback.
**Plans**: TBD

### Phase 7: Study Resources and Results
**Goal**: Deliver the categorized digital resource library with secure authenticated access, examination schedule management, configurable Diploma vs BSc grading structures, and approval-gated result publication.
**UI hint**: yes
**Depends on**: Phase 6
**Requirements**: RESC-01, EXAM-01, RESL-01, RESL-02
**Success Criteria** (what must be TRUE):
  1. Teachers upload subject-categorized resources (PDF/images/docs/presentations) and Admins can approve, archive, or remove them; downloads enforce authenticated/signed access.
  2. Admins manage examination schedules visible to eligible students in mobile Exam Routine views.
  3. Diploma and BSc grading schemas operate independently from database configuration without hardcoded assumptions.
  4. Unpublished results remain strictly hidden from students until transactional publication by an authorized user (`result.publish`).
**Plans**: TBD

### Phase 8: Performance, Security and Testing
**Goal**: Harden the entire platform via Drift offline read-caching, low-end Android & API P95 profiling, full RBAC & private-file security audit, PostgreSQL backup/recovery verification, and automated tests covering all 12 SRS critical acceptance scenarios.
**Depends on**: Phase 7
**Requirements**: PERF-01, PERF-02, SECR-01, QUAL-01, RELY-01
**Success Criteria** (what must be TRUE):
  1. All 12 SRS §12.4 Critical Acceptance Scenarios pass in automated integration/E2E tests.
  2. RBAC matrix audit confirms zero unauthorized cross-student, unassigned-teacher, or unverified-student data leaks, and all sensitive admin actions write `audit_logs`.
  3. Offline Drift caching loads routine/attendance/notices cleanly when offline without storing credentials/tokens in ordinary tables.
  4. Performance benchmarks validate dashboard/API targets (warm < 2s, cached < 1s, API P95 < 500ms) and low-end Android rendering smoothness.
  5. PostgreSQL backup and restore drill succeeds end-to-end.
**Plans**: TBD

### Phase 9: Pilot and Production Release
**Goal**: Prepare staging deployment, staff/student pilot onboarding, monitoring & incident runbooks, and release artifacts for Android, iOS, and Admin Web gated by explicit human approval.
**Depends on**: Phase 8
**Requirements**: DEPL-01, DEPL-02, DEPL-03
**Success Criteria** (what must be TRUE):
  1. Isolated staging environment runs full migration, storage, FCM/email, and health checks using non-production test data.
  2. Admin training guide, teacher onboarding guide, and student pilot feedback template are complete.
  3. Production release checklists (Android APK/AAB, iOS archive, Admin Web, DB migration rollback, monitoring alerts) are verified and paused at explicit human approval gates.
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 (following Phase 00 Audit)

| Phase | Plans Complete | Status | Completed |
|---|---|---|---|
| 1. Architecture and Foundation | 0/9 | Ready to execute | - |
| 2. Academic Database and Authentication | 0/TBD | Not started | - |
| 3. Mobile Application and Admin Core | 0/TBD | Not started | - |
| 4. Academic Management | 0/TBD | Not started | - |
| 5. Notices and Notifications | 0/TBD | Not started | - |
| 6. Attendance and Assignments | 0/TBD | Not started | - |
| 7. Study Resources and Results | 0/TBD | Not started | - |
| 8. Performance, Security and Testing | 0/TBD | Not started | - |
| 9. Pilot and Production Release | 0/TBD | Not started | - |
