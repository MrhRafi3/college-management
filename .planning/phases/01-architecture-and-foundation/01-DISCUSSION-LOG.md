# Phase 1: Architecture and Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-26
**Phase:** 1-architecture-and-foundation
**Areas discussed:** Architectural Defaults (Pre-Specified), Institutional Identity & Mobile Bundle ID, Storage Abstraction & File Security Policy, Security & Verification Config Baseline, Mobile OS Compatibility & CI Scope

---

## Pre-Specified Architectural Defaults

Confirmed directly from the user's Phase 1 kickoff prompt:
1. OpenAPI-first API contracts with generated TypeScript types for Admin Web and properly maintained Dart DTOs for Flutter.
2. PostgreSQL 17 with separate `saic_campus_dev` and `saic_campus_test` databases, managed through root npm scripts.
3. Private local development storage behind an authenticated HMAC-signed download endpoint, with a production-ready storage abstraction.
4. Next.js Admin Web authentication through an HTTP-only secure cookie session proxy with refresh-token rotation handled securely server-side.
5. Root verification scripts and GitHub Actions covering backend lint/test/build, admin-web lint/typecheck/build, and Flutter analyze/test.

---

## Institutional Identity & Mobile Bundle ID

| Option | Description | Selected |
|---|---|---|
| Placeholder org `edu.saic.campus` (Recommended) | Replaceable before store release, Android+iOS only, `Asia/Dhaka`, Private/Proprietary | ✓ |
| `com.mrhrafi3.saiccampus` | Android+iOS only, `Asia/Dhaka`, Private/Proprietary | |
| `edu.saic.campus` + MIT License | Android+iOS only, `Asia/Dhaka`, MIT open-source license | |
| Custom input | Custom bundle ID, domain, timezone, or license | |

**User's choice:** `(Recommended) Placeholder org edu.saic.campus (replaceable before store release), Android+iOS only, Asia/Dhaka, Private/Proprietary`
**Notes:** Avoids inventing official institutional domain/legal terms while allowing clean `flutter create` and future replacement before store/Firebase release.

---

## Storage Abstraction & File Security Policy

| Option | Description | Selected |
|---|---|---|
| S3-compatible + local disk dev, 5m TTL, 5 MB / 25 MB (Recommended) | S3/R2/MinIO interface, local private disk dev, 5-min signed URL TTL, 5 MB IDs / 25 MB resources | ✓ |
| S3-compatible + local disk dev, 60s TTL, 2 MB / 10 MB | Stricter signed URL TTL and smaller upload size limits | |
| GCS / Firebase Storage + local disk dev, 5m TTL, 5 MB / 25 MB | Google Cloud / Firebase Storage target interface | |
| Custom input | Custom storage provider, TTL, and upload caps | |

**User's choice:** `(Recommended) S3-compatible interface (S3/R2/MinIO) + local disk dev, 5-min signed URL TTL, 5 MB IDs / 25 MB resources`
**Notes:** Matches SRS §4.4, §4.5, and §11.3 private file handling requirements without locking to a single S3 vendor.

---

## Security & Verification Config Baseline

| Option | Description | Selected |
|---|---|---|
| Argon2id, 15m / 14d, Admin 8h idle / 24h max, Email + pluggable SMS (Recommended) | Modern hashing, rotating refresh, Admin session timeouts, dev console OTP stubs | ✓ |
| Argon2id, 15m / 7d, single-session Admin, Email OTP only | Shorter refresh TTL and no SMS adapter stub | |
| bcrypt, 15m / 30d, multi-device sessions, Email + SMS | Longer refresh TTL and bcrypt hashing | |
| Custom input | Custom TTLs, hashing, session limits, and OTP policy | |

**User's choice:** `(Recommended) Argon2id, 15m access / 14d rotating refresh, Admin 8h idle/24h max, Email OTP + pluggable SMS adapter (dev console stubs)`
**Notes:** Establishes config contracts cleanly for Phase 1 Admin Web cookie proxy and Phase 2 auth module without fabricating credentials.

---

## Mobile OS Compatibility & CI Scope

| Option | Description | Selected |
|---|---|---|
| Android minSdk 24 + iOS 14.0; ubuntu-latest CI (Recommended) | Backend/admin-web/Flutter analyze & test + Postgres 17 service; iOS build optional/manual | ✓ |
| Android minSdk 23 + iOS 13.0; ubuntu-latest CI | Wider legacy Android/iOS reach | |
| Android minSdk 24 + iOS 15.0; ubuntu-latest + macOS iOS check | Adds macOS GitHub Actions runner for iOS checks | |
| Local verification scripts only | Skip `.github/workflows/ci.yml` in Phase 1 | |

**User's choice:** `(Recommended) Android minSdk 24 (7.0) + iOS 14.0; ubuntu-latest CI (backend/admin-web/Flutter + Postgres 17; iOS build optional/manual)`
**Notes:** Balances budget Android device reach (`minSdk 24`) with lightweight `ubuntu-latest` CI runs.

---

## the agent's Discretion

- Monorepo root npm script names and OpenAPI TypeScript generator choice.
- Prisma initial schema/migration setup for Phase 1 foundation checks.
- Lint/formatting/structured logging package wiring across NestJS, Next.js, and Flutter.

## Deferred Ideas

- Phase 2 academic hierarchy & auth domain models (`ACAD-*`, `AUTH-*`, `VERF-*`).
- Phase 3 official SAIC brand identity and bilingual UI screens (`UIUX-*`, `DASH-*`).
- Phase 7 Diploma vs BSc grading ordinances (`EXAM-*`, `RESL-*`).
- External production credentials (SMTP, SMS, FCM, S3/R2).
