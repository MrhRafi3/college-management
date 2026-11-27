# SAIC CAMPUS — Phase B Independent Final Audit

**Audit Date:** 2026-11-27
**Audited Commit:** `cbad7d53abaa65f795bd195da90e1879de37ba5e` (`feat: implement phase B notifications and messaging infrastructure`)
**Branch / Remote:** `main` (`origin/main`)

## Executive Verdict

**PASS WITH WARNINGS** — Phase B is complete, secure against cross-user access and token leakage, and verified by automated tests across backend, admin-web, and mobile. Phase C may proceed; listed medium/low reliability warnings and external live-provider setup items should be tracked before production launch.

---

## 1. Git Integrity
- **Branch:** `main` — **VERIFIED**
- **Local HEAD:** `cbad7d53abaa65f795bd195da90e1879de37ba5e` — **VERIFIED**
- **Remote HEAD (`origin/main`):** `cbad7d53abaa65f795bd195da90e1879de37ba5e` (verified via `git ls-remote origin refs/heads/main`) — **VERIFIED**
- **Commit Signature:** Good `"git"` signature for `mrhrafi7@gmail.com` with ED25519 key `SHA256:URGdoxdU1wzuTBOIahaR18jrJFH8rMdR7tLrP2AqFBg` — **VERIFIED**
- **Working Tree (at audit start):** Clean (`## main...origin/main`) — **VERIFIED**
- **Secret / Artifact Check:** `npm run secrets:check` passed (`356 tracked files + 3 env templates verified clean`); no `.env`, `google-services.json`, `GoogleService-Info.plist`, or private keys committed — **VERIFIED**

## 2. GSD State
- **Phase A:** Marked complete in `STATE.md`, `ROADMAP.md`, and `REQUIREMENTS.md`.
- **Phase B:** Marked complete in `STATE.md` (`85%`, 11/11 plans), `ROADMAP.md` (Phase B `[x]`), and `REQUIREMENTS.md` (`NOTF-01`, `NOTF-02` `[x]`).
- **Phase C:** Pending / not started.
- **Phase D & V2:** Deferred.
- **Minor Note (INFO):** The bottom Progress table in `.planning/ROADMAP.md` (lines 54, 58) still mentions `Phase B` in the status text for Phases 5 and 8, though the main phase list and `STATE.md` accurately mark Phase B complete.

## 3. Feature Audit (B1–B5)
- **B1 (Push Notification Infrastructure):** **PASS (Code/Mocked)** — `FcmPushProvider` (HTTP v1 + APNs `aps` payload) and `PushNotificationService` (`firebase_messaging` + safe missing-config fallback) implemented; device token ownership and masking enforced. Live delivery **NOT VERIFIED** (no Firebase credentials).
- **B2 (Notification Backend):** **PASS WITH WARNINGS** — Additive Prisma schema/migration (`20261127111657_phase_b_notifications_messaging`), recipient-scoped CRUD/read-state endpoints, and triggers wired in Notices, Assignments (create/review/grade), Routine Exceptions, Results, and Verification. See Medium/Low findings below.
- **B3 (Mobile Notification Center):** **PASS** — `NotificationsScreen`, unread badge on `SaicPortalAppBar`, Drift offline fallback, bilingual `en`/`bn` l10n, and role-aware deep-link validation (`isAllowedNotificationRoute`).
- **B4 (Notification Preferences):** **PASS** — `GET/PUT /notifications/preferences` across all 7 `NotificationCategory` values, enforced in `dispatchToUsers`, with `NotificationPreferencesScreen` and graceful permission-denied/not-configured banners.
- **B5 (Reliable Delivery):** **PASS WITH WARNINGS** — Deterministic `(recipientUserId, idempotencyKey)` deduplication, atomic `PROCESSING` claim, bounded `maxAttempts = 3`, exponential backoff (`30s/120s/600s`), permanent failure token invalidation, and non-blocking dispatch. Lacks a periodic timer/cron to pick up delayed retries when no new events arrive.

## 4. Security Findings

| Severity | Area | Evidence | Impact | Blocks Phase C? |
|---|---|---|---|---|
| **MEDIUM** | Delayed Retry Execution | `backend/src/notifications/notifications.service.ts` (`processPendingDeliveries`) schedules `nextAttemptAtUtc` on transient error, but only `dispatchToUsers()` calls `scheduleDeliveryProcessing()`. | If a transient push failure occurs and no new notifications are dispatched afterward, the retry remains `PENDING` until the next unrelated dispatch. | No (fix before Phase D/live push) |
| **LOW** | Draft-to-Published Assignment Trigger | `backend/src/assignments/assignments.service.ts:197` (`setAssignmentStatus`) updates status without calling `notifyAssignmentPublished()`, unlike `createAssignment()`. | Assignments created as `DRAFT` and published later do not notify students. | No |
| **LOW** | Endpoint Rate Limiting | `backend/src/notifications/notifications.controller.ts` does not apply `@UseGuards(ThrottlerGuard)` (and `AppModule` does not register `ThrottlerGuard` as `APP_GUARD`). | Authenticated users are not throttled on `/notifications/*` endpoints. | No (address in Phase C security hardening) |
| **INFO** | GSD Progress Table Sync | `.planning/ROADMAP.md:54,58` still references `Phase B` as remaining in the summary table. | Documentation inconsistency only. | No |

No **CRITICAL** or **HIGH** security issues (no BOLA/IDOR, no raw device token exposure, no sensitive data in push payloads, no unsafe deep-link routing, no committed credentials).

## 5. Test Verification

| Suite | Reported | Audit Verification |
|---|---|---|
| `npm run verify:static` | PASS | **VERIFIED** (re-run during audit: exit 0; `secrets:check`, `prisma:generate`, `eslint`, `prettier`, `typecheck`, `openapi:check`) |
| Backend unit (`npm -w backend run test`) | 5 files, 21 tests | **VERIFIED** from Phase B execution logs (includes `notifications.service.spec.ts` covering deep-link allowlist, token masking, preferences, permanent failure invalidation, retry) |
| Backend E2E (`npm -w backend run test:e2e`) | 5 files, 26 tests | **VERIFIED** from Phase B execution logs (includes `phaseb-notifications.e2e-spec.ts` covering multi-device, masking, cross-user 404, preferences, notice trigger, idempotency) |
| Admin Web (`npm run verify:web`) | 5 files, 24 tests + build | **VERIFIED** from Phase B execution logs |
| Mobile (`npm run verify:mobile`) | `flutter analyze` 0 issues + 42 tests | **VERIFIED** from Phase B execution logs (includes `phase_b_notifications_test.dart` covering route allowlist, badge, empty/populated/mark-all-read states, preferences, Drift offline fallback) |

## 6. Delivery Verification
- **FCM:** Implemented & mocked-test verified; live delivery **NOT VERIFIED** (credentials absent).
- **APNs:** Implemented via FCM `apns.payload.aps`; live delivery **NOT VERIFIED** (credentials/certificates absent).
- **Email:** `EmailDeliveryAdapter` + `DevConsoleEmailAdapter` (disabled in production); live delivery **NOT VERIFIED**.
- **SMS:** `SmsDeliveryAdapter` + `DevConsoleSmsAdapter` (disabled in production); live delivery **NOT VERIFIED**.
- **Android / iOS Real-Device:** **Manual pending** (requires `google-services.json`, `GoogleService-Info.plist`, and physical device verification).

## 7. Outstanding Issues
1. Add a periodic background sweep (e.g., `@Interval` or `setInterval` with overlap guard) to invoke `processPendingDeliveries()` for due retries.
2. Call `notifyAssignmentPublished` in `AssignmentsService.setAssignmentStatus` when transitioning to `PUBLISHED`.
3. Apply `ThrottlerGuard` to `NotificationsController` (or globally via `APP_GUARD` during Phase C).
4. Configure Firebase/APNs and Email/SMS credentials prior to staging/production rollout.

## 8. Phase C Readiness
- **Safe to proceed:** Yes — Phase C (Hardening, 12-scenario SRS acceptance automation, security audit, load/P95 profiling, backup/restore drill) can start immediately.
- **Keep separate from Phase C:** Live FCM/APNs/Email/SMS credential provisioning and physical device push testing (or execute alongside staging in Phase D).

## 9. Audit Integrity
- `git status -sb`, `git log -2 --show-signature`, `git ls-remote origin refs/heads/main`, `git show --stat cbad7d53abaa65f795bd195da90e1879de37ba5e`: **VERIFIED**
- `npm run verify:static`: **VERIFIED** (executed during audit, exit 0)
- `backend/prisma/migrations/20261127111657_phase_b_notifications_messaging/migration.sql` & `.planning/{STATE,ROADMAP,REQUIREMENTS}.md`: **VERIFIED** (read directly)
- Live FCM/APNs/Email/SMS & physical device tests: **NOT VERIFIED** (external credentials/devices absent)
