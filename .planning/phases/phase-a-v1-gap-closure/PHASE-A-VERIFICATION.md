# Phase A Verification Report

**Phase:** Phase A — V1 Core Feature Completion & Gap Closure  
**Baseline Commit:** `8795cdccd4b4805606e3f02822d5bf857ec3ca0d`  
**Status:** Complete (9/9 workstreams verified)

## Workstreams Verified

| ID | Workstream | Migration / Backend | Admin Web | Mobile | Verification |
|---|---|---|---|---|---|
| A1 | Assignment Submission Status | `SubmissionStatus` (`LATE_SUBMITTED`, `UNDER_REVIEW`, `RETURNED_FOR_REVISION`), server-side deadline derivation, `reviewSubmission` | N/A | Status badges, teacher review/return actions, student resubmission | Backend E2E + Flutter analyze/test |
| A2 | Notice File Attachments | `Notice` attachment fields, `FileValidationService` magic-byte check, `GET notices/:id/download` with audience isolation | Multipart upload + attachment download button | Notice detail attachment launch | Backend E2E (200/403/415) + Web build |
| A3 | Study Material Download Launch | Existing signed URL endpoint | N/A | `DownloadLauncher` + `url_launcher` in materials & assignments | Flutter unit tests (`phase_a_features_test.dart`) |
| A4 | Admin Student Enrollment Management | `PATCH admin/students/:profileId/enrollment` with hierarchy validation & `AuditLog` | Cascading enrollment form on `/students` | N/A | Admin Web Vitest (`phase4-6-pages.test.tsx`) |
| A5 | Student Exam Schedule & Venue | `Exam.venue`, `GET students/me/exams` (published-only) | Exam date & venue inputs on `/results` | `StudentExamScheduleScreen` + `/student/exams` route | Backend E2E + Flutter widget test |
| A6 | Self-Service Profile Editing | `PATCH auth/me/profile` (phone uniqueness) & `POST auth/me/change-password` (Argon2id + Throttler) | N/A | Phone & password dialogs on `ProfileScreen` | Backend E2E (200/401) + Flutter analyze |
| A7 | Drift Offline Cache Read Fallback | N/A | N/A | User-scoped `AppDatabase` cache (`routine`, `attendance`, `notices`), TTL eviction, network-only fallback | Flutter unit tests (offline, TTL, 401 non-fallback, user isolation) |
| A8 | Schedule Exceptions & Teacher Directory | `RoutineException` model + conflict checks + `GET students/me/teachers` (no email/phone) | Schedule exceptions panel on `/routine` | Exception badges on `RoutineScreen` + `TeacherDirectoryScreen` (`/student/teachers`) | Backend E2E + Admin Web Vitest + Flutter widget test |
| A9 | Accessibility Pass (`UIUX-03`) | N/A | N/A | `Semantics` headers/labels on `SaicSurfaceCard`, `SaicSectionHeader`, `SaicMetricTile`, `StudentExamScheduleScreen`, `TeacherDirectoryScreen`; 1.6x text scaling verified | Flutter widget test (`phase_a_features_test.dart`) |

## Database Migration

- `20261127083358_phase_a_core_gaps`: Additive-only (`CREATE TYPE "RoutineExceptionType"`, `ALTER TYPE "SubmissionStatus" ADD VALUE ...`, `ALTER TABLE "exams" ADD COLUMN "venue"`, `ALTER TABLE "notices" ADD COLUMN ...`, `CREATE TABLE "routine_exceptions"`). Applied cleanly to `saic_campus_dev` and `saic_campus_test`.

## Next Recommended Phase

**Phase B — Notifications & Messaging** (out of scope for Phase A; not started).
