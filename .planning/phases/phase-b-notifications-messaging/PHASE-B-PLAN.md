# Phase B Plan: Notifications & Messaging

**Created:** 2026-11-27
**Baseline:** `236129f0edd72c30e3f9838b0c19e6e3ce9836b2` (Phase A complete)
**Scope:** Strictly bounded to Phase B (NOTF-01, NOTF-02): Push infrastructure (FCM/APNs), Notification backend & outbox/retry, Mobile Notification Center & deep linking, Notification Preferences, and safe Email/SMS adapter alignment.

## Workstreams

1. **B1 — Notification Domain, Schema & Migration**
   - Add `DevicePlatform`, `NotificationCategory`, `NotificationChannel`, `NotificationDeliveryStatus` enums and `DeviceToken`, `NotificationPreference`, `Notification`, `NotificationDelivery` models to `backend/prisma/schema.prisma`.
   - Generate additive migration (`phase_b_notifications_messaging`) and apply to dev & test DBs.
2. **B2 — Device Registration & Provider Integration**
   - Implement `PushProvider` (`FcmHttpV1PushProvider` with APNs payload support + safe `DisabledPushProvider` fallback when credentials absent) and align `EmailProvider`/`SmsProvider` interfaces.
   - Implement `POST /notifications/devices` and `DELETE /notifications/devices/:id` with strict ownership, platform/token validation, and masked token responses.
3. **B3 — Notification Persistence, Idempotency & Retry Pipeline**
   - Implement `NotificationsService` with deterministic `(recipientUserId, idempotencyKey)` deduplication, preference filtering, non-blocking async dispatch, and bounded retry (`maxAttempts = 3`, exponential backoff, permanent failure token invalidation).
   - Wire non-blocking triggers into Notices, Assignments, Routine Exceptions, Verification, and Results.
4. **B4 — User Notification API & Preferences**
   - Implement `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`, `GET /notifications/preferences`, `PUT /notifications/preferences`.
5. **B5 — Mobile Notification Center, Preferences & Deep Linking**
   - Add `NotificationsRepository`, `NotificationsController` (Riverpod), `NotificationsScreen`, `NotificationPreferencesScreen`, `PushNotificationService`, role-aware deep-link validation, unread badge on `SaicPortalAppBar`, and `en`/`bn` l10n.
6. **B6 — Automated Tests, Security Review & Verification**
   - Backend unit + E2E tests, Flutter widget/unit tests, OpenAPI export/check, full `verify:static`, `verify:backend`, `verify:web`, `verify:mobile`, security review, commit & push.
