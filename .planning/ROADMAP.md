# Roadmap: SAIC CAMPUS

## Overview

SAIC CAMPUS delivers a unified digital campus platform for SAIC Institute of Management and Technology across a single modular NestJS backend (`/api/v1` + Prisma + PostgreSQL 17), a role-aware Flutter mobile app (Student + Teacher for Android & iOS), and a responsive Next.js Admin Web Portal. Following **Phase 00 — Repository and Environment Audit** ([PHASE_00_AUDIT.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/PHASE_00_AUDIT.md)) and verified baseline commit `8795cdccd4b4805606e3f02822d5bf857ec3ca0d`, Phases 1–7 were substantially implemented. **Phase A — V1 Core Feature Completion & Gap Closure** closes the remaining V1 core feature gaps before **Phase B (Notifications & Messaging)**, **Phase C (Hardening)**, and **Phase D (Release)**.

## Phases

**Phase Numbering:**
- Integer phases (1–9): Original SRS Phases 01–09
- Lettered execution phases:
  - **Phase A (Active):** V1 Core Feature Completion & Gap Closure (A1–A9)
  - **Phase B (Future):** Notifications & Messaging (FCM/APNs, in-app notification center, preferences, retry queues, email/SMS)
  - **Phase C (Future):** Hardening (12 SRS acceptance scenarios, security audit, load/P95 & low-end Android profiling, backup/restore drill)
  - **Phase D (Future):** Release (staging, production domain/HTTPS, monitoring, store signing/release)
  - **V2 (Deferred):** Optional campus services (Digital ID, FAQ, Lost-and-Found, Events, QR attendance, Chat, AI, Fees, Online Exams, Analytics, Marketplace, Alumni/Parent)

- [x] **Phase 1: Architecture and Foundation** - Monorepo workspace, NestJS + Prisma + PostgreSQL 17 API foundation, Flutter core app shell, Next.js Admin Web shell, storage abstraction, and CI checks *(Verified at `8795cdc`)*
- [x] **Phase 2: Academic Database and Authentication** - Database-driven academic hierarchy (Diploma 12 depts + BSc 5 depts), RBAC permissions, student registration + ID verification, and teacher invite flow *(Verified at `8795cdc`)*
- [~] **Phase 3: Mobile Application and Admin Core** - `SaicTheme` Light/Dark, `bn`/`en` l10n, Student/Teacher/Admin dashboards, and profile view implemented; **Gaps in Phase A:** Self-service profile edit (A6) and Accessibility pass (A9)
- [~] **Phase 4: Academic Management** - Admin Web academic CRUD, teacher assignments, conflict-checked routine management implemented; **Gaps in Phase A:** Admin student enrollment UI (A4), Schedule exceptions (A8.1), and Teacher Directory (A8.2)
- [x] **Phase 5: Notices and Notifications** - Notice lifecycle, attachments, in-app notification center, preferences, and FCM/APNs push infrastructure *(Verified Phase B)*
- [~] **Phase 6: Attendance and Assignments** - Attendance sessions/audit/analytics and assignment creation/grading implemented; **Gap in Phase A:** `SubmissionStatus` lifecycle (`LATE_SUBMITTED`, `UNDER_REVIEW`, `RETURNED_FOR_REVISION`) (A1)
- [~] **Phase 7: Study Resources and Results** - Study resource library, exam definitions, configurable Diploma/BSc grading rules, and result publication implemented; **Gaps in Phase A:** Mobile study material download launch (A3) and Exam room/venue + Student Exam Schedule screen (A5)
- [x] **Phase A: V1 Core Feature Completion & Gap Closure** - Bounded execution closing A1–A9 across Backend, Admin Web, and Mobile *(Verified 2026-11-27)*
- [x] **Phase B: Notifications & Messaging** - Notification schema, device token lifecycle, FCM/APNs HTTP v1 provider, bounded retry outbox, preferences, mobile notification center & deep linking *(Verified 2026-11-27; live FCM/APNs/Email/SMS credentials deferred)*
- [x] **Phase 8 / Phase C: Performance, Security and Testing** - Verified 2026-11-27 (C1–C5; physical-device profile-mode & interactive login remain manual pending)
- [ ] **Phase 9 / Phase D: Pilot and Production Release** - Future: Staging rollout, staff training, monitoring/alerts, and human-gated production release

## Phase A Details (Active)

### Phase A: V1 Core Feature Completion & Gap Closure
**Goal**: Close all nine verified V1 core functional gaps (A1–A9) across Backend, Admin Web, and Mobile without introducing Phase B, C, D, or V2 scope.
**Plan**: [PHASE-A-PLAN.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/.planning/phases/phase-a-v1-gap-closure/PHASE-A-PLAN.md)
**Workstreams**:
- [ ] **A1**: Assignment `SubmissionStatus` (`LATE_SUBMITTED`, `UNDER_REVIEW`, `RETURNED_FOR_REVISION`) — Backend + Mobile
- [ ] **A2**: Notice File Attachments — Backend + Admin Web + Mobile
- [ ] **A3**: Study Material Download Launch — Mobile
- [ ] **A4**: Admin Student Enrollment Management — Admin Web (+ Backend API if needed)
- [ ] **A5**: Student Exam Schedule & Venue — Backend + Admin Web + Mobile
- [ ] **A6**: Self-Service Profile Editing (phone + password) — Backend + Mobile
- [ ] **A7**: Drift Offline Cache Read Fallback (routine, attendance summary, notices) — Mobile
- [ ] **A8**: Schedule Exceptions (`RoutineException`) & Student Teacher Directory — Backend + Admin Web + Mobile
- [ ] **A9**: Accessibility Pass (`UIUX-03`) — Mobile

## Progress

| Phase | Plans Complete | Status | Verified Baseline |
|---|---|---|---|
| 1. Architecture and Foundation | 9/9 | Complete | `8795cdc` |
| 2. Academic Database and Authentication | 1/1 | Complete | `8795cdc` |
| 3. Mobile Application and Admin Core | Partial | Phase A gaps: A6, A9 | `8795cdc` |
| 4. Academic Management | Partial | Phase A gaps: A4, A8 | `8795cdc` |
| 5. Notices and Notifications | Complete | Phase A: A2; Phase B: NOTF-01/02 | Phase B |
| 6. Attendance and Assignments | Partial | Phase A gap: A1 | `8795cdc` |
| 7. Study Resources and Results | Partial | Phase A gaps: A3, A5 | `8795cdc` |
| **Phase A. V1 Core Feature Completion** | **9/9** | **Complete** | **2026-11-27** |
| **Phase B. Notifications & Messaging** | **6/6** | **Complete** | **2026-11-27** |
| 8. Performance, Security & Testing (Phase C) | Complete | Phase A: A7; Phase C: C1–C5 | 2026-11-27 |
| 9. Pilot and Production Release (Phase D) | 0/TBD | Not started (Future Phase D) | - |
