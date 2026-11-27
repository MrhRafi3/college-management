# Phase B Verification Report

**Date:** 2026-11-27
**Scope:** Phase B — Notifications & Messaging (B1–B6)

## Verification Matrix

| Check | Command | Result | Details |
|---|---|---|---|
| Static checks | `npm run verify:static` | PASS | `secrets:check` (337 tracked files + 3 env templates), `prisma:generate`, `eslint`, `prettier`, `tsc --noEmit`, `openapi:check` |
| Backend unit tests | `npm -w backend run test` | PASS | 5 files, 21 tests (including 4 new `NotificationsService` tests) |
| Backend E2E tests | `npm -w backend run test:e2e` | PASS | 5 files, 26 tests against PostgreSQL 17 `saic_campus_test` (including 2 new Phase B E2E suites) |
| Backend build | `npm -w backend run build` | PASS | NestJS production build succeeded |
| Admin Web | `npm run verify:web` | PASS | 5 files, 24 tests + `next build` |
| Mobile | `npm run verify:mobile` | PASS | `flutter analyze` (0 issues) + `flutter test` (42 tests, including 6 new Phase B tests) |

## Security Review Summary

- **Device token ownership:** `POST /notifications/devices`, `POST /notifications/devices/unregister`, and `DELETE /notifications/devices/:id` require `JwtAuthGuard` and scope all queries/deletes to `actor.id`. Raw tokens are never returned (`tokenPreview` masked).
- **Recipient isolation:** All notification queries, unread counts, and mark-read operations enforce `recipientUserId: actor.id`.
- **Deep-link validation:** Both backend (`isValidDeepLinkRoute`) and mobile (`isAllowedNotificationRoute`) enforce role-scoped route allowlists (`/student/*` vs `/teacher/*`), blocking external URLs and path traversal.
- **Push payload minimization:** Push payloads carry only `{ notificationId, category, deepLinkRoute }` in `data` and non-sensitive summary text.
- **Provider safety:** `FcmPushProvider` and `DevConsoleEmailAdapter`/`DevConsoleSmsAdapter` safely run in disabled/dev-console mode without credentials; no secrets committed.

## External / Manual Items Not Verified Live

- **Live FCM/APNs delivery:** Requires Firebase project service account (`FCM_PROJECT_ID`, `FCM_CLIENT_EMAIL`, `FCM_PRIVATE_KEY`), Android `google-services.json`, and iOS `GoogleService-Info.plist` + APNs key in Firebase Console.
- **Live Email/SMS delivery:** Requires SMTP/SMS provider credentials and approval; currently wired via `EmailDeliveryAdapter`/`SmsDeliveryAdapter` interfaces with safe dev/disabled adapters.
