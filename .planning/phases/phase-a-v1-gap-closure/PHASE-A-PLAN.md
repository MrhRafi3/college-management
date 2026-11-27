# Phase A Execution Plan — V1 Core Feature Completion & Gap Closure

**Baseline Commit:** `8795cdccd4b4805606e3f02822d5bf857ec3ca0d`  
**Scope:** Bounded to workstreams A1–A9. Phase B (Notifications/Messaging), Phase C (Hardening), Phase D (Release), and V2 are strictly out of scope.

---

## Dependency-Aware Execution Order

### Stage 1 — Shared Backend & Database Foundations

1. **A1 — Assignment Submission Status (`ASGN-02`)**
   - **Schema/Migration:** Extend `SubmissionStatus` enum in `backend/prisma/schema.prisma` with `LATE_SUBMITTED`, `UNDER_REVIEW`, `RETURNED_FOR_REVISION` (preserving `SUBMITTED`, `RESUBMITTED`, `GRADED`).
   - **Backend:** Update `backend/src/assignments/assignments.service.ts` and `dto/assignments.dto.ts`:
     - Derive `LATE_SUBMITTED` vs `SUBMITTED` server-side from `assignment.dueAtUtc` at submission time (never trust client status).
     - Support teacher review transition to `UNDER_REVIEW` and `RETURNED_FOR_REVISION` (with feedback), and allow student resubmission when `RETURNED_FOR_REVISION` (or `allowResubmission` is true).
     - Prevent grading/review transitions on invalid states or unauthorized cohorts.
   - **Tests:** Unit/E2E tests for late submission derivation, `UNDER_REVIEW`, `RETURNED_FOR_REVISION`, resubmission, invalid transitions, and backward compatibility.

2. **A2 — Notice File Attachments (`NOTC-01`)**
   - **Schema/Migration:** Add optional `attachmentObjectKey`, `attachmentFilename`, `attachmentMimeType`, `attachmentSizeBytes` to `Notice` in `backend/prisma/schema.prisma` (matching `Assignment` and `StudyMaterial` conventions).
   - **Backend:** Extend `backend/src/notices/notices.controller.ts`, `notices.service.ts`, `dto/notices.dto.ts`:
     - Accept multipart file upload on notice create/update (reusing `StorageProvider` + `FileValidationService` with category `'notice_attachment'`).
     - Add `GET notices/:id/download` endpoint enforcing JWT + audience visibility (Admin/Notice-publisher, Verified Student matching target audience, or Teacher matching target audience) and returning a 5-minute HMAC signed URL.
   - **Tests:** E2E tests for authorized upload & signed download, audience isolation (unauthorized student denied), invalid MIME/magic-bytes rejected, oversized file rejected.

3. **A5 — Exam Room/Venue & Student Exam Schedule (`EXAM-01`)**
   - **Schema/Migration:** Add optional `venue String? @db.VarChar(120)` to `Exam` in `backend/prisma/schema.prisma`.
   - **Backend:** Update `backend/src/results/dto/results.dto.ts`, `results.service.ts`, and `results.controller.ts`:
     - Support `venue` in `CreateExamDto` and `UpdateExamDto` / exam responses.
     - Add `GET students/me/exams` (guarded by `JwtAuthGuard, VerifiedStudentGuard`) returning only `PUBLISHED` exams for the student's active section/term/enrollment, ordered by `examDateUtc`, including subject, date/time, and `venue`. Never expose `DRAFT`, `REVIEW`, or `ARCHIVED` exams.
   - **Tests:** E2E tests verifying students see published exams with venue and never see draft/review/other-section exams.

4. **A6 — Self-Service Profile Editing (`PROF-01`)**
   - **Backend:** Extend `backend/src/auth/auth.controller.ts`, `auth.service.ts`, `dto/auth.dto.ts`:
     - Add `PATCH auth/me/profile` (`JwtAuthGuard`) to update `phone` (validated format + uniqueness check; never mass-assign protected academic fields or `accountStatus`/`roles`).
     - Add `POST auth/me/change-password` (`JwtAuthGuard`, `ThrottlerGuard`) requiring `currentPassword` and `newPassword`, verifying `currentPassword` with `PasswordHasherService` (Argon2id), hashing `newPassword`, updating `passwordHash`, and incrementing `tokenVersion` / revoking other refresh sessions if appropriate (or keeping current session policy clean). Never return `passwordHash`.
   - **Tests:** E2E tests for phone update, duplicate phone rejection, invalid phone rejection, password change, wrong current password rejection, unauthenticated denial, and verifying `passwordHash` is never returned.

5. **A8 — Schedule Exceptions & Student Teacher Directory (`ROUT-02`, `ROUT-03`, `DIRC-01`)**
   - **Schema/Migration:** Add `RoutineException` model (`RoutineExceptionType`: `CANCELLED`, `RESCHEDULED`) linked to `RoutineEntry`, with `exceptionDate` (`@db.Date`), `reason`, `overrideStartTime`, `overrideEndTime`, `overrideStartMinute`, `overrideEndMinute`, `overrideRoom`, `createdById`, timestamps, and unique `[routineEntryId, exceptionDate]`.
   - **Backend (`routine/`):**
     - Add `GET/POST/DELETE admin/routine/:id/exceptions` (and `GET admin/routine/exceptions`) with `PERMISSIONS.ROUTINE_MANAGE`.
     - Validate time ranges and check teacher/room/section conflicts for `RESCHEDULED` exceptions against both recurring `RoutineEntry` on that weekday and other `RoutineException` on that `exceptionDate`.
     - Write `AuditLog` entries on exception creation/deletion.
     - Include upcoming/active exceptions in `GET students/me/routine` and `GET teachers/me/routine`.
   - **Backend (`teachers/`):**
     - Add `GET students/me/teachers` (`JwtAuthGuard, VerifiedStudentGuard`) returning active teachers for the student's institution/department/section (filterable by `departmentId` or `search`), exposing only public academic fields (`id`, `fullName`, `designation`, `qualification`, `department`, `assignedSubjects`) and **omitting** `email`, `phone`, `permissions`, `userId`, and internal metadata.
   - **Tests:** E2E tests for exception cancellation, rescheduling, conflict rejection, audit log creation, and teacher directory privacy (no email/phone/permissions exposed).

6. **A4 — Admin Student Enrollment API (`ACMG-01`)**
   - **Backend (`students/`):**
     - Inspect `admin-students.controller.ts`; add `PATCH admin/students/:profileId/enrollment` (or `PUT`) guarded by `PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE` / `STUDENT_VERIFY` to update/assign `programId`, `departmentId`, `sessionId`, `termId`, `batchId`, `sectionId` transactionally:
       - Validate referential hierarchy (`department.programId === programId`, `term.sessionId === sessionId`, `batch.departmentId === departmentId && batch.termId === termId`, `section.batchId === batchId`).
       - Deactivate or upsert `StudentEnrollment` for `(studentProfileId, termId)` without creating duplicates.
       - Update `StudentProfile` cohort fields and write `AuditLog`.
   - **Tests:** E2E test for valid enrollment assignment, hierarchy mismatch rejection, and RBAC enforcement.

---

### Stage 2 — Admin Web (`admin-web/`)

1. **Regenerate OpenAPI & API Types:** `npm run openapi:generate` after Stage 1.
2. **A2 — Notice Attachment Upload:** Update `admin-web/src/app/notices/page.tsx` to support optional file attachment (`multipart/form-data` via proxy), display selected file info & validation errors, and show attachment download link on notices with attachments.
3. **A4 — Student Enrollment Management:** Update `admin-web/src/app/students/page.tsx` with cohort filters (program, department, status, search) and an Enrollment Assignment modal/drawer respecting program -> department -> session -> term -> batch -> section hierarchy, loading/empty/error/success states.
4. **A5 — Exam Venue Management:** Update `admin-web/src/app/results/page.tsx` exam creation form and exam list to include `venue`.
5. **A8.1 — Schedule Exception Management:** Update `admin-web/src/app/routine/page.tsx` to list/create/remove `CANCELLED` and `RESCHEDULED` exceptions for routine entries with conflict error feedback.
6. **Tests:** Update `admin-web` Vitest tests (`phase4-6-pages.test.tsx`) to cover new UI flows.

---

### Stage 3 — Mobile (`mobile/`)

1. **A3 — Study Material Download Launch:** Add `url_launcher` (or platform-supported launcher) / authenticated download helper; replace "Authorized download ready" message in `study_materials_screen.dart`, `student_assignments_screen.dart`, and `teacher_assignments_screen.dart` with actual launch/open + error handling for invalid/expired URLs, network failures, and missing apps.
2. **A1 — Assignment Submission Statuses:** Update `AssignmentSubmissionDto` and `student_assignments_screen.dart` / `teacher_assignments_screen.dart` to handle `LATE_SUBMITTED`, `UNDER_REVIEW`, `RETURNED_FOR_REVISION` with localized labels and teacher review/return actions + student resubmission.
3. **A2 — Notice Attachments:** Update `NoticeDto` and `notices_screen.dart` to show attachment metadata and open/download via `notices/:id/download` signed URL with error handling.
4. **A5 — Student Exam Schedule Screen:** Add `ExamScheduleScreen` (and `students/me/exams` repository/provider + GoRouter route + dashboard/tab entry) showing published upcoming exams with subject, date/time, and `venue`, localized in `en`/`bn`.
5. **A6 — Self-Service Profile Editing:** Extend `profile_screen.dart` with phone update form and change-password dialog/form with validation, loading, success/error states, and `en`/`bn` localization.
6. **A7 — Drift Offline Cache Read Fallback:** Extend `AppDatabase` + `AcademicModulesRepository` (or dedicated cache helper) for `routine`, `attendance`, and `notices`:
   - Deterministic user-scoped cache keys (`v1:${userId}:routine`, etc.) to prevent cross-account leakage.
   - Explicit TTLs (e.g., routine 24h, attendance 6h, notices 6h) and expired-entry eviction.
   - Network-first; fallback to valid non-expired cache only on network/connectivity errors (never on `401`/`403` auth errors).
   - UI stale/cached indicator banner when displaying cached data.
   - Zero auth tokens or passwords in Drift.
7. **A8.1 & A8.2 — Routine Exceptions & Teacher Directory:**
   - Update `routine_screen.dart` (and teacher routine) to display `CANCELLED` / `RESCHEDULED` exception badges, reasons, and override time/room.
   - Add `TeacherDirectoryScreen` + GoRouter route + navigation entry with search/department filter, displaying only public academic fields.
8. **A9 — Accessibility Pass (`UIUX-03`):**
   - Audit critical screens (Login, Student/Teacher Home, Profile, Routine, Notices, Attendance, Assignments, Resources, Exams, Results, Teacher Directory).
   - Add explicit `Semantics` labels/headers, verify light/dark contrast, verify text scaling (`textScaler: TextScaler.linear(1.5)` / `2.0`) without overflow or clipped actions.
9. **Tests:** Add/update Flutter unit & widget tests for A1–A3, A5–A9.

---

### Stage 4 — Cross-Surface Verification & Security Review

- Run `npm run verify:static`
- Run `npm run verify:backend`
- Run `npm run verify:web`
- Run `npm run verify:mobile`
- Perform security review (auth/RBAC, file magic-bytes & signed URLs, password hashing, Drift isolation, secrets scan)
- Update GSD docs (`STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md`, `PHASE-A-VERIFICATION.md`)
- Commit and push to `origin main`.
