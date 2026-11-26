# Requirements: SAIC CAMPUS

**Defined:** 2026-11-26
**Core Value:** Verified students and authorized teachers always see accurate, strictly scoped academic information while college administration retains transactional, auditable control.

## v1 Requirements

Requirements derived from [docs/SRS.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/SRS.md) (Parts 01–15). Each maps to GSD Phases 1–9 (aligned with SRS Phases 01–09; Phase 00 completed during initialization).

### Architecture & Foundation (Phase 1)

- [ ] **ARCH-01**: Monorepo structure established (`mobile/`, `backend/`, `admin-web/`, `docs/`) with workspace conventions and `.env.example` templates
- [ ] **ARCH-02**: NestJS modular monolith initialized at `/api/v1` with DTO validation, centralized exception handling, structured logging, and OpenAPI/Swagger docs
- [ ] **ARCH-03**: PostgreSQL 17 + Prisma schema foundation configured with UUID primary keys, UTC timestamps, and migration workflow
- [ ] **ARCH-04**: Private object storage abstraction implemented (local private disk adapter for dev, S3-compatible signed/authenticated access contract)
- [ ] **ARCH-05**: Flutter unified mobile app scaffolded with feature-first layout, Riverpod state management, GoRouter navigation, and Drift persistence boundary
- [ ] **ARCH-06**: Responsive Next.js Admin Web Portal scaffolded with shared API client types and layout shell
- [ ] **ARCH-07**: Automated CI/local verification scripts configured (formatting, lint/static analysis, unit/integration test runners across backend, admin-web, and mobile)

### Academic Hierarchy & Identity (Phase 2)

- [ ] **ACAD-01**: Database-driven academic hierarchy implemented for institutions, programs (Diploma & BSc), 17 initial departments (12 Diploma + 5 BSc), sessions, terms/semesters, batches, sections, subjects, and subject offerings
- [ ] **ACAD-02**: Student enrollments and teacher-subject-class assignments link academic cohorts to operational records with dependency integrity
- [ ] **AUTH-01**: Users, granular roles, permissions, and role-permission mappings modeled in PostgreSQL with server-side guards (no role-name-only checks)
- [ ] **AUTH-02**: Modern password hashing, short-lived JWT access tokens, rotating/revocable refresh tokens, and rate-limited auth endpoints (`/auth/login`, `/auth/logout`, `/auth/refresh`, password recovery) implemented
- [ ] **VERF-01**: Student self-registration workflow supports profile + academic selection, email/phone verification, and private College ID card image upload
- [ ] **VERF-02**: Duplicate Student ID prevention enforced across both verified accounts and pending verification requests using transactional approval
- [ ] **VERF-03**: Admin verification queue supports viewing details/ID images, approving, rejecting with reason (allowing student correction/resubmission), and status gating (`Incomplete`, `Pending Verification`, `Under Review`, `Verified`, `Rejected`, `Suspended`, `Deactivated`)
- [ ] **AUTH-03**: Invite-only teacher account onboarding implemented so teachers cannot self-register unrestricted or self-approve

### Mobile & Admin Core UX (Phase 3)

- [ ] **UIUX-01**: Theme architecture isolates branding tokens (`SaicTheme` placeholder pending official assets) with complete Light and Dark theme support
- [ ] **UIUX-02**: Full Bangla (`bn`) and English (`en`) localization implemented with persistent language selection, localized date/number formatting, non-overflowing layouts, and immutable academic codes (`CST`, `CSE`, etc.)
- [ ] **UIUX-03**: Accessibility baseline satisfied (system font scaling, contrast ratios, screen reader labels, non-color-only status indicators, small-screen budget Android responsiveness)
- [ ] **DASH-01**: Student authentication/onboarding screens (Splash, Onboarding, Language Selection, Login, Registration, ID Upload, Verification Pending/Result, Recovery) and verified-only Student Home dashboard implemented
- [ ] **DASH-02**: Teacher authentication, Teaching Dashboard, and role-based mobile navigation implemented in the unified Flutter app
- [ ] **DASH-03**: Admin Web Dashboard implemented with student/teacher stats, pending verification metrics, active departments/session summary, and recent activity feed
- [ ] **PROF-01**: Profile management implemented for Students (protected academic fields immutable), Teachers, and Admin User Management screens

### Academic Management & Routines (Phase 4)

- [ ] **ACMG-01**: Admin Web CRUD workflows implemented for programs, departments, sessions, terms, batches, sections, subjects, subject offerings, student enrollments, and teacher assignments with dependency checks
- [ ] **ROUT-01**: Weekly class routine management implemented with subject, teacher, time range, room/lab, class type, and effective dates
- [ ] **ROUT-02**: Schedule conflict detection rejects teacher double-booking, classroom conflicts, duplicate entries, invalid time ranges, and recurring vs exception conflicts
- [ ] **ROUT-03**: Admin routine publication control plus authorized teacher routine creation/editing (`routine.manage` permission) and cancelled/rescheduled exception workflows implemented
- [ ] **DIRC-01**: Teacher Directory endpoint and mobile screen expose approved public academic fields while hiding private contact details

### Notices & Notifications (Phase 5)

- [ ] **NOTC-01**: Notice management supports 8 SRS categories, Draft/Scheduled/Published/Archived lifecycle, attachments, publication/expiration dates, priority, and granular audience targeting (Everyone, Students, Teachers, Diploma, BSc, Department, Semester, Batch, Section)
- [ ] **NOTF-01**: In-app notification center implemented with read/unread tracking, deep links, and user notification preferences across all 12 SRS events
- [ ] **NOTF-02**: FCM push notification pipeline and idempotency protections ensure audience-scoped delivery with zero duplicate notifications on retries

### Attendance & Assignments (Phase 6)

- [ ] **ATND-01**: Teachers can open attendance sessions for assigned classes only, mark Present/Absent/Late, save drafts, submit transactionally (with idempotency key preventing duplicates), and apply permissioned corrections with full audit history
- [ ] **ATND-02**: Students can view only their own subject-wise attendance, totals, percentages, attendance history, and shortage notifications
- [ ] **ASGN-01**: Teachers can create, attach files (type/size validated), publish, review, grade, and give feedback on assignments for authorized cohorts
- [ ] **ASGN-02**: Students can view cohort assignments, download attachments, submit files with status tracking (`Not Submitted`, `Submitted`, `Late Submitted`, `Under Review`, `Graded`, `Returned for Revision`), and view marks/feedback

### Study Resources, Examinations & Results (Phase 7)

- [ ] **RESC-01**: Categorized digital study resource library (PDF, images, docs, presentations) implemented with teacher upload for authorized subjects, admin approval/archival, and authenticated/signed file download
- [ ] **EXAM-01**: Examination management supports exam definitions, subject-date-time-room schedules, instructions, and student/admin Exam Routine views
- [ ] **RESL-01**: Configurable assessment & grading rules support distinct Diploma vs BSc grading structures in the database
- [ ] **RESL-02**: Result entry, approval, and transactional publication ensure unpublished results remain invisible to students until authorized publication

### Performance, Security & Quality Assurance (Phase 8)

- [ ] **PERF-01**: Offline Drift caching implemented for safe read-only academic data (routine, attendance summary, notices) without storing credentials/tokens in ordinary tables
- [ ] **PERF-02**: Performance validation confirms warm dashboard load < 2s, cached navigation < 1s, 60 FPS target UI, paginated lists, thumbnail optimization, and standard API P95 < 500ms under test load, including low-end Android testing
- [ ] **SECR-01**: Comprehensive RBAC & file security audit verifies signed/authenticated file isolation (ID cards, submissions, private materials), audit logging (`audit_logs`) for all sensitive admin actions, and zero leaked private data
- [ ] **QUAL-01**: Automated test suite covers unit, integration, widget/UI, localization, RBAC, and all 12 SRS Critical Acceptance Scenarios (SRS §12.4)
- [ ] **RELY-01**: PostgreSQL backup/recovery procedure documented and verified via restore test

### Pilot & Production Release (Phase 9)

- [ ] **DEPL-01**: Staging environment configured and deployed cleanly separate from development and production data
- [ ] **DEPL-02**: Admin training guide, teacher onboarding checklist, and pilot feedback workflow completed
- [ ] **DEPL-03**: Production deployment checklists, monitoring/logging alerts, Android/iOS release build verification, and explicit human-approval gates completed

## v2 Requirements (Deferred / Optional Campus Services — SRS §4.9 & Part 16)

- **CAMP-01**: Digital Student ID card screen & Campus/Department static info pages (if deferred past core stabilization)
- **CAMP-02**: Academic FAQ & Lost-and-Found modules
- **CAMP-03**: Event management & registration
- **CAMP-04**: QR-based attendance
- **CAMP-05**: Campus community / group chat, AI Campus Assistant, Digital fee payment, Online exams, Advanced analytics, Marketplace, Alumni network, Parent/guardian portal

## Out of Scope

| Feature | Reason |
|---|---|
| Microservices architecture | Explicitly disallowed in SRS §6.3 and §11.4 for initial phase; modular NestJS monolith chosen |
| Unofficial SAIC brand logo / colors claimed as official | Explicitly prohibited in SRS §10.1 until official assets are supplied |
| Hardcoded academic structures or single grading table | Explicitly prohibited in SRS §2.4 and §4.7 |
| Public URLs for Student ID documents | Explicitly prohibited in SRS §11.3 |

## Traceability

| Requirement | Phase | Status |
|---|---|---|
| ARCH-01, ARCH-02, ARCH-03, ARCH-04, ARCH-05, ARCH-06, ARCH-07 | Phase 1 | Pending |
| ACAD-01, ACAD-02, AUTH-01, AUTH-02, AUTH-03, VERF-01, VERF-02, VERF-03 | Phase 2 | Pending |
| UIUX-01, UIUX-02, UIUX-03, DASH-01, DASH-02, DASH-03, PROF-01 | Phase 3 | Pending |
| ACMG-01, ROUT-01, ROUT-02, ROUT-03, DIRC-01 | Phase 4 | Pending |
| NOTC-01, NOTF-01, NOTF-02 | Phase 5 | Pending |
| ATND-01, ATND-02, ASGN-01, ASGN-02 | Phase 6 | Pending |
| RESC-01, EXAM-01, RESL-01, RESL-02 | Phase 7 | Pending |
| PERF-01, PERF-02, SECR-01, QUAL-01, RELY-01 | Phase 8 | Pending |
| DEPL-01, DEPL-02, DEPL-03 | Phase 9 | Pending |

**Coverage:**
- v1 requirements: 43 total
- Mapped to phases: 43
- Unmapped: 0 ✓

---
*Requirements defined: 2026-11-26*
*Last updated: 2026-11-26 after GSD project initialization*
