# Requirements: SAIC CAMPUS

**Defined:** 2026-11-26
**Reconciled:** 2026-11-27 against verified baseline `8795cdccd4b4805606e3f02822d5bf857ec3ca0d`
**Core Value:** Verified students and authorized teachers always see accurate, strictly scoped academic information while college administration retains transactional, auditable control.

## v1 Requirements

Requirements derived from [docs/SRS.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/SRS.md) (Parts 01–15).

### Architecture & Foundation (Phase 1 — Complete)

- [x] **ARCH-01**: Monorepo structure established (`mobile/`, `backend/`, `admin-web/`, `docs/`) with workspace conventions and `.env.example` templates
- [x] **ARCH-02**: NestJS modular monolith initialized at `/api/v1` with DTO validation, centralized exception handling, structured logging, and OpenAPI/Swagger docs
- [x] **ARCH-03**: PostgreSQL 17 + Prisma schema foundation configured with UUID primary keys, UTC timestamps, and migration workflow
- [x] **ARCH-04**: Private object storage abstraction implemented (local private disk adapter for dev, S3-compatible signed/authenticated access contract)
- [x] **ARCH-05**: Flutter unified mobile app scaffolded with feature-first layout, Riverpod state management, GoRouter navigation, and Drift persistence boundary
- [x] **ARCH-06**: Responsive Next.js Admin Web Portal scaffolded with shared API client types and layout shell
- [x] **ARCH-07**: Automated CI/local verification scripts configured (formatting, lint/static analysis, unit/integration test runners across backend, admin-web, and mobile)

### Academic Hierarchy & Identity (Phase 2 — Complete)

- [x] **ACAD-01**: Database-driven academic hierarchy implemented for institutions, programs (Diploma & BSc), 17 initial departments (12 Diploma + 5 BSc), sessions, terms/semesters, batches, sections, subjects, and subject offerings
- [x] **ACAD-02**: Student enrollments and teacher-subject-class assignments link academic cohorts to operational records with dependency integrity
- [x] **AUTH-01**: Users, granular roles, permissions, and role-permission mappings modeled in PostgreSQL with server-side guards (no role-name-only checks)
- [x] **AUTH-02**: Modern password hashing, short-lived JWT access tokens, rotating/revocable refresh tokens, and rate-limited auth endpoints (`/auth/login`, `/auth/logout`, `/auth/refresh`) implemented
- [x] **VERF-01**: Student self-registration workflow supports profile + academic selection and private College ID card image upload
- [x] **VERF-02**: Duplicate Student ID prevention enforced across both verified accounts and pending verification requests using transactional approval
- [x] **VERF-03**: Admin verification queue supports viewing details/ID images, approving, rejecting with reason (allowing student correction/resubmission), and status gating
- [x] **AUTH-03**: Invite-only teacher account onboarding implemented so teachers cannot self-register unrestricted or self-approve

### Mobile & Admin Core UX (Phase 3 — Phase A Gaps: PROF-01 self-service, UIUX-03)

- [x] **UIUX-01**: Theme architecture isolates branding tokens (`SaicTheme` placeholder pending official assets) with complete Light and Dark theme support
- [x] **UIUX-02**: Full Bangla (`bn`) and English (`en`) localization implemented with persistent language selection, non-overflowing layouts, and immutable academic codes (`CST`, `CSE`, etc.)
- [ ] **UIUX-03**: Accessibility baseline satisfied *(Phase A — A9)*
- [x] **DASH-01**: Student authentication/onboarding screens and verified-only Student Home dashboard implemented
- [x] **DASH-02**: Teacher authentication, Teaching Dashboard, and role-based mobile navigation implemented in the unified Flutter app
- [x] **DASH-03**: Admin Web Dashboard implemented with student/teacher stats, pending verification metrics, active departments/session summary, and recent activity feed
- [ ] **PROF-01**: Profile management implemented *(Read-only profile exists; self-service phone & password update in Phase A — A6)*

### Academic Management & Routines (Phase 4 — Phase A Gaps: A4, A8)

- [~] **ACMG-01**: Admin Web CRUD workflows implemented for programs, departments, sessions, terms, batches, sections, subjects, subject offerings, and teacher assignments *(Admin Student Enrollment UI/API gap in Phase A — A4)*
- [x] **ROUT-01**: Weekly class routine management implemented with subject, teacher, time range, room/lab, and publication status
- [x] **ROUT-02**: Schedule conflict detection rejects teacher double-booking, classroom conflicts, duplicate entries, and invalid time ranges *(Extended for exceptions in Phase A — A8.1)*
- [~] **ROUT-03**: Admin routine publication control plus authorized teacher routine permissions implemented *(Cancelled/rescheduled `RoutineException` workflows in Phase A — A8.1)*
- [ ] **DIRC-01**: Teacher Directory endpoint and mobile screen expose approved public academic fields while hiding private contact details *(Phase A — A8.2)*

### Notices & Notifications (Phase 5 — Phase A Gap: A2; Phase B: NOTF-01, NOTF-02)

- [~] **NOTC-01**: Notice management supports Draft/Published/Archived lifecycle and granular audience targeting *(Notice file attachments in Phase A — A2)*
- [x] **NOTF-01**: In-app notification center implemented with read/unread tracking, deep links, and user notification preferences *(Phase B)*
- [x] **NOTF-02**: FCM push notification pipeline and idempotency protections *(Phase B; live credentials deferred)*

### Attendance & Assignments (Phase 6 — Phase A Gap: A1)

- [x] **ATND-01**: Teachers can open attendance sessions for assigned classes only, mark Present/Absent/Late, submit transactionally, and apply permissioned corrections with audit history
- [x] **ATND-02**: Students can view only their own subject-wise attendance, totals, percentages, and attendance history
- [x] **ASGN-01**: Teachers can create, attach files (type/size validated), publish, review, grade, and give feedback on assignments for authorized cohorts
- [~] **ASGN-02**: Students can view cohort assignments, download attachments, submit files, and view marks/feedback *(Missing `LATE_SUBMITTED`, `UNDER_REVIEW`, `RETURNED_FOR_REVISION` statuses in Phase A — A1)*

### Study Resources, Examinations & Results (Phase 7 — Phase A Gaps: A3, A5)

- [~] **RESC-01**: Categorized digital study resource library implemented with teacher upload, admin approval/archival, and signed download URL endpoint *(Mobile download launch in Phase A — A3)*
- [~] **EXAM-01**: Examination management supports exam definitions, grading scales, and dates *(Exam room/venue and Student Exam Routine view in Phase A — A5)*
- [x] **RESL-01**: Configurable assessment & grading rules support distinct Diploma vs BSc grading structures in the database
- [x] **RESL-02**: Result entry, approval, and transactional publication ensure unpublished results remain invisible to students until authorized publication

### Performance, Security & Quality Assurance (Phase 8 — Phase A Gap: A7; Remaining: Phase C)

- [x] **PERF-01**: Offline Drift caching implemented for safe read-only academic data (routine, attendance summary, notices) without storing credentials/tokens in ordinary tables *(Phase A — A7)*
- [x] **PERF-02**: Performance validation (API P95 < 500ms verified locally; debug-mode Android baseline captured; profile-mode device profiling manual pending) *(Phase C — C3/C4)*
- [x] **SECR-01**: Comprehensive RBAC & file security audit *(Phase C — C2)*
- [x] **QUAL-01**: Automated unit/E2E/widget acceptance matrix covering critical SRS workflows *(Phase C — C1)*
- [x] **RELY-01**: PostgreSQL backup/recovery procedure documented and verified via restore test *(Phase C — C5)*

### Pilot & Production Release (Phase 9 — Future Phase D)

- [ ] **DEPL-01**: Staging environment configured and deployed *(Future Phase D)*
- [ ] **DEPL-02**: Admin training guide, teacher onboarding checklist, and pilot feedback workflow *(Future Phase D)*
- [ ] **DEPL-03**: Production deployment checklists, monitoring/logging alerts, release build verification, and human-approval gates *(Future Phase D)*

## Traceability

| Requirement | Phase | Status |
|---|---|---|
| ARCH-01..07 | Phase 1 | Complete (`8795cdc`) |
| ACAD-01, ACAD-02, AUTH-01..03, VERF-01..03 | Phase 2 | Complete (`8795cdc`) |
| UIUX-01, UIUX-02, DASH-01..03 | Phase 3 | Complete (`8795cdc`) |
| UIUX-03, PROF-01 | Phase 3 / Phase A (A6, A9) | Complete (Phase A) |
| ACMG-01, ROUT-01..03, DIRC-01 | Phase 4 / Phase A (A4, A8) | Complete (Phase A) |
| NOTC-01 | Phase 5 / Phase A (A2) | Complete (Phase A) |
| NOTF-01, NOTF-02 | Phase 5 / Phase B | Complete (Phase B) |
| ATND-01, ATND-02, ASGN-01 | Phase 6 | Complete (`8795cdc`) |
| ASGN-02 | Phase 6 / Phase A (A1) | Complete (Phase A) |
| RESC-01, EXAM-01 | Phase 7 / Phase A (A3, A5) | Complete (Phase A) |
| RESL-01, RESL-02 | Phase 7 | Complete (`8795cdc`) |
| PERF-01 | Phase 8 / Phase A (A7) | Complete (Phase A) |
| PERF-02, SECR-01, QUAL-01, RELY-01 | Phase 8 / Phase C | Complete (Phase C) |
| DEPL-01..03 | Phase 9 / Phase D | Pending (Phase D) |

**Coverage:**
- v1 requirements: 43 total
- Complete at baseline: 26
- Active in Phase A: 9 workstreams (covering remaining gaps in UIUX-03, PROF-01, ACMG-01, ROUT-02/03, DIRC-01, NOTC-01, ASGN-02, RESC-01, EXAM-01, PERF-01)
- Future Phase B/C/D: 8
