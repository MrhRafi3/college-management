# Phase 1: Architecture and Foundation - Research

**Researched:** 2026-11-26
**Domain:** Coordinated Monorepo (`npm` workspaces + NestJS 12 + Prisma 7 + PostgreSQL 17 + Next.js 16 BFF + Flutter 3.50.1 / Dart 3.14.0 + GitHub Actions CI)
**Confidence:** MEDIUM-HIGH (Core package versions, compatibility constraints, local host toolchain, and SDK templates verified directly; several ecosystem packages flagged `[SUS]` by `package-legitimacy check` solely due to `<30d` release timestamps and require planner human-verify gate; one D-12 iOS minimum target discrepancy flagged for confirmation)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Use a single `npm` monorepo layout (`backend/`, `admin-web/`, `mobile/`, `docs/`) with root orchestration scripts — **Reversibility:** costly — moving package boundaries or workspace paths later breaks CI workflows, root scripts, and cross-app tooling.
- **D-02:** Adopt OpenAPI-first API contracts exported from NestJS (`@nestjs/swagger` at `/api/v1`) with generated TypeScript types consumed by `admin-web/` and explicitly maintained, contract-aligned Dart DTOs in `mobile/` — **Reversibility:** costly — changing contract generation or envelope schemas later affects every endpoint and client data layer.
- **D-03:** Enforce uniform `/api/v1` JSON response envelopes (`{ success: true, data, message }` / `{ success: false, error: { code, message } }`), global DTO validation pipes, and centralized exception mapping from Phase 1 onward.
- **D-04:** Use PostgreSQL 17 (`postgresql@17` via Homebrew `arm64`, on-demand service) with Prisma ORM, UUID primary keys, and UTC `TIMESTAMPTZ` timestamps — **Reversibility:** one-way — changing ORM, PK format, or timestamp semantics after migrations exist requires schema migration and data backfill.
- **D-05:** Maintain separate `saic_campus_dev` and `saic_campus_test` databases managed through root `npm` scripts (start/stop/bootstrap/migrate/reset helpers targeting `/opt/homebrew/opt/postgresql@17/bin` when on macOS without running a persistent background daemon).
- **D-06:** Keep all `.env` files untracked and provide complete `.env.example` templates across `backend/`, `admin-web/`, and root without storing real credentials or secrets.
- **D-07:** Implement a production-ready `StorageProvider` abstraction targeting an **S3-compatible** object-storage interface (`S3` / `Cloudflare R2` / `MinIO`) backed in local development by private local disk storage (`storage/`, gitignored) — **Reversibility:** costly — changing object key structure or storage interface signatures later requires adapting all upload/download modules and migrating stored pointers.
- **D-08:** Serve private local development downloads exclusively through an authenticated, HMAC-signed download endpoint (never public static file serving) with a **5-minute signed URL TTL**.
- **D-09:** Enforce upload guardrails in Phase 1 storage/config policy: **5 MB max** for College ID uploads and **25 MB max** for assignment submissions and study resources, plus server-side MIME/type validation.
- **D-10:** Next.js Admin Web communicates with NestJS via an **HTTP-only, Secure, SameSite cookie session proxy** (BFF/Route Handler layer) that handles **server-side refresh-token rotation** so browser JavaScript never holds raw access/refresh JWTs — **Reversibility:** costly — altering browser session transport later requires rewriting Admin Web auth middleware, proxy routes, and CSRF/cookie handling.
- **D-11:** Lock Phase 1 security config baseline (prepared for Phase 2 implementation): **Argon2id** password hashing, **15-minute** access tokens, **14-day** rotating/revocable refresh tokens, Admin Web **8-hour idle / 24-hour max** session policy, and **Email OTP + pluggable SMS adapter** (with console/dev stubs in development and zero live credentials).
- **D-12:** Scaffold `mobile/` for **Android and iOS only** (no web/desktop targets) using placeholder org/bundle ID **`edu.saic.campus`** (replaceable before app-store/Firebase release), **Android `minSdk 24` (Android 7.0)** and **iOS `15.0`** minimums (aligned with Flutter `3.50.1` supported iOS floor; updated from initial `14.0` draft per user confirmation), and default institutional timezone **`Asia/Dhaka`** — **Reversibility:** costly — updating package/bundle IDs later touches Gradle, Xcode `pbxproj`, and future push-notification config files.
- **D-13:** Wire Riverpod, GoRouter, Drift local database boundary (strictly prohibiting credentials or unrestricted auth tokens in ordinary Drift tables per SRS §6.2), and secure token storage placeholder cleanly in `mobile/lib/core/` and `mobile/lib/app/`.
- **D-14:** Use **Private / Proprietary** repository headers/metadata (no open-source license assumed without institutional authorization) and `SaicTheme` neutral placeholder tokens pending official SAIC brand assets.
- **D-15:** Provide root `npm` verification scripts and a GitHub Actions workflow (`.github/workflows/ci.yml` on `ubuntu-latest` with a PostgreSQL 17 service container) covering `backend` (lint, unit/e2e tests, build), `admin-web` (lint, typecheck, build), and `mobile` (`flutter analyze` + `flutter test`), leaving macOS iOS `xcodebuild` checks optional/manual.

### the agent's Discretion
- Exact monorepo root script names (`db:start`, `db:stop`, `db:setup`, `openapi:generate`, `verify`, etc.) and workspace wiring details.
- Exact OpenAPI-to-TypeScript generation package (e.g., `openapi-typescript`) and lint/formatter configuration aligned with NestJS, Next.js, and Dart `3.14.0` / Flutter `3.50.1`.
- Exact NestJS structured logger library (e.g., `nestjs-pino` or structured JSON logger) and health-check payload details inside the standard response envelope.

### Deferred Ideas (OUT OF SCOPE)
- Domain tables/endpoints for institution, programs, 17 departments, auth registration/verification, and RBAC guards — Phase 2 (`ACAD-*`, `AUTH-*`, `VERF-*`).
- Official SAIC Institute logo, color scheme, typography, and Bangla/English screens — Phase 3 (`UIUX-*`, `DASH-*`, pending official branding assets).
- Diploma vs BSc academic grading regulations and exam/result publication — Phase 7 (`EXAM-*`, `RESL-*`, pending institutional grading rules).
- Live SMTP, SMS gateway, Firebase/FCM, and production S3/R2 bucket credentials — Staging/Production phases (never stored in repo).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ARCH-01 | "Monorepo structure established (`mobile/`, `backend/`, `admin-web/`, `docs/`) with workspace conventions and `.env.example` templates" [VERIFIED: `.planning/REQUIREMENTS.md:12`] | Root `package.json` npm workspaces (`backend`, `admin-web`), `.env.example` templates at root/`backend/`/`admin-web/`, keg-only Homebrew `postgresql@17` orchestration scripts, and workspace TypeScript isolation (`~6.0.3` backend vs `~5.9.3` admin-web). |
| ARCH-02 | "NestJS modular monolith initialized at `/api/v1` with DTO validation, centralized exception handling, structured logging, and OpenAPI/Swagger docs" [VERIFIED: `.planning/REQUIREMENTS.md:13`] | NestJS 12.6.2 (ESM + Express 5), global prefix `api/v1`, `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), uniform `{ success, data, message }` interceptor & `{ success, error: { code, message } }` exception filter, `nestjs-pino` 5.3.2 JSON logging with redaction & request IDs, and `@nestjs/swagger` 12.1.2 `documentFactory` + `ApiResponseEnvelope` decorator. |
| ARCH-03 | "PostgreSQL 17 + Prisma schema foundation configured with UUID primary keys, UTC timestamps, and migration workflow" [VERIFIED: `.planning/REQUIREMENTS.md:14`] | Pinned Prisma `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`), `prisma.config.ts`, `@prisma/adapter-pg` `PrismaPg` with explicit pool timeouts, `db pull`/`migrate dev`/`migrate reset` scripts targeting `saic_campus_dev` and `saic_campus_test`, UUID PK + `@db.Timestamptz(3)` UTC baseline models. |
| ARCH-04 | "Private object storage abstraction implemented (local private disk adapter for dev, S3-compatible signed/authenticated access contract)" [VERIFIED: `.planning/REQUIREMENTS.md:15`] | `StorageProvider` token/interface (`putObject`, `getSignedReadUrl`, `openReadStream`, `deleteObject`, `headObject`) + `LocalDiskStorageProvider` writing to gitignored `storage/`, HMAC-SHA256 + `crypto.timingSafeEqual` 5-min TTL signed download endpoint, `file-type` magic-byte validation, 5 MB / 25 MB size guardrails, S3 provider readiness (`@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`). |
| ARCH-05 | "Flutter unified mobile app scaffolded with feature-first layout, Riverpod state management, GoRouter navigation, and Drift persistence boundary" [VERIFIED: `.planning/REQUIREMENTS.md:16`] | `flutter create --org edu.saic.campus --platforms=android,ios`, `flutter_riverpod` 3.5.0, `go_router` 18.1.4, `drift` 2.35.4 + `drift_flutter` 0.3.1 (native `sqlite3` 3.x build hooks; no `sqlite3_flutter_libs`), `flutter_secure_storage` 11.2.0 (no `encryptedSharedPreferences`), `SaicTheme` light/dark tokens, `l10n.yaml` without `synthetic-package`, `Asia/Dhaka` config, and non-credential Drift schema boundary. |
| ARCH-06 | "Responsive Next.js Admin Web Portal scaffolded with shared API client types and layout shell" [VERIFIED: `.planning/REQUIREMENTS.md:17`] | Next.js 16.4.6 (`proxy.ts`, React 19.3.1, Tailwind CSS v4.3.5), `openapi-typescript` 7.13.0 + `openapi-fetch` 0.17.0 typed client generated from NestJS `docs/openapi/openapi.json`, responsive App Router admin shell, and BFF Route Handlers (`/api/auth/*`, `/api/proxy/[...path]`) with AES-256-GCM sealed `HttpOnly` cookie session, single-flight refresh rotation, and 8h idle / 24h max policy. |
| ARCH-07 | "Automated CI/local verification scripts configured (formatting, lint/static analysis, unit/integration test runners across backend, admin-web, and mobile)" [VERIFIED: `.planning/REQUIREMENTS.md:18`] | Root orchestration scripts (`verify`, `lint`, `format:check`, `typecheck`, `test`, `openapi:generate`, `db:*`), unified `Vitest` 5.1.2 across `backend/` & `admin-web/`, `flutter analyze` & `flutter test` across `mobile/`, and `.github/workflows/ci.yml` on `ubuntu-latest` with `postgres:17-alpine` + `pg_isready` health check. |
</phase_requirements>

## Project Constraints (from GEMINI.md)

Extracted from [GEMINI.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/GEMINI.md) and global host rules (`/Users/rafi/.gemini/config/plugins/dev-standards/rules/AGENTS.md`):

- **Hardware & Memory Discipline (M1 8 GB RAM):** Prefer native `arm64` tooling; never enable persistent background daemons (`postgresql@17` stays stopped when idle, zero Docker containers, zero Android emulators). Clean up temporary verification artifacts outside the repo. [VERIFIED: `GEMINI.md:13`; `PHASE_00_AUDIT.md:34,43`]
- **Node.js / npm Monorepo:** Use Homebrew Node.js LTS (`v26.13.1`, `npm 11.20.0`). Single monorepo (`mobile/`, `backend/`, `admin-web/`, `docs/`) via `npm` workspaces; no `pnpm`, `yarn`, or `bun`. [VERIFIED: `PHASE_00_AUDIT.md:33,42`; `01-CONTEXT.md:17`]
- **Flutter / Dart SDK:** Use `/Users/rafi/development/flutter` (`3.50.1` stable, Dart `3.14.0`). Target Android and iOS only. [VERIFIED: `PHASE_00_AUDIT.md:29-30`; `01-CONTEXT.md:36`]
- **Database Constraints:** PostgreSQL 17 (`postgresql@17` keg-only at `/opt/homebrew/opt/postgresql@17/bin`), Prisma ORM, UUID primary keys, UTC `TIMESTAMPTZ` storage, explicit FKs/indexes, transactional guards on sensitive workflows. [VERIFIED: `GEMINI.md:13`; `PHASE_00_AUDIT.md:34`; `01-CONTEXT.md:22-23`]
- **Branding Integrity (SRS §10.1):** Never invent official SAIC logos or claim unofficial color palettes are approved; isolate placeholder tokens in `SaicTheme`. [VERIFIED: `GEMINI.md:14`; `docs/SRS.md:1174-1186`]
- **Security & Privacy (SRS §8.10, §11.3):** Never expose Student ID documents or private files via public URLs; never store passwords/credentials/unrestricted tokens in ordinary Drift tables; never commit, log, or echo API keys, tokens, `.env` files, or private SSH keys; server enforces all ownership and RBAC checks. [VERIFIED: `GEMINI.md:16`; `docs/SRS.md:694,1090-1093,1276`]
- **Verification Discipline:** Verify builds, linters, and tests after edits before claiming completion. Never overwrite user Git identity or auto-authenticate `gh` without explicit confirmation. [VERIFIED: `AGENTS.md:20-26`]
- **Release Safety (SRS §13.3):** Production deployments, external billing, production migrations, and store publication require explicit human approval. [VERIFIED: `GEMINI.md:17`; `docs/SRS.md:1383`]

---

## Summary

Research on `2026-11-26` against live registries (`npm` and `pub.dev`), official documentation, and the local Apple Silicon toolchain (`Node v26.13.1`, `npm 11.20.0`, `Flutter 3.50.1`, `Dart 3.14.0`, `PostgreSQL 17.12`) uncovered several critical version jumps and breaking changes relative to older baselines that MUST be locked down before planning Phase 1:

1. **Unpinned `npm install` Landmines (`prisma` and `typescript`):** On npm today, `prisma@latest` resolves to **`8.0.0-rc.36`** (release candidate), whereas stable Prisma 7 (`@prisma/client` and `@prisma/adapter-pg`) is **`7.10.1`**. Likewise, `typescript@latest` is **`7.0.2`**, which breaks peer dependencies in `@nestjs/swagger@12.1.2` (`^5.5.0 || ^6.0.0`), `@nestjs/schematics@12.0.16` (`^6.0.0`), `typescript-eslint@8.74.0` (`<6.1.0`), and `openapi-typescript@7.13.0` (`^5.x`). Pinning `prisma@^7.10.1`, `typescript@~6.0.3` in `backend/`, and `typescript@~5.9.3` in `admin-web/` avoids every `ERESOLVE` failure cleanly using standard npm workspace isolation.
2. **NestJS 12 ESM + Prisma 7 + Express 5:** NestJS `12.6.2` is ESM-first (`"type": "module"`), runs on Express 5 (`path-to-regexp@8.4.2` requiring named wildcards like `*splat` or `{*splat}`), and ships `ConsoleLogger` without key redaction. Pairing NestJS 12 with **`nestjs-pino@5.3.2`** (`pino@10.4.0` + `pino-http@11.0.0`) delivers automatic request-ID correlation and authorization/cookie/password redaction. Prisma 7 removes `url = env(...)` from `schema.prisma` in favor of `prisma.config.ts` and mandatory `@prisma/adapter-pg` (`new PrismaPg({ connectionString, ... })`), where explicit connection pool timeouts must be passed (because raw `pg` defaults `connectionTimeoutMillis` to `0`). Using **Vitest `5.1.2`** + `unplugin-swc` across both `backend/` and `admin-web/` handles NestJS 12 ESM natively without Jest's `--experimental-vm-modules` friction.
3. **Next.js 16 BFF & Flutter 3.50.1 / Dart 3.14.0 Shifts:** Next.js `16.4.6` renames `middleware.ts` to `proxy.ts` (Node.js runtime only) and pairs with Tailwind CSS v4 (`@import "tailwindcss"`). In local HTTP development (`http://localhost:3000`), Safari drops `Secure` cookies, so BFF `HttpOnly` cookies must toggle `secure` based on HTTPS/env while encrypting session state (`accessToken`, `refreshToken`, `sessionStartedAt`, `lastActivityAt`) server-side with `node:crypto` AES-256-GCM and single-flight refresh locking. On Flutter `3.50.1`, `synthetic-package` (`package:flutter_gen`) has been removed, `sqlite3_flutter_libs` is `0.6.0+eol` (replaced by `drift_flutter` + `sqlite3` 3.x native build hooks), `flutter_secure_storage@11.2.0` removed `encryptedSharedPreferences`, and the Flutter `3.50.1` iOS template sets `IPHONEOS_DEPLOYMENT_TARGET = 15.0;` because iOS 14 is now unsupported (`docs.flutter.dev`).

**Primary recommendation:** Scaffold a pinned npm workspace monorepo (`backend/` on NestJS 12 ESM + Prisma 7.10.1 + `nestjs-pino` + Vitest 5; `admin-web/` on Next.js 16.4.6 + `openapi-typescript` 7.13.0 + AES-256-GCM `HttpOnly` BFF proxy; `mobile/` on Flutter 3.50.1 + Riverpod 3.5.0 + GoRouter 18.1.4 + Drift 2.35.4/`drift_flutter` + `flutter_secure_storage` 11.2.0), explicitly resolving the D-12 iOS 14.0 vs Flutter 3.50.1 iOS 15.0 floor and placing one human-verify gate before installing `[SUS]`-flagged npm packages.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Root scripts, PostgreSQL 17 lifecycle, OpenAPI export | Tooling / Workspace Root (`package.json`) | CI (`.github/workflows/ci.yml`) | Coordinates workspace builds, dev/test DB bootstrap, and backend-to-client contract generation without coupling app code. |
| API versioning, DTO validation, response envelopes, error mapping | API / Backend (`backend/` NestJS `/api/v1`) | — | Single source of truth for REST contracts, schema validation, structured JSON logs, and OpenAPI spec generation. |
| Relational persistence, UUID PKs, UTC `TIMESTAMPTZ`, migrations | Database / Storage (`PostgreSQL 17` + Prisma 7) | API / Backend (`PrismaService`) | Enforces relational integrity, UTC semantics, and distinct `saic_campus_dev` / `saic_campus_test` isolation. |
| Private file writes, MIME/size checks, 5-min HMAC signed reads | API / Backend (`StorageModule`) | Database / Storage (`storage/` local disk or S3/R2) | Prevents direct disk/bucket exposure; backend owns authorization, magic-byte inspection, and signed URL generation/verification. |
| Admin browser session custody, CSRF Origin check, refresh rotation | Frontend Server (`admin-web/` Next.js Route Handlers & `proxy.ts`) | API / Backend (`POST /api/v1/auth/refresh`) | Keeps raw access/refresh JWTs out of browser JS via AES-256-GCM sealed `HttpOnly` cookies; `proxy.ts` does optimistic routing only. |
| Admin portal UI, typed API calls, state | Browser / Client (`admin-web/` React 19 Client/Server UI) | Frontend Server (BFF `/api/proxy/*`) | Consumes `openapi-fetch` typed wrappers pointing exclusively to Next.js BFF routes, never holding raw tokens. |
| Mobile UI, navigation shell, non-sensitive local cache, secure token boundary | Mobile Client (`mobile/` Flutter App) | API / Backend (`/api/v1`) | Riverpod + GoRouter drive role-aware UI; Drift holds non-credential academic cache only; `flutter_secure_storage` isolates tokens in Keychain/Keystore. |

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard | Provenance |
|---------|---------|---------|--------------|------------|
| `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express` | `^12.6.2` | Modular monolith HTTP API (Express 5) | Official NestJS v12 release; ESM-first, Node `>=20` (`v26.13.1` ready) | `[CITED: docs.nestjs.com]` / `[SUS: too-new]` |
| `@nestjs/swagger` | `^12.1.2` | OpenAPI 3.0/3.1 generation from DTOs/decorators | Native NestJS spec emitter; supports `documentFactory` and generic `allOf` wrappers | `[CITED: docs.nestjs.com]` / `[SUS: too-new]` |
| `@nestjs/config` | `^12.1.1` | Environment loading & validation hook | Standard NestJS config module (bundles `dotenv` 18) | `[CITED: docs.nestjs.com]` / `[SUS: too-new]` |
| `@nestjs/throttler` | `^6.8.0` | Endpoint rate limiting foundation | Official NestJS rate limiter ready for Phase 2 auth hardening | `[CITED: docs.nestjs.com]` / `[SUS: too-new]` |
| `prisma` (devDep) / `@prisma/client` / `@prisma/adapter-pg` / `pg` | `~7.10.1` / `^7.10.1` / `^7.10.1` / `^8.23.1` | PostgreSQL 17 ORM, migrations, and driver adapter | **Must pin `prisma@~7.10.1`** (`latest` is `8.0.0-rc.36`). Prisma 7 mandates `prisma.config.ts` and `@prisma/adapter-pg` | `[VERIFIED: npm registry]` (`@prisma/client`, `@prisma/adapter-pg`, `pg`); `prisma` `[SUS: too-new]` |
| `class-validator` / `class-transformer` / `reflect-metadata` / `rxjs` | `^0.15.1` / `^0.5.1` / `^0.2.2` / `^7.8.2` | Global DTO validation pipe & DI metadata | Standard NestJS validation stack | `[VERIFIED: npm registry]` |
| `nestjs-pino`, `pino`, `pino-http` | `^5.3.2`, `^10.4.0`, `^11.0.0` | Structured JSON logging, request correlation & redaction | Native NestJS `ConsoleLogger` lacks `redact`; `nestjs-pino@5.3.2` supports NestJS 12 + Express 5 + redaction | `[VERIFIED: npm registry]` (`pino`, `pino-http`); `nestjs-pino` `[SUS: too-new]` |
| `next`, `react`, `react-dom` | `^16.4.6`, `^19.3.1`, `^19.3.1` | Admin Web App Router shell & BFF Route Handlers | Latest stable Next.js 16 (`proxy.ts`, Node 26 compatible) | `[VERIFIED: npm registry]` (`react`, `react-dom`); `next` `[SUS: too-new]` |
| `openapi-typescript` / `openapi-fetch` | `^7.13.0` / `^0.17.0` | OpenAPI-to-TS typegen & zero-overhead typed client | Preserves exact `/api/v1` paths & envelopes; `typescript: ^5.x` peer in `admin-web/` | `[VERIFIED: npm registry]` |
| `flutter_riverpod` | `^3.5.0` | Mobile state management & DI | Riverpod 3 unified `Ref`, `ref.mounted`, async lifecycle safety | `[CITED: riverpod.dev / pub.dev]` |
| `go_router` | `^18.1.4` | Declarative mobile routing & auth/role guards | Official `flutter.dev` router with `ShellRoute`/`StatefulShellRoute` & `refreshListenable` | `[CITED: pub.dev]` |
| `drift`, `drift_flutter` | `^2.35.4`, `^0.3.1` | Type-safe SQLite local persistence (non-secret cache) | Uses `sqlite3` `3.x` Native Assets build hooks automatically (replaces EOL `sqlite3_flutter_libs`) | `[CITED: drift.simonbinder.eu / pub.dev]` |
| `flutter_secure_storage` | `^11.2.0` | Keychain / Android Keystore token boundary | Uses native RSA-OAEP + AES-GCM (deprecated `EncryptedSharedPreferences` removed) | `[CITED: pub.dev]` |
| `dio` | `^5.11.1` | Mobile HTTP client with interceptor pipeline | Standard interceptor-based auth/retry/timeout client | `[CITED: pub.dev]` |

### Supporting

| Library | Version | Purpose | When to Use | Provenance |
|---------|---------|---------|-------------|------------|
| `@node-rs/argon2` | `^2.2.2` | Argon2id password hashing helper & config verification | Prefer over `argon2` C-addon: Rust `napi-rs` prebuilts (`darwin-arm64` + `linux-x64`), zero `node-gyp`, OWASP defaults | `[VERIFIED: npm registry]` |
| `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` | `^3.1178.0` | Production S3 / Cloudflare R2 / MinIO `StorageProvider` | Wire concrete `S3StorageProvider` behind `StorageProvider` interface; activates via env config (`STORAGE_DRIVER=s3`) | `[CITED: docs.aws.amazon.com]` / `[SUS: too-new]` |
| `file-type` | `^22.3.0` | Magic-byte MIME inspection for uploaded files | Always inspect buffer magic bytes server-side (never trust `file.mimetype` or extension alone); ESM-native | `[CITED: github.com/sindresorhus/file-type]` / `[SUS: too-new]` |
| `multer`, `@types/multer` | `^2.5.0`, `^2.3.0` | Multipart upload parsing (bundled via `@nestjs/platform-express`) | Use `memoryStorage()` with strict `limits.fileSize` (25 MB hard ceiling, 5 MB College ID policy) | `[VERIFIED: npm registry]` |
| `helmet`, `swagger-ui-express` | `^8.3.0`, `^5.0.1` | HTTP security headers & Swagger UI rendering | Required for hardened NestJS Express 5 API + Swagger UI at `/api/v1/docs` | `[VERIFIED: npm registry]` |
| `zod` | `^4.6.7` | Strict startup env validation (backend + admin-web) | Fail fast on missing `DATABASE_URL`, `STORAGE_SIGNING_SECRET`, `SESSION_SECRET` | `[VERIFIED: npm registry]` |
| `tsx` | `^4.23.15` | Run standalone TS scripts (`openapi-export.ts`) | Fast Node 26 ESM/TS script runner without full Nest CLI build | `[VERIFIED: npm registry]` |
| `tailwindcss`, `@tailwindcss/postcss`, `lucide-react` | `^4.3.5`, `^4.3.5`, `^1.81.0` | Admin Web CSS-first styling & icons | Responsive desktop/laptop/tablet Admin shell | `[CITED: tailwindcss.com / lucide.dev]` / `[SUS: too-new]` |
| `vitest`, `unplugin-swc`, `@swc/core`, `@vitest/coverage-v8`, `vite-tsconfig-paths`, `vitest-mock-extended`, `supertest`, `@types/supertest` | `^5.1.2`, `^2.0.0`, latest, `^5.1.2`, `^6.1.1`, `^6.0.1`, `^7.3.2`, `^7.2.1` | Unified unit + HTTP integration test runner (`backend/` + `admin-web/`) | Handles NestJS 12 native ESM + `emitDecoratorMetadata` cleanly without `--experimental-vm-modules` | `[VERIFIED: npm registry]` (`unplugin-swc`, `vite-tsconfig-paths`, `@types/supertest`); others `[SUS: too-new]` |
| `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@vitejs/plugin-react`, `jsdom` | `^16.3.3`, latest, latest, `^6.3.0`, `^31.0.1` | Admin Web React 19 component/hook testing | Tests layout, forms, BFF client helpers | `[VERIFIED: npm registry]` (`@testing-library/react`, `@testing-library/dom`); others `[SUS: too-new]` |
| `typescript` (`backend/` / `admin-web/`), `@types/node`, `@types/express` | `~6.0.3` (`backend`), `~5.9.3` (`admin-web`), `^26.6.11`, `^5.0.6` | Type checking across workspaces | **Do NOT use TS `7.0.2`**; split `~6.0.3` (`backend`) and `~5.9.3` (`admin-web`) satisfies both `@nestjs/schematics` (`^6.0.0`) and `openapi-typescript` (`^5.x`) | `[VERIFIED: npm registry]` (`typescript`, `@types/express`); `@types/node` `[SUS: too-new]` |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-config-next`, `eslint-config-prettier`, `prettier` | `^10.15.0`, `^10.0.1`, `^8.74.0`, `^16.4.6`, `^10.1.8`, `^3.10.1` | Unified ESLint 10 flat config + Prettier formatting | Compatible across `backend/` and `admin-web/` (`eslint >=9.0.0`) | `[VERIFIED: npm registry]` (`@eslint/js`, `eslint-config-prettier`); others `[SUS: too-new]` |
| `flutter_localizations` (SDK), `intl`, `flutter_lints`, `drift_dev`, `build_runner`, `riverpod_annotation`, `riverpod_generator` | SDK, `^0.20.3`, `^6.0.0`, `^2.35.3`, `^2.17.1`, `^4.0.8`, `^4.0.10` | Flutter localization plumbing, lints, Drift/Riverpod codegen | Ready for Phase 3 `bn`/`en` ARB wiring; Drift codegen compiles typed DAOs/tables | `[CITED: pub.dev / docs.flutter.dev]` |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `nestjs-pino` (`5.3.2`) | NestJS built-in `ConsoleLogger({ json: true })` | Built-in `ConsoleLogger` (`@nestjs/common`) supports `json`, `compact`, `logLevels`, `colors`, `prefix`, `timestamp`, **but has no `redact` option** and no automatic HTTP request/response correlation ID middleware (`pino-http`). Use `nestjs-pino` in Phase 1 so sensitive headers/tokens are scrubbed by default. |
| `Vitest` (`5.1.2`) + `unplugin-swc` in `backend/` | `Jest` (`30.5.2`) + `ts-jest` (`29.4.15`) | NestJS 12 is ESM-first (`"type": "module"`) and depends on pure-ESM `file-type@22.3.0`; Jest requires `--experimental-vm-modules` and `.js` mapper workarounds, whereas Vitest runs ESM natively and unifies test tooling with `admin-web/`. |
| `@node-rs/argon2` (`2.2.2`) | `argon2` (`0.45.2`) | Both ship `darwin-arm64` prebuilts; `@node-rs/argon2` avoids `node-gyp` C++ fallback risk (~500 KB vs 3+ MB) and passed `package-legitimacy` `OK`. |
| `drift_flutter` (`0.3.1`) | `drift` + `sqlite3_flutter_libs` | `sqlite3_flutter_libs` is **`0.6.0+eol`** ("Not used anymore, update to version 3.x of package:sqlite3 instead"); `drift_flutter` pulls `sqlite3` `3.x` native build hooks cleanly. |
| AES-256-GCM sealed `HttpOnly` cookie in Next.js BFF | Redis/DB session store | Zero Redis / zero Docker constraint in local dev (`01-CONTEXT.md`, `PHASE_00_AUDIT.md`) and Admin Web does not connect directly to PostgreSQL (SRS §6.1). AES-256-GCM sealed cookie keeps tokens encrypted server-side while remaining under 1.5 KB (`< 4096` byte cookie cap). |

**Installation:**
```bash
# 1. Root workspace dev tooling (ESLint 10 + Prettier)
npm install -D eslint@^10.15.0 @eslint/js@^10.0.1 typescript-eslint@^8.74.0 eslint-config-prettier@^10.1.8 prettier@^3.10.1

# 2. Backend workspace (backend/)
npm install -w backend @nestjs/core@^12.6.2 @nestjs/common@^12.6.2 @nestjs/platform-express@^12.6.2 @nestjs/config@^12.1.1 @nestjs/swagger@^12.1.2 @nestjs/throttler@^6.8.0 @prisma/client@^7.10.1 @prisma/adapter-pg@^7.10.1 pg@^8.23.1 class-validator@^0.15.1 class-transformer@^0.5.1 reflect-metadata@^0.2.2 rxjs@^7.8.2 nestjs-pino@^5.3.2 pino@^10.4.0 pino-http@^11.0.0 @node-rs/argon2@^2.2.2 @aws-sdk/client-s3@^3.1178.0 @aws-sdk/s3-request-presigner@^3.1178.0 file-type@^22.3.0 helmet@^8.3.0 swagger-ui-express@^5.0.1 zod@^4.6.7 dotenv@^18.0.10
npm install -w backend -D prisma@~7.10.1 typescript@~6.0.3 @nestjs/cli@^12.0.15 @nestjs/testing@^12.6.2 @types/node@^26.6.11 @types/express@^5.0.6 @types/pg@^8.23.1 @types/multer@^2.3.0 @types/supertest@^7.2.1 pino-pretty@^13.2.0 tsx@^4.23.15 vitest@^5.1.2 @vitest/coverage-v8@^5.1.2 vite@^8.3.8 unplugin-swc@^2.0.0 @swc/core vite-tsconfig-paths@^6.1.1 vitest-mock-extended@^6.0.1 supertest@^7.3.2

# 3. Admin Web workspace (admin-web/)
npm install -w admin-web next@^16.4.6 react@^19.3.1 react-dom@^19.3.1 openapi-fetch@^0.17.0 lucide-react@^1.81.0 zod@^4.6.7
npm install -w admin-web -D typescript@~5.9.3 @types/node@^26.6.11 @types/react@^19.3.3 @types/react-dom@^19.3.0 eslint-config-next@^16.4.6 tailwindcss@^4.3.5 @tailwindcss/postcss@^4.3.5 openapi-typescript@^7.13.0 vitest@^5.1.2 @vitejs/plugin-react@^6.3.0 jsdom@^31.0.1 @testing-library/react@^16.3.3 @testing-library/dom @testing-library/jest-dom vite-tsconfig-paths@^6.1.1

# 4. Mobile workspace (mobile/ — run inside mobile/ after `flutter create --org edu.saic.campus --platforms=android,ios .`)
flutter pub add flutter_riverpod:^3.5.0 riverpod_annotation:^4.0.8 go_router:^18.1.4 drift:^2.35.4 drift_flutter:^0.3.1 flutter_secure_storage:^11.2.0 dio:^5.11.1 intl:^0.20.3
flutter pub add --dev flutter_lints:^6.0.0 drift_dev:^2.35.3 riverpod_generator:^4.0.10 build_runner:^2.17.1
```

**Version verification:** All npm versions above were verified via `npm view <pkg> version` and `npm view <pkg> peerDependencies` on `2026-11-26`; all Dart/Flutter versions were verified via `flutter_dart-mcp-server` `pub_dev_search` on `2026-11-26`.

---

## Package Legitimacy Audit

> Audited on `2026-11-26` via `gsd_run query package-legitimacy check --ecosystem npm` and `npm view <pkg> scripts.postinstall time.created time.modified`.
> **Important calibration note:** The `package-legitimacy` heuristic assigns `SUS` (`reasons: ["too-new"]`) whenever the **most recent patch/minor version** (`publishedAt`) is within 30 days of `2026-11-26` — flagging active upstream packages like `next`, `eslint`, `vitest`, `@nestjs/core`, and `tailwindcss` even though all were created between 2011 and 2023 and carry 2.3M–664M weekly downloads. All `SUS` packages are retained with inline warnings per protocol and **must be gated behind a single consolidated `checkpoint:human-verify` before `npm install`**. Also note **`prisma@8.0.0-rc.36`** is `latest` on npm today (`2026-11-26`), so `prisma` MUST be pinned to `~7.10.1` (dist-tag `prev`) to match `@prisma/client@7.10.1` (`OK`).

| Package | Registry | Created / Last Published | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|--------------------------|-----------|-------------|---------|-------------|
| `@prisma/client` | npm | 2026-10-15 (`7.10.1`) | 23.6M/wk | github.com/prisma/orm | `[OK]` | Approved |
| `@prisma/adapter-pg` | npm | 2026-10-15 (`7.10.1`) | 10.0M/wk | github.com/prisma/orm | `[OK]` | Approved |
| `pg` / `@types/pg` | npm | 2026-09-30 / 2026-08-17 | 103.7M / 102.3M/wk | github.com/brianc/node-postgres | `[OK]` | Approved |
| `class-validator` / `class-transformer` | npm | 2026-02-26 / 2021-11-22 | 18.0M / 18.1M/wk | github.com/typestack/class-* | `[OK]` | Approved |
| `reflect-metadata` / `rxjs` | npm | 2024-03-29 / 2025-02-22 | 67.9M / 146.5M/wk | github.com/rbuckton, reactivex | `[OK]` | Approved |
| `@node-rs/argon2` | npm | 2021-12-29 / 2026-10-06 | 3.19M/wk | github.com/napi-rs/node-rs | `[OK]` | Approved |
| `pino` / `pino-http` / `pino-pretty` | npm | 2026-10-02 / 2025-10-04 / 2026-10-04 | 80.5M / 9.7M / 36.5M/wk | github.com/pinojs/pino* | `[OK]` | Approved |
| `multer` / `@types/multer` | npm | 2026-10-22 / 2026-09-28 | 31.1M / 14.2M/wk | github.com/expressjs/multer | `[OK]` | Approved |
| `react` / `react-dom` | npm | 2026-10-14 | 272.8M / 254.0M/wk | github.com/react/react | `[OK]` | Approved |
| `openapi-typescript` / `openapi-fetch` | npm | 2026-02-11 | 18.1M / 18.5M/wk | github.com/openapi-ts/openapi-typescript | `[OK]` | Approved |
| `typescript` (`~5.9.3`, `~6.0.3`) | npm | 2026-07-08 | 447.8M/wk | github.com/microsoft/TypeScript | `[OK]` | Approved (pin `<7.0`) |
| `@eslint/js` / `eslint-config-prettier` | npm | 2026-02-06 / 2025-07-18 | 179.9M / 68.6M/wk | github.com/eslint, prettier | `[OK]` | Approved |
| `jest` / `ts-jest` | npm | 2026-09-18 / 2026-10-15 | 63.0M / 34.2M/wk | github.com/jestjs, kulshekhar | `[OK]` | Approved (not chosen; Vitest preferred) |
| `zod` / `tsx` / `helmet` / `swagger-ui-express` | npm | 2026-05..2026-10 | 462.8M / 143.1M / 23.3M / 5.8M/wk | colinhacks, privatenumber, helmetjs, scottie1984 | `[OK]` | Approved |
| `@types/express` / `@types/supertest` | npm | 2025-12-01 / 2026-07-14 | 93.1M / 22.8M/wk | DefinitelyTyped | `[OK]` | Approved |
| `@testing-library/react` / `@testing-library/dom` | npm | 2026-08-27 / 2026-09-13 | 98.8M / 123.0M/wk | testing-library | `[OK]` | Approved |
| `vite-tsconfig-paths` / `unplugin-swc` | npm | 2026-02-11 / 2026-09-21 | 27.0M / 4.35M/wk | aleclarson, unplugin | `[OK]` | Approved |
| `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/testing`, `@nestjs/config`, `@nestjs/throttler`, `@nestjs/cli` | npm | Created 2017 / Mod 2026-11-06..25 | 6.7M–25.7M/wk | github.com/nestjs/* | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `@nestjs/swagger` | npm | Created 2017-10 / Mod 2026-11-13 | N/A (`unknown-downloads`) | github.com/nestjs/swagger | `[SUS]` (`too-new`, `unknown-downloads`) | Flagged — planner adds checkpoint before install |
| `prisma` (pin `~7.10.1`) | npm | Created 2016-06 / Mod 2026-11-26 (`8.0.0-rc.36` on `latest`) | 25.3M/wk | github.com/prisma/prisma-cli | `[SUS]` (`too-new`) | Flagged — pin `~7.10.1` + checkpoint |
| `nestjs-pino` | npm | Mod 2026-11-17 | 4.83M/wk | github.com/iamolegga/nestjs-pino | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner` | npm | Mod 2026-11-25 | 77.1M / 38.3M/wk | github.com/aws/aws-sdk-js-v3 | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `file-type` | npm | Mod 2026-10-29 | 81.3M/wk | github.com/sindresorhus/file-type | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `next`, `eslint-config-next` | npm | Created 2011-07 / Mod 2026-11-09..26 | 94.7M / 47.7M/wk | github.com/vercel/next.js | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `tailwindcss`, `@tailwindcss/postcss`, `lucide-react` | npm | Mod 2026-11-06..26 | 187.6M / 59.3M / 139.5M/wk | tailwindlabs, lucide-icons | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `eslint`, `typescript-eslint`, `prettier`, `@types/node` | npm | Created 2013+ / Mod 2026-11-12..26 | 118.5M–664.6M/wk | eslint, typescript-eslint, prettier, DefinitelyTyped | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `vitest`, `vite`, `supertest`, `vitest-mock-extended`, `dotenv`, `jsdom`, `@vitejs/plugin-react`, `@testing-library/jest-dom` | npm | Created 2012–2021 / Mod 2026-11-07..25 | 2.4M–285.9M/wk | vitest-dev, vitejs, ladjs, eratio08, motdotla, jsdom, testing-library | `[SUS]` (`too-new`) | Flagged — planner adds checkpoint before install |
| `@swc/core` | npm | Mod 2026-11-05 | 60.7M/wk | github.com/swc-project/swc | `[SUS]` (`too-new`, `postinstall: node postinstall.js`) | Flagged — inspect postinstall + checkpoint |
| `argon2`, `oxlint`, `rimraf` | npm | Mod 2026-11 | 3.6M–211.7M/wk | ranisalt, oxc-project, isaacs | `[SUS]` (`too-new`) | Not selected (replaced by `@node-rs/argon2`, `eslint`, native `fs.rm`) |

**Packages removed due to `[SLOP]` verdict:** None (`0` SLOP verdicts; `vitest-tsconfig-paths` returned stale 2022 v3.4.1 so `vite-tsconfig-paths@6.1.1` (`[OK]`) is used instead).
**Packages flagged as suspicious `[SUS]`:**
- `@nestjs/core` [WARNING: flagged as suspicious — verify before using.]
- `@nestjs/common` [WARNING: flagged as suspicious — verify before using.]
- `@nestjs/platform-express` [WARNING: flagged as suspicious — verify before using.]
- `@nestjs/config` [WARNING: flagged as suspicious — verify before using.]
- `@nestjs/swagger` [WARNING: flagged as suspicious — verify before using.]
- `@nestjs/throttler` [WARNING: flagged as suspicious — verify before using.]
- `@nestjs/testing` [WARNING: flagged as suspicious — verify before using.]
- `@nestjs/cli` [WARNING: flagged as suspicious — verify before using.]
- `prisma` [WARNING: flagged as suspicious — verify before using.]
- `nestjs-pino` [WARNING: flagged as suspicious — verify before using.]
- `@aws-sdk/client-s3` [WARNING: flagged as suspicious — verify before using.]
- `@aws-sdk/s3-request-presigner` [WARNING: flagged as suspicious — verify before using.]
- `file-type` [WARNING: flagged as suspicious — verify before using.]
- `next` [WARNING: flagged as suspicious — verify before using.]
- `eslint-config-next` [WARNING: flagged as suspicious — verify before using.]
- `tailwindcss` [WARNING: flagged as suspicious — verify before using.]
- `@tailwindcss/postcss` [WARNING: flagged as suspicious — verify before using.]
- `lucide-react` [WARNING: flagged as suspicious — verify before using.]
- `eslint` [WARNING: flagged as suspicious — verify before using.]
- `typescript-eslint` [WARNING: flagged as suspicious — verify before using.]
- `prettier` [WARNING: flagged as suspicious — verify before using.]
- `@types/node` [WARNING: flagged as suspicious — verify before using.]
- `vitest` [WARNING: flagged as suspicious — verify before using.]
- `vite` [WARNING: flagged as suspicious — verify before using.]
- `supertest` [WARNING: flagged as suspicious — verify before using.]
- `vitest-mock-extended` [WARNING: flagged as suspicious — verify before using.]
- `dotenv` [WARNING: flagged as suspicious — verify before using.]
- `jsdom` [WARNING: flagged as suspicious — verify before using.]
- `@vitejs/plugin-react` [WARNING: flagged as suspicious — verify before using.]
- `@testing-library/jest-dom` [WARNING: flagged as suspicious — verify before using.]
- `@swc/core` [WARNING: flagged as suspicious — verify before using.] (also carries `postinstall: node postinstall.js` — binary optional binding fallback)

*(Flutter/Dart packages verified on `pub.dev` via `pub_dev_search` because `gsd-tools query package-legitimacy check` covers `npm`, `pypi`, and `crates`: `flutter_riverpod@3.5.0` [140/160 pubPoints, 4.49M downloads, `dash-overflow.net`], `riverpod_annotation@4.0.8` [130/160, 1.49M], `riverpod_generator@4.0.10` [130/160, 1.19M], `go_router@18.1.4` [150/160, 5.67M, `flutter.dev`], `drift@2.35.4` [160/160, 2.07M, `simonbinder.eu`], `drift_flutter@0.3.1` [160/160, 661K, `simonbinder.eu`], `drift_dev@2.35.3` [130/160, 1.60M, `simonbinder.eu`], `sqlite3@3.9.2` [150/160, 3.89M, `simonbinder.eu`], `flutter_secure_storage@11.2.0` [160/160, 6.53M, `steenbakker.dev`], `dio@5.11.1` [160/160, 5.49M, `flutter.cn`], `intl@0.20.3` [160/160, 14.1M, `dart.dev`], `flutter_lints@6.0.0` [160/160, 11.8M, `flutter.dev`], `build_runner@2.17.1` [160/160, 7.63M, `tools.dart.dev`].)*

---

## Architecture Patterns

### System Architecture Diagram

```text
+-----------------------------------+        +------------------------------------------+
|  Flutter Mobile App (mobile/)     |        |  Admin Web Browser (admin-web UI)        |
|  - Riverpod 3.5.0 + GoRouter 18.1 |        |  - Next.js 16 App Router + Tailwind v4   |
|  - Drift 2.35 (non-secret cache)  |        |  - ZERO raw JWTs in JS / localStorage    |
|  - flutter_secure_storage (tokens)|        +--------------------+---------------------+
+-----------------+-----------------+                             |
                  |                                               | Same-Origin Cookie
                  | HTTPS JSON + Bearer JWT                       | (HttpOnly, SameSite=Lax,
                  | + Contract-Aligned Dart DTOs                  |  AES-256-GCM Sealed Session)
                  |                                               v
                  |                             +---------------------------------------+
                  |                             |  Next.js 16 BFF Layer (admin-web/)    |
                  |                             |  - proxy.ts (optimistic route gate)   |
                  |                             |  - /api/auth/* & /api/proxy/[...path] |
                  |                             |  - Single-flight refresh rotation     |
                  |                             |  - 8h idle / 24h max + Origin CSRF    |
                  |                             +-----------------+---------------------+
                  |                                               |
                  |                                               | Authorization: Bearer <jwt>
                  |                                               | + x-request-id
                  +-----------------------+-----------------------+
                                          |
                                          v
                  +---------------------------------------------------------------+
                  |  NestJS 12 Modular Monolith (backend/, /api/v1)               |
                  |  - Global ValidationPipe (whitelist, forbidNonWhitelisted)    |
                  |  - UniformEnvelopeInterceptor + GlobalExceptionFilter         |
                  |  - nestjs-pino JSON logger (redaction + reqId)                |
                  |  - @nestjs/swagger -> docs/openapi/openapi.json               |
                  +-------+-------------------------------+-----------------------+
                          |                               |
          PrismaPg Pool   |                               | StorageProvider Interface
          (UUID + UTC)    v                               v (5MB ID / 25MB Resource)
                  +-------------------+       +-----------------------------------+
                  |  PostgreSQL 17    |       |  LocalDiskStorageProvider (dev)   |
                  |  - saic_campus_dev|       |  -> storage/ (gitignored)         |
                  |  - saic_campus_   |       |  -> GET /api/v1/storage/download  |
                  |    test           |       |     (HMAC-SHA256, 5-min TTL)      |
                  +-------------------+       |  S3StorageProvider (prod-ready)   |
                                              +-----------------------------------+

OpenAPI-First Contract Flow:
  backend/src/** DTOs (@nestjs/swagger)
     --[npm run openapi:generate (no DB required)]--> docs/openapi/openapi.json
     --[openapi-typescript]--> admin-web/src/types/api.d.ts (openapi-fetch)
     --[contract diff check]--> mobile/lib/core/network/dto/*.dart
```

### Recommended Project Structure

```text
SAIC CAMPUS/
├── package.json                        # Root npm workspaces ["backend", "admin-web"] + orchestration scripts
├── eslint.config.mjs                   # Shared ESLint 10 flat config baseline
├── .prettierrc.json                    # Shared Prettier formatting rules
├── .env.example                        # Root DB helper & monorepo env documentation
├── .github/
│   └── workflows/
│       └── ci.yml                      # ubuntu-latest + postgres:17-alpine + backend + admin-web + mobile
├── scripts/
│   ├── db.mjs                          # Cross-platform / Homebrew postgresql@17 start/stop/setup/reset helper
│   └── verify-clean-secrets.mjs        # Guard against committed .env or real keys
├── docs/
│   ├── SRS.md
│   ├── PHASE_00_AUDIT.md
│   └── openapi/
│       └── openapi.json                # Committed generated OpenAPI contract snapshot
├── storage/                            # Gitignored local private disk root (dev only)
├── backend/
│   ├── package.json                    # "type": "module", NestJS 12 ESM + Prisma 7.10.1 + Vitest 5
│   ├── .env.example
│   ├── prisma.config.ts                # Prisma 7 CLI config (env DATABASE_URL)
│   ├── prisma/
│   │   ├── schema.prisma               # generator provider="prisma-client", output="../src/generated/prisma"
│   │   └── migrations/
│   ├── nest-cli.json
│   ├── tsconfig.json                   # module: "NodeNext", moduleResolution: "NodeNext", typescript ~6.0.3
│   ├── tsconfig.build.json
│   ├── vitest.config.ts                # Unit tests (unplugin-swc + vite-tsconfig-paths)
│   ├── vitest.config.e2e.ts            # Integration/E2E tests against saic_campus_test
│   ├── src/
│   │   ├── main.ts                     # Global prefix /api/v1, Helmet, ValidationPipe, Swagger UI, Pino
│   │   ├── app.module.ts
│   │   ├── openapi-export.ts           # Emits docs/openapi/openapi.json without requiring live DB
│   │   ├── config/                     # Zod 4 env validation + typed security/storage/session config
│   │   ├── prisma/                     # Global PrismaModule + PrismaService (PrismaPg adapter)
│   │   ├── common/                     # Envelope interceptor, global exception filter, DTO wrappers, decorators
│   │   ├── health/                     # GET /api/v1/health (app + DB readiness probe)
│   │   └── storage/                    # StorageProvider interface, LocalDiskStorageProvider, S3StorageProvider stub/impl, HMAC download controller
│   └── test/
│       └── health.e2e-spec.ts
├── admin-web/
│   ├── package.json                    # Next.js 16.4.6 + React 19 + typescript ~5.9.3 + Vitest 5
│   ├── .env.example
│   ├── next.config.ts                  # Security headers (CSP, X-Frame-Options, Referrer-Policy)
│   ├── tsconfig.json                   # typescript ~5.9.3 (satisfies openapi-typescript ^5.x)
│   ├── vitest.config.mts               # jsdom + @vitejs/plugin-react + vite-tsconfig-paths
│   └── src/
│       ├── proxy.ts                    # Next.js 16 optimistic session gate (Node.js runtime)
│       ├── app/
│       │   ├── layout.tsx              # Neutral SaicAdmin shell metadata + Tailwind v4 globals.css
│       │   ├── globals.css             # @import "tailwindcss";
│       │   ├── page.tsx                # Responsive foundation shell + live backend health indicator
│       │   ├── login/page.tsx          # Placeholder Admin sign-in shell (wired to BFF contract)
│       │   └── api/
│       │       ├── health/route.ts     # Proxy health verification route
│       │       ├── auth/               # login / logout / session / refresh BFF route contracts
│       │       └── proxy/[...path]/route.ts # Generic authenticated BFF forwarder + streaming download
│       ├── components/                 # Responsive sidebar/topbar layout shell
│       ├── lib/
│       │   ├── env.ts                  # Zod 4 server env validation (SESSION_SECRET, API_BASE_URL)
│       │   ├── session-cookie.ts       # AES-256-GCM cookie seal/unseal, 8h idle / 24h max, CSRF Origin check
│       │   ├── refresh-lock.ts         # Single-flight refresh coalescing map
│       │   └── api-client.ts           # openapi-fetch client (server + browser BFF wrapper)
│       └── types/
│           └── api.d.ts                # Generated by openapi-typescript from docs/openapi/openapi.json
└── mobile/
    ├── pubspec.yaml                    # Android + iOS only, Riverpod 3.5, GoRouter 18.1, Drift 2.35, SecureStorage 11.2
    ├── analysis_options.yaml           # package:flutter_lints/flutter.yaml + strict rules
    ├── l10n.yaml                       # arb-dir: lib/l10n, direct output (no synthetic-package)
    ├── android/                        # org: edu.saic.campus, minSdk 24 (Flutter 3.50.1 default)
    ├── ios/                            # bundle id: edu.saic.campus (deployment target flagged in Open Questions)
    ├── lib/
    │   ├── main.dart
    │   ├── app/
    │   │   ├── app.dart                # ProviderScope + MaterialApp.router + SaicTheme
    │   │   ├── router/app_router.dart  # GoRouter 18.1 skeleton + role/auth redirect hook
    │   │   └── theme/saic_theme.dart   # Neutral light/dark placeholder tokens (SRS §10.1)
    │   ├── core/
    │   │   ├── config/app_config.dart  # API base URL (--dart-define), Asia/Dhaka default timezone
    │   │   ├── network/                # Dio 5.11 client, ApiEnvelope parser, maintained Dart DTOs
    │   │   ├── database/app_database.dart # Drift + drift_flutter (non-credential cache tables only!)
    │   │   ├── storage/secure_token_storage.dart # flutter_secure_storage 11.2.0 boundary
    │   │   ├── localization/           # Locale controller + l10n integration prep
    │   │   ├── permissions/            # Role/permission model skeleton
    │   │   ├── errors/                 # AppFailure sealed hierarchy + envelope mapper
    │   │   └── widgets/                # Core neutral shell widgets
    │   ├── l10n/                       # app_en.arb + app_bn.arb minimal Phase 1 seed
    │   └── features/                   # Feature-first directory stubs matching SRS §6.2
    └── test/
        ├── app_smoke_test.dart
        ├── secure_boundary_test.dart   # Verifies Drift schema contains zero credential/token columns
        └── api_envelope_dto_test.dart  # Verifies Dart DTO parsing matches /api/v1 envelope contract
```

### Pattern 1: Root `npm` Workspaces & Keg-Only PostgreSQL 17 Scripts

**What:** Single root `package.json` managing `backend` and `admin-web` npm workspaces plus Node orchestration scripts (`scripts/db.mjs`) for Homebrew `postgresql@17` (`/opt/homebrew/opt/postgresql@17/bin` and `/opt/homebrew/var/postgresql@17`) without ever installing a persistent LaunchAgent daemon.
**When to use:** Always on macOS local dev (`8 GB` M1 RAM constraint) and cross-workspace CI scripts.
**Key details:**
- Do **not** install `typescript` in root `devDependencies`; install `typescript@~6.0.3` inside `backend/package.json` and `typescript@~5.9.3` inside `admin-web/package.json` so npm isolates them cleanly (`backend` satisfies `@nestjs/schematics@^6.0.0`, `admin-web` satisfies `openapi-typescript@^5.x`) with zero `ERESOLVE` errors.
- `scripts/db.mjs` detects `/opt/homebrew/opt/postgresql@17/bin` on macOS (`darwin`), starts/stops PostgreSQL via `pg_ctl -D /opt/homebrew/var/postgresql@17 -l /opt/homebrew/var/postgresql@17/logfile start|stop` (never `brew services start`), creates `saic_campus_dev` and `saic_campus_test` if missing (`createdb` / `psql`), and invokes `prisma migrate deploy` / `prisma migrate reset` safely per target DB.

### Pattern 2: NestJS 12 ESM + Uniform Envelope + Structured Pino Logging

**What:** NestJS 12 (`"type": "module"`) backend rooted at `/api/v1` with global `ValidationPipe`, `UniformResponseInterceptor`, `GlobalExceptionFilter`, and `nestjs-pino` (`pino` + `pino-http`) JSON logging.
**When to use:** Every HTTP controller and exception path from Phase 1 onward.
**Critical details:**
- **Express 5 routing:** NestJS 12 uses Express `5.3.0` (`path-to-regexp@8.4.2`). Bare wildcard routes (`*` or `/*`) throw `TypeError: Missing parameter name`. Use `*splat` or `{*splat}` anywhere wildcards appear (e.g., `setGlobalPrefix` excludes or catch-all guards) `[CITED: docs.nestjs.com]`.
- **File-extension imports:** Because `"type": "module"` + `"module": "NodeNext"` is enabled in `backend/`, relative TypeScript imports use `.js` specifiers (`import { AppModule } from './app.module.js'`) `[CITED: docs.nestjs.com]`.
- **Uniform envelopes (D-03):**
  - Success (`TransformInterceptor`): `{ success: true, data: <payload>, message: <optional string> }` (skip wrapping binary `StreamableFile` downloads so signed file streaming returns raw bytes + `Content-Disposition`!).
  - Error (`AllExceptionsFilter`): `{ success: false, error: { code: <MACHINE_CODE>, message: <safe message> } }` — map `HttpException`, DTO validation arrays, and Prisma `P2002`/`P2025` known error codes without leaking SQL or stack traces `[CITED: docs.nestjs.com]`.
- **Swagger generic wrapper + offline OpenAPI export (D-02):** Use `@ApiExtraModels(ApiSuccessEnvelopeDto, HealthResponseDto)` + `getSchemaPath()` + `allOf` inside a custom `@ApiEnvelopeOkResponse(Model)` decorator `[CITED: docs.nestjs.com]`. In `src/openapi-export.ts`, override `PrismaService` or guard `PrismaService.onModuleInit()` with `process.env.SKIP_DB_CONNECT === 'true'` so `npm run openapi:generate` produces `docs/openapi/openapi.json` deterministically even when PostgreSQL 17 is stopped!

### Pattern 3: Prisma 7.10.1 + PostgreSQL 17 (`UUID` PKs & `TIMESTAMPTZ` UTC)

**What:** Prisma 7 (`prisma@~7.10.1`, `@prisma/client@^7.10.1`, `@prisma/adapter-pg@^7.10.1`, `pg@^8.23.1`) configured via `prisma.config.ts` and `PrismaPg`.
**When to use:** All backend persistence and migrations.
**Critical details:**
- `schema.prisma` omits `url = env("DATABASE_URL")` from `datasource db { provider = "postgresql" }` and configures `generator client { provider = "prisma-client" output = "../src/generated/prisma" }` `[CITED: prisma.io]`.
- `prisma.config.ts` loads `dotenv/config` and passes `datasource: { url: env("DATABASE_URL") }` `[CITED: prisma.io]`.
- `PrismaPg` MUST configure explicit timeouts (`connectionTimeoutMillis: 5000`, `idleTimeoutMillis: 30000`, `max: 10`), because Prisma 7 delegates pooling to `pg` where `connectionTimeoutMillis` defaults to `0` (infinite) `[CITED: prisma.io]`.
- Every foundation model (`StorageObject` / `SystemMetadata` or migration baseline; no Phase 2 domain tables yet) uses `@id @default(uuid()) @db.Uuid` and `createdAt DateTime @default(now()) @db.Timestamptz(3)` / `updatedAt DateTime @updatedAt @db.Timestamptz(3)` `[CITED: prisma.io; docs/SRS.md:781,791]`.
- **M1 RAM note:** Keep `max: 10` in dev and `max: 5` in `test` to avoid idle connections on the local 8 GB host.

### Pattern 4: Private `StorageProvider` Abstraction & HMAC-Signed Local Downloads

**What:** Strategy interface (`STORAGE_PROVIDER` injection token) abstracting object storage operations with `LocalDiskStorageProvider` (dev) and `S3StorageProvider` (`@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`, production/staging).
**When to use:** All private documents (Phase 2 College IDs, Phase 5 notice attachments, Phase 6 assignment files, Phase 7 study materials).
**Contract & security rules (D-07, D-08, D-09):**
- **Upload policies encoded in `StorageConfig`:**
  - `college_id`: max `5 * 1024 * 1024` (5 MB), allowed magic-byte MIME `image/jpeg`, `image/png`, `image/webp`.
  - `assignment_submission` & `study_resource` & `notice_attachment`: max `25 * 1024 * 1024` (25 MB), allowed magic-byte MIME (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`, Office docs `docx`/`pptx`/`xlsx` — note DOCX/PPTX/XLSX share ZIP magic bytes `application/zip` so pair `file-type` with allowed extension + ZIP OOXML inspection!).
- **Path traversal prevention:** Never use user filenames in disk paths. Generate deterministic object keys (`<category>/<yyyy>/<mm>/<uuid>.<safeExt>`), resolve with `path.resolve(rootDir, key)`, and assert `resolved.startsWith(path.resolve(rootDir) + path.sep)`.
- **HMAC-signed local read URL (5-minute TTL):**
  - Sign payload `key|expEpochSec|purpose` with `crypto.createHmac('sha256', signingSecret).update(payload).digest('base64url')`.
  - Verify with `crypto.timingSafeEqual` and reject if `Date.now() / 1000 > exp`.
  - Serve file via NestJS `StreamableFile` (`Content-Type`, `Content-Disposition: attachment` or `inline` only for safe images with `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`). **Never mount `ServeStaticModule` or `express.static` on `storage/`.**

### Pattern 5: Next.js 16 Admin Web BFF Cookie Proxy & Session Policy

**What:** Next.js `16.4.6` App Router BFF layer where browser components call `/api/auth/*` and `/api/proxy/[...path]`, while Route Handlers seal `{ accessToken, refreshToken, sessionStartedAt, lastActivityAt }` inside an `HttpOnly`, `SameSite=Lax` cookie encrypted with `node:crypto` AES-256-GCM (`SESSION_SECRET`, 32-byte key).
**When to use:** All Admin Web <-> NestJS communication (`D-10`, `D-11`).
**Critical details:**
- **`proxy.ts` (Next.js 16 convention):** Rename `middleware.ts` -> `proxy.ts` exporting `export function proxy(request: NextRequest)`. Executes on Node.js runtime only (`runtime = 'edge'` unsupported) and performs optimistic unauthenticated redirects only — Route Handlers / Server Components always unseal and verify the cookie (`[CITED: nextjs.org]`).
- **Safari `http://localhost` cookie trap:** Safari rejects `Secure` cookies over plain `http://localhost` `[CITED: vercel.com]`. Set `secure: process.env.COOKIE_SECURE === 'true' || request.nextUrl.protocol === 'https:'` (never hardcode `secure: true` in `http://localhost` dev, while setting `COOKIE_SECURE=true` in production `.env.example` / HTTPS deployments).
- **8h idle / 24h max policy (D-11):** On every BFF call, check `now - sessionStartedAt <= 24 * 3600_000` and `now - lastActivityAt <= 8 * 3600_000`. Reject + clear cookie (`401`) if exceeded; update `lastActivityAt` and re-seal cookie on valid requests.
- **Single-flight refresh rotation:** Coalesce concurrent refresh attempts keyed by current `refreshToken` hash in an in-memory `Map<string, Promise<SessionPayload>>` inside `refresh-lock.ts` so parallel React dashboard fetches do not trigger duplicate refresh calls and false token-reuse revocation.
- **CSRF defense:** Require `SameSite=Lax` + strict `Origin`/`Referer` host verification on all non-`GET`/`HEAD` BFF calls (and enforce `Content-Type: application/json` or `multipart/form-data` boundary check).
- **Streaming binary download proxy:** Forward `ReadableStream` (`new Response(upstream.body, { status, headers })`) through `/api/proxy/...` without buffering 25 MB files into Node heap `[CITED: nextjs.org]`.

### Pattern 6: Flutter 3.50.1 / Dart 3.14.0 Unified App Shell

**What:** Unified Android + iOS Flutter scaffold (`edu.saic.campus`) with Riverpod 3.5.0, GoRouter 18.1.4, Drift 2.35.4 (`drift_flutter` 0.3.1), `flutter_secure_storage` 11.2.0, `SaicTheme` placeholder tokens, and `l10n.yaml`.
**When to use:** Phase 1 foundation (`ARCH-05`) ready for Phase 2 auth and Phase 3 bilingual UI.
**Critical details:**
- **Riverpod 3.5.0:** Use unified `Ref` (no `*Ref` subclasses), guard async callbacks after `await` with `if (!ref.mounted) return;`, and disable infinite/10x retries for non-idempotent mutations (`[CITED: riverpod.dev]`).
- **Drift 2.35.4 + `drift_flutter` 0.3.1:** Do **NOT** install `sqlite3_flutter_libs` (`0.6.0+eol`). Pass `QueryExecutor` constructor (`AppDatabase([QueryExecutor? executor])`) so `flutter test` injects `NativeDatabase.memory()` cleanly on macOS/Ubuntu CI without device/simulator (`[CITED: drift.simonbinder.eu]`). Strictly exclude auth credentials, passwords, OTPs, and access/refresh tokens from Drift tables (SRS §6.2).
- **`flutter_secure_storage` 11.2.0:** Do **NOT** pass `AndroidOptions(encryptedSharedPreferences: true)` — removed in v10/v11; use default `AndroidOptions()` (RSA-OAEP + AES-GCM) (`[CITED: pub.dev]`).
- **Localization (`l10n.yaml`):** Flutter `3.50.1` **removed `synthetic-package`** (`localizations_utils.dart:491-494`). Omit `synthetic-package` from `l10n.yaml` and import generated `AppLocalizations` directly from `package:saic_campus/l10n/app_localizations.dart`.
- **Android & iOS minimums:** `FlutterExtension.kt:26` already sets `minSdk = 24`. See Open Questions for `IPHONEOS_DEPLOYMENT_TARGET` (`15.0` vs D-12 `14.0`).

### Anti-Patterns to Avoid

- **Installing unpinned `prisma` or `typescript`:** Installs `prisma@8.0.0-rc.36` and `typescript@7.0.2`, breaking `@prisma/client@7.10.1` and `@nestjs/swagger` / `openapi-typescript`.
- **Putting credentials/tokens in Drift SQLite or browser `localStorage`:** Violates SRS §6.2 and D-10.
- **Mounting `express.static` / `ServeStaticModule` on `storage/`:** Violates D-08 and SRS §11.3.
- **Calling `PrismaService.$connect()` unconditionally in `openapi:generate`:** Couples OpenAPI spec export to a running DB instance, breaking offline CI contract checks.
- **Starting Homebrew `postgresql@17` via `brew services start`:** Leaves a persistent background daemon consuming M1 8 GB RAM (`01-CONTEXT.md` D-05, `PHASE_00_AUDIT.md`).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Password hashing | Custom PBKDF2/scrypt/HMAC password hash | `@node-rs/argon2` (Argon2id) | OWASP-tuned memory-hard KDF, PHC string serialization, constant-time verify |
| Request/DTO validation | Manual `if (!body.email)` checks | NestJS `ValidationPipe` + `class-validator` (`zod` 4 for env) | Declarative decorators + automatic Swagger metadata + whitelist stripping |
| Structured JSON logs & secret scrubbing | `console.log(JSON.stringify(...))` | `nestjs-pino` (`pino` + `pino-http`) | Async log stream, automatic request correlation IDs, nested header/body `redact` |
| TypeScript API client types | Hand-copied interfaces in `admin-web/` | `openapi-typescript` + `openapi-fetch` | Zero drift from NestJS Swagger contract; fails `tsc` on any breaking API change |
| File MIME detection | Checking `file.mimetype` or filename suffix | `file-type` (`fileTypeFromBuffer`) | Clients spoof `Content-Type` headers and filenames; `file-type` reads magic bytes |
| S3 / R2 presigned URLs | Manual AWS SigV4 signing | `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` | Subtle SigV4 canonical query/header edge cases |
| SQLite native bindings in Flutter | Platform channels or `sqlite3_flutter_libs` (EOL) | `drift` + `drift_flutter` (`sqlite3` 3.x build hooks) | Automatic Android/iOS SQLite bundling via Dart Native Assets |
| Keychain / Keystore crypto | Custom platform channels or encrypted Drift SQLite | `flutter_secure_storage` 11.2.0 | Hardware-backed Keystore / iOS Keychain wrapping out of the box |

**Key insight:** Every security-critical boundary in Phase 1 (cookie sealing with `node:crypto`, HMAC signed URLs with `timingSafeEqual`, magic-byte file verification, `flutter_secure_storage`, Prisma parameterized queries) relies on battle-tested primitives rather than ad-hoc string parsing or client-side checks.

---

## Common Pitfalls

### Pitfall 1: `prisma@8.0.0-rc.36` & `typescript@7.0.2` Breaking Unpinned Installs
**What goes wrong:** Running `npm i -D prisma typescript` on `2026-11-26` pulls `prisma@8.0.0-rc.36` (mismatched with `@prisma/client@7.10.1`) and `typescript@7.0.2` (rejected by `@nestjs/swagger@12.1.2` `^5.5.0 || ^6.0.0`, `@nestjs/schematics@12.0.16` `^6.0.0`, `typescript-eslint@8.74.0` `<6.1.0`, and `openapi-typescript@7.13.0` `^5.x`).
**How to avoid:** Explicitly pin `"prisma": "~7.10.1"`, `"typescript": "~6.0.3"` in `backend/package.json`, and `"typescript": "~5.9.3"` in `admin-web/package.json`. Never place `typescript` in root `package.json`.
**Warning signs:** `npm ERR! ERESOLVE unable to resolve dependency tree` or Prisma CLI/Client version mismatch errors on `prisma generate`.

### Pitfall 2: NestJS 12 ESM (`NodeNext`) + Express 5 `path-to-regexp@8.4.2` Wildcards
**What goes wrong:** Relative imports without `.js` fail at runtime under `"type": "module"` + `"module": "NodeNext"`; bare `*` routes throw `TypeError: Missing parameter name` under Express `5.3.0`; `import * as request from 'supertest'` fails as non-callable under ESM.
**How to avoid:** Use `.js` suffixes on relative TS imports in `backend/`, use named wildcards (`*splat` / `{*splat}`) for Express 5 routes, and use default `import request from 'supertest'` in Vitest E2E specs.
**Warning signs:** `ERR_MODULE_NOT_FOUND` on compiled `dist/`, `TypeError: Missing parameter name`, or `request is not a function` in E2E tests.

### Pitfall 3: Prisma 7 `PrismaPg` Pool Defaults & DB-Coupled OpenAPI Export
**What goes wrong:** (a) Prisma 7 removes connection timeout defaults (`pg` defaults `connectionTimeoutMillis` to `0`, hanging indefinitely if Postgres is stopped); (b) `PrismaService.onModuleInit()` calling `$connect()` breaks `openapi-export.ts` if PostgreSQL isn't running during typegen.
**How to avoid:** Pass `{ connectionString, max: 10, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 }` to `new PrismaPg(...)`, and bypass `$connect()` when `SKIP_DB_CONNECT=true` in `openapi-export.ts`.

### Pitfall 4: Safari Rejecting `Secure` Cookies on `http://localhost:3000` & Refresh Race
**What goes wrong:** Setting `secure: true` unconditionally causes Safari (macOS/iOS WebKit) to silently discard `HttpOnly` cookies on `http://localhost:3000`. Additionally, parallel React fetches firing near JWT expiry race against single-use refresh token rotation.
**How to avoid:** Set `secure: process.env.COOKIE_SECURE === 'true' || req.nextUrl.protocol === 'https:'` (never hardcode `true` in HTTP local dev; keep `COOKIE_SECURE=true` in production `.env.example`), and wrap upstream refresh calls in a per-session single-flight lock (`Map<string, Promise>`).

### Pitfall 5: Next.js 16 `proxy.ts` vs `middleware.ts`
**What goes wrong:** Creating `src/middleware.ts` triggers Next.js 16 deprecation/migration warnings or tries Edge runtime APIs that fail with `node:crypto` AES-256-GCM cookie unsealing.
**How to avoid:** Use `src/proxy.ts` exporting `export function proxy(request: NextRequest)` (Node.js runtime default, no `export const runtime = 'edge'`) strictly for optimistic cookie-presence redirects, while enforcing full cryptographic cookie validation inside Route Handlers (`src/app/api/**`) and Server Components.

### Pitfall 6: Flutter `3.50.1` Removed APIs (`synthetic-package`, `sqlite3_flutter_libs`, `encryptedSharedPreferences`)
**What goes wrong:** Using older Flutter snippets breaks compilation in Flutter `3.50.1` (`localizations_utils.dart:491-494` aborts on `synthetic-package: true`; `sqlite3_flutter_libs@0.6.0+eol` conflicts with `sqlite3` 3.x native build hooks; `flutter_secure_storage@11.2.0` removed `AndroidOptions(encryptedSharedPreferences: true)`).
**How to avoid:** Omit `synthetic-package` in `l10n.yaml` and import `package:saic_campus/l10n/app_localizations.dart`; depend on `drift` + `drift_flutter` without `sqlite3_flutter_libs`; use default `AndroidOptions()` in `flutter_secure_storage@11.2.0`.

### Pitfall 7: Flutter `3.50.1` iOS `15.0` Default vs D-12 `14.0`
**What goes wrong:** `flutter create` in Flutter `3.50.1` generates `IPHONEOS_DEPLOYMENT_TARGET = 15.0;` (`project.pbxproj.tmpl:383,513,565`), and `docs.flutter.dev` marks iOS 14 as **Unsupported**. Manually lowering it to `14.0` risks Xcode `27.2` / CocoaPods / `flutter build ios` warnings or failures (`ios_deployment_target_migration.dart:115` upgrades `14.0` to `15.0`).
**How to avoid:** Surface to user/planner before locking `mobile/ios/` (see Open Questions).

### Pitfall 8: Zod 4 Breaking Changes in Config Validation
**What goes wrong:** Using Zod 3's `error.format()`, `error.flatten()`, or `error.errors` fails in `zod@4.6.7` (`.errors` was removed in favor of `.issues`; `z.treeifyError(error)` / `z.flattenError(error)` replace instance methods; `z.email()`/`z.url()` replace chained string helpers).
**How to avoid:** Use `z.url()`, `z.string().min(32)`, and `z.prettifyError(result.error)` in `env.ts` / `env.validation.ts`.

---

## Code Examples

### 1. Prisma 7.10.1 Config + `PrismaPg` NestJS Service (Offline OpenAPI Safe)
```typescript
// Source: prisma.io docs + NestJS 12 ESM conventions
// backend/prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
```

```typescript
// backend/src/prisma/prisma.service.ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev',
      max: process.env.NODE_ENV === 'test' ? 5 : 10,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000,
    });
    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    if (process.env.SKIP_DB_CONNECT === 'true') return;
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    if (process.env.SKIP_DB_CONNECT === 'true') return;
    await this.$disconnect();
  }
}
```

### 2. NestJS 12 Uniform Response Envelope + Swagger Generic Decorator
```typescript
// Source: docs.nestjs.com/openapi/operations#advanced-generic-apiresponse
import { applyDecorators, Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, ApiProperty, getSchemaPath } from '@nestjs/swagger';

export class ApiSuccessEnvelopeDto<TData> {
  @ApiProperty({ example: true })
  success!: true;

  data!: TData;

  @ApiProperty({ example: 'Operation completed successfully', required: false })
  message?: string;
}

export const ApiEnvelopeOkResponse = <TModel extends Type<unknown>>(model: TModel) =>
  applyDecorators(
    ApiExtraModels(ApiSuccessEnvelopeDto, model),
    ApiOkResponse({
      schema: {
        allOf: [
          { $ref: getSchemaPath(ApiSuccessEnvelopeDto) },
          { properties: { data: { $ref: getSchemaPath(model) } }, required: ['data'] },
        ],
      },
    }),
  );
```

### 3. HMAC-Signed Private Local Storage Read Verification (5-Min TTL)
```typescript
// Pattern grounded in node:crypto timingSafeEqual + D-08 5-minute TTL
import { createHmac, timingSafeEqual } from 'node:crypto';

export function signStorageToken(key: string, ttlSeconds: number, secret: string): { exp: number; sig: string } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds; // default 300s (5 min)
  const sig = createHmac('sha256', secret).update(`${key}|${exp}`).digest('base64url');
  return { exp, sig };
}

export function verifyStorageToken(key: string, exp: number, sig: string, secret: string): boolean {
  if (!Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) return false;
  const expected = createHmac('sha256', secret).update(`${key}|${exp}`).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
```

### 4. Next.js 16 `proxy.ts` + AES-256-GCM Sealed `HttpOnly` Cookie Session
```typescript
// Source: nextjs.org/docs/app/api-reference/file-conventions/proxy
// admin-web/src/proxy.ts
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has('saic_admin_session');
  if (!hasSession && request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*'] };
```

### 5. Flutter 3.50.1 Drift (`drift_flutter`) + Riverpod 3.5.0 Boundary
```dart
// Source: drift.simonbinder.eu + riverpod.dev (Riverpod 3 unified Ref)
import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

part 'app_database.g.dart';

// Non-credential metadata/cache only (SRS §6.2: zero tokens/passwords in Drift tables)
class CacheEntries extends Table {
  TextColumn get cacheKey => text()();
  TextColumn get payloadJson => text()();
  DateTimeColumn get cachedAtUtc => dateTime()();

  @override
  Set<Column<Object>> get primaryKey => {cacheKey};
}

@DriftDatabase(tables: [CacheEntries])
class AppDatabase extends _$AppDatabase {
  AppDatabase([QueryExecutor? executor])
      : super(executor ?? driftDatabase(name: 'saic_campus_cache'));

  @override
  int get schemaVersion => 1;
}

final appDatabaseProvider = Provider<AppDatabase>((ref) {
  final db = AppDatabase();
  ref.onDispose(db.close);
  return db;
});
```

---

## State of the Art

| Old Approach | Current Approach (Verified 2026-11-26) | When Changed | Impact |
|--------------|----------------------------------------|--------------|--------|
| Prisma 6 `url = env(...)` in `schema.prisma` + Rust query engine | Prisma 7 (`7.10.1`) `prisma.config.ts` + `@prisma/adapter-pg` `PrismaPg` (`prisma` `latest` is `8.0.0-rc.36` — pin `~7.10.1`) | Prisma 7.x | No Rust engine binary; explicit `pg` pool timeouts required |
| NestJS 10/11 CJS + Jest + Express 4 | NestJS 12 (`12.6.2`) ESM-first + Express 5 (`path-to-regexp` 8) + Vitest 5 / `nestjs-pino` 5.3 | NestJS 12 | Use `.js` relative imports, named `*splat` wildcards, ESM `supertest` |
| Next.js `middleware.ts` + Tailwind v3 config JS | Next.js `16.4.6` `proxy.ts` (Node runtime) + Tailwind v4 CSS-first (`@import "tailwindcss"`) | Next.js 16 / TW 4 | `runtime = 'edge'` removed from `proxy.ts`; no `tailwind.config.ts` |
| Riverpod 2 `*Ref` / `AutoDisposeNotifier` | Riverpod 3 (`3.5.0`) unified `Ref` + `ref.mounted` + automatic retries | Riverpod 3.0 | Guard async gaps with `ref.mounted`; opt out retries on mutations |
| Drift + `sqlite3_flutter_libs` | `drift_flutter` (`0.3.1`) + `sqlite3` `3.x` Dart Native Assets hooks (`sqlite3_flutter_libs` EOL) | `sqlite3` 3.0 | Remove `sqlite3_flutter_libs`; native SQLite builds automatically |
| `flutter_secure_storage` `EncryptedSharedPreferences` | `flutter_secure_storage` `11.2.0` custom RSA-OAEP + AES-GCM Android storage | v10/v11 | Passing `encryptedSharedPreferences: true` fails compile |
| Flutter `synthetic-package: true` (`package:flutter_gen`) | Direct `lib/l10n/` output (`synthetic-package` removed in Flutter 3.50.1) | Flutter 3.32+ | Import `package:saic_campus/l10n/app_localizations.dart` directly |
| Zod 3 `z.string().email()` / `error.format()` | Zod 4 (`4.6.7`) `z.email()` / `z.treeifyError(error)` / `.issues` | Zod 4.0 | `error.errors` removed |

**Deprecated/outdated:**
- `sqlite3_flutter_libs` (`0.6.0+eol`), `synthetic-package` in `l10n.yaml`, `EncryptedSharedPreferences` option in `flutter_secure_storage`, Next.js `middleware.ts` convention, and Jest CJS config under NestJS 12 ESM.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Bumping D-12's iOS minimum from `14.0` to `15.0` (matching Flutter `3.50.1` template default and `docs.flutter.dev` supported floor) is acceptable to stakeholders | Common Pitfalls / Open Questions | Low for modern campus iOS devices (iOS 15+ released 2021); user confirmation avoids violating D-12 verbatim |
| A2 | Using ESLint `10.15.0` flat config across both `backend/` and `admin-web/` rather than `oxlint` (`backend`) + `eslint` (`admin-web`) keeps monorepo rules uniform | Standard Stack | Low — easy to add `oxlint` later if lint speed becomes noticeable |
| A3 | Grouping all `[SUS]` npm packages (triggered solely by `<30d` patch release timestamps) under one consolidated `checkpoint:human-verify` gate before `npm install` satisfies human review without blocking parallel execution | Package Legitimacy Audit | Planner checks/confirms gate placement |
| A4 | `npm run openapi:generate` works cleanly offline via `SKIP_DB_CONNECT=true` without `PrismaService` failing Nest DI instantiation | Architecture Patterns (Pattern 2) | Verified at design level; executor verifies with `npm run openapi:generate` while Postgres is stopped |

---

## Open Questions (RESOLVED)

1. **D-12 iOS `14.0` vs Flutter `3.50.1` `15.0` Minimum Target** — **RESOLVED:** Confirmed with user and updated in `01-CONTEXT.md` **D-12** to **`iOS 15.0`** (`IPHONEOS_DEPLOYMENT_TARGET = 15.0`), matching Flutter `3.50.1`'s supported floor (`Runner.xcodeproj/project.pbxproj.tmpl:383,513,565`, `docs.flutter.dev`).
   - **What we know:** `Flutter 3.50.1` generates `IPHONEOS_DEPLOYMENT_TARGET = 15.0;`, `ios_deployment_target_migration.dart:115` upgrades `14.0` to `15.0`, and iOS 14 is unsupported upstream.
   - **Resolution:** Plan `mobile/ios/` with `IPHONEOS_DEPLOYMENT_TARGET = 15.0` per `01-CONTEXT.md` D-12.

2. **`[SUS]` Package Legitimacy Checkpoint Placement** — **RESOLVED:** Confirmed with user and locked in `01-CONTEXT.md` **D-16** as one consolidated Wave 1 `checkpoint:human-verify` gate before running `npm install`.
   - **What we know:** `gsd-tools query package-legitimacy check` marked 31 mainstream npm packages (including `next`, `@nestjs/core`, `eslint`, `vitest`, `prisma@7.10.1`) as `[SUS]` strictly because their latest releases happened within 30 days of `2026-11-26`, and `@swc/core` has `postinstall: node postinstall.js`.
   - **Resolution:** `01-01-PLAN.md` places one `checkpoint:human-verify` gate reviewing the pinned package manifests + `@swc/core` `postinstall.js` immediately prior to `npm install` per `01-CONTEXT.md` D-16.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js (`arm64`) | Root, `backend/`, `admin-web/` | ✓ | `v26.13.1` (`/opt/homebrew/bin/node`) | — |
| npm | Workspace monorepo | ✓ | `11.20.0` (`/opt/homebrew/bin/npm`) | — |
| PostgreSQL 17 (Homebrew keg-only) | `saic_campus_dev` & `saic_campus_test` | ✓ (stopped) | `17.12` (`/opt/homebrew/opt/postgresql@17/bin`) | Start on demand via `pg_ctl` script |
| Flutter SDK (`arm64`) | `mobile/` scaffold, analyze, test | ✓ | `3.50.1` (`/Users/rafi/development/flutter`) | — |
| Dart SDK (`arm64`) | `mobile/` codegen, analyzer | ✓ | `3.14.0` | — |
| OpenJDK 21 (`arm64`) | Android Gradle builds | ✓ | `21.0.13.1` | — |
| Android SDK | Android build checks | ✓ | `36.0.0` (`build-tools 36.0.0`, `ndk 28.2.13676358`) | — |
| Xcode + CocoaPods | Optional iOS simulator/pod check | ✓ | Xcode `27.2`, CocoaPods `1.17.0` | Optional on macOS; CI runs `ubuntu-latest` |
| Git / GitHub CLI | Repo / CI | ✓ | `git 2.54.0`, `gh 2.105.0` (unauthenticated) | — |
| Global `@nestjs/cli` (`nest`) | NestJS scaffolding | ✗ | — | Use workspace `npx @nestjs/cli` or deterministic template |
| Docker | Containerized local DB | ✗ | — | Native Homebrew `postgresql@17` (D-05; CI uses `postgres:17-alpine`) |
| Google Chrome | Flutter Web / Chrome debug | ✗ | — | Mobile excludes web target (D-12); Safari/Antigravity for Admin Web |

**Missing dependencies with no fallback:** None.
**Missing dependencies with fallback:** `nest` CLI (`npx`), `docker` (native Homebrew `postgresql@17`), Chrome (not needed for Android/iOS mobile or headless Vitest).

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Backend & Admin Web Framework | `Vitest` `^5.1.2` (`unplugin-swc` in `backend/`, `@vitejs/plugin-react` + `jsdom` in `admin-web/`) |
| Mobile Framework | `flutter_test` (bundled with Flutter `3.50.1`) + `Drift` `NativeDatabase.memory()` |
| Config files | `backend/vitest.config.ts`, `backend/vitest.config.e2e.ts`, `admin-web/vitest.config.mts`, `mobile/pubspec.yaml` (Wave 0) |
| Quick run command | `npm run test:quick` (`vitest run` unit tests + `flutter test` targeted unit/smoke) |
| Full suite command | `npm run verify` (`lint`, `format:check`, `typecheck`, `openapi:check`, `backend` unit+e2e against `saic_campus_test`, `admin-web` test+build, `flutter analyze`+`flutter test`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ARCH-01 | Workspaces resolve, `.env.example` templates present, zero real secrets tracked, DB helper scripts valid | smoke / script | `node scripts/verify-clean-secrets.mjs && npm workspaces --help` | ❌ Wave 0 |
| ARCH-02 | NestJS `/api/v1/health` envelope `{ success: true, data }`, DTO `ValidationPipe` strips/rejects unknown fields with `{ success: false, error: { code, message } }`, OpenAPI JSON generated, Pino JSON logger redacts sensitive headers | unit + e2e (`supertest`) | `npm -w backend run test && npm -w backend run test:e2e && npm run openapi:generate` | ❌ Wave 0 |
| ARCH-03 | Prisma 7 `PrismaPg` connects to `saic_campus_test`, migrations apply cleanly, UUID PKs + UTC `TIMESTAMPTZ` verified via DB round-trip | integration (`supertest` + `saic_campus_test`) | `npm run db:test:migrate && npm -w backend run test:e2e` | ❌ Wave 0 |
| ARCH-04 | `LocalDiskStorageProvider` stores outside public root, rejects >5MB ID / >25MB resource & spoofed MIME magic bytes, rejects forged/expired HMAC tokens, streams valid 5-min signed URL with `nosniff` | unit + integration | `npm -w backend run test -- storage && npm -w backend run test:e2e -- storage` | ❌ Wave 0 |
| ARCH-05 | Flutter app boots with `ProviderScope` + `GoRouter` + `SaicTheme`, `AppDatabase(NativeDatabase.memory())` initializes cleanly with zero credential/token columns, Dart envelope DTO parses `/api/v1` JSON | widget + unit (`flutter test`) | `cd mobile && flutter analyze && flutter test` | ❌ Wave 0 |
| ARCH-06 | Next.js `openapi-fetch` types match `docs/openapi/openapi.json`, BFF cookie seal/unseal enforces AES-256-GCM + 8h idle / 24h max + CSRF Origin check + single-flight refresh lock, responsive shell renders & `next build` passes | unit (`vitest`) + build | `npm -w admin-web run test && npm -w admin-web run typecheck && npm -w admin-web run build` | ❌ Wave 0 |
| ARCH-07 | Full local verification pipeline passes & `.github/workflows/ci.yml` valid YAML covering PostgreSQL 17 service + backend + admin-web + mobile | full suite | `npm run verify` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** Relevant workspace check (`npm -w backend run test`, `npm -w admin-web run test`, or `cd mobile && flutter analyze && flutter test`).
- **Per wave merge:** `npm run db:start && npm run verify && npm run db:stop` (ensuring Postgres stops afterward on local 8 GB M1 host).
- **Phase gate:** Full `npm run verify` green (plus optional manual `flutter build apk --debug` / `ios --no-codesign` if hardware/RAM permits) before `/gsd-verify-work`.

### Wave 0 Gaps

- [ ] Root `package.json`, `eslint.config.mjs`, `.prettierrc.json`, `scripts/db.mjs`, `scripts/verify-clean-secrets.mjs`, `.env.example` templates
- [ ] `backend/vitest.config.ts`, `backend/vitest.config.e2e.ts`, `backend/test/health.e2e-spec.ts`, `backend/src/storage/storage.spec.ts`
- [ ] `admin-web/vitest.config.mts`, `admin-web/vitest.setup.ts`, `admin-web/src/lib/session-cookie.test.ts`
- [ ] `mobile/test/app_smoke_test.dart`, `mobile/test/secure_boundary_test.dart`, `mobile/test/api_envelope_dto_test.dart`
- [ ] `.github/workflows/ci.yml`

---

## Security Domain

### Applicable ASVS Categories (Level 1 — `.planning/config.json:50-52`)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | Yes (config + proxy plumbing) | Argon2id (`@node-rs/argon2`), 15m JWT / 14d rotating refresh config baseline, BFF single-flight refresh |
| V3 Session Management | Yes (Admin Web BFF) | AES-256-GCM encrypted `HttpOnly`, `SameSite=Lax` cookie (`Secure` in HTTPS/prod), 8h idle / 24h max enforcement |
| V4 Access Control | Yes (foundation) | Server-side signed storage download endpoint (`timingSafeEqual` + 5m TTL); no public static file mount; `proxy.ts` is optimistic only |
| V5 Input Validation | Yes | NestJS `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`), Zod 4 env validation, `file-type` magic-byte MIME validation + 5 MB / 25 MB caps |
| V6 Cryptography | Yes | `node:crypto` (`createHmac`, `timingSafeEqual`, `aes-256-gcm`, `randomBytes`), `flutter_secure_storage` native Keychain/Keystore |

### Known Threat Patterns for This Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Client XSS exfiltrating Admin JWTs | Information Disclosure | Store tokens inside AES-256-GCM sealed `HttpOnly` cookies in Next.js BFF; browser JS never receives raw tokens |
| CSRF on BFF Route Handlers | Spoofing / Tampering | `SameSite=Lax` + strict `Origin`/`Referer` host verification on all mutating `/api/*` Route Handlers |
| MIME spoofing / path traversal on uploads | Tampering / Info Disclosure | Ignore client MIME/filename; generate UUID object keys, verify `path.resolve` containment, inspect buffer magic bytes via `file-type` |
| Unauthorized / scraped local file downloads | Information Disclosure | Never serve `storage/` statically; enforce authenticated HMAC-SHA256 signed URL with `timingSafeEqual` and 5-minute expiration + `nosniff` |
| Credential leakage into logs or SQLite | Information Disclosure | Configure `nestjs-pino` `redact` on headers/bodies; prohibit passwords/tokens from Drift tables (enforced by Wave 0 test) |
| Refresh-token rotation race on concurrent requests | Denial of Service / Tampering | Single-flight refresh lock keyed by session token hash inside Next.js BFF |

---

## Sources

### Primary (HIGH/MEDIUM confidence)
- In-repo specs & host environment: [01-CONTEXT.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/.planning/phases/01-architecture-and-foundation/01-CONTEXT.md), [REQUIREMENTS.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/.planning/REQUIREMENTS.md), [PHASE_00_AUDIT.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/PHASE_00_AUDIT.md), [SRS.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/SRS.md), [GEMINI.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/GEMINI.md), [.planning/config.json](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/.planning/config.json)
- Local Flutter `3.50.1` SDK sources inspected directly: `/Users/rafi/development/flutter/packages/flutter_tools/gradle/src/main/kotlin/FlutterExtension.kt` (`minSdkVersion = 24`, `compileSdkVersion = 36`), `templates/app/ios.tmpl/Runner.xcodeproj/project.pbxproj.tmpl` (`IPHONEOS_DEPLOYMENT_TARGET = 15.0;`), `lib/src/ios/migrations/ios_deployment_target_migration.dart`, `lib/src/localizations/localizations_utils.dart` (`synthetic-package` removed), `templates/app/pubspec.yaml.tmpl`
- Live registry probes (`npm view` & `gsd-tools query package-legitimacy check` on `2026-11-26`) & `flutter_dart-mcp-server` `pub_dev_search`
- Official framework docs retrieved on `2026-11-26`:
  - `prisma.io`: Prisma 7 `prisma.config.ts`, `@prisma/adapter-pg`, `PrismaPg` pooling defaults
  - `docs.nestjs.com`: NestJS 12 ESM, Express 5 `path-to-regexp` wildcards, `ConsoleLoggerOptions`, `@nestjs/swagger` `documentFactory` & generic `allOf` / `ApiExtraModels` / `getSchemaPath`
  - `nextjs.org`: Next.js 16 `proxy.ts`, Route Handlers streaming & cookies, Vitest + Testing Library setup
  - `openapi-ts.dev`: `openapi-typescript` 7.x & `openapi-fetch` setup
  - `riverpod.dev` / `drift.simonbinder.eu` / `docs.flutter.dev` / `pub.dev`: Riverpod 3 `Ref`/`ref.mounted`, `drift_flutter` + `sqlite3` 3.x native assets, `flutter_secure_storage` v11 migration, iOS 15 minimum support
  - `zod.dev` / `docs.github.com` / `vite.dev`: Zod 4 breaking changes, GitHub Actions `postgres:17-alpine` `pg_isready`, `vite-tsconfig-paths`

### Secondary (MEDIUM confidence)
- Vercel / community docs on Safari rejecting `Secure` cookies over `http://localhost` (cross-checked with Next.js cookie docs)
- `github.com/iamolegga/nestjs-pino` v5 `package.json` NestJS 12 / Express 5 / pino 10 compatibility

---

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** for exact package versions, peer constraints, and compatibility traps (`prisma@~7.10.1`, `typescript@~5.9.3`/`~6.0.3`, `flutter_riverpod@3.5.0`, `drift_flutter@0.3.1`, `flutter_secure_storage@11.2.0`); **MEDIUM** on `[SUS]` human-verify flag handling since 31 mainstream packages triggered `too-new` (`<30d`).
- Architecture: **HIGH** — end-to-end responsibilities, BFF cookie sealing, HMAC local storage, and OpenAPI offline export verified against NestJS 12, Prisma 7, Next.js 16, and Flutter 3.50.1 constraints.
- Pitfalls: **HIGH** — caught concrete breaking changes directly from live npm metadata, official docs, and Flutter 3.50.1 SDK source files.

**Research date:** 2026-11-26
**Valid until:** 2026-12-26 (30 days; re-check `prisma@7` vs `8` GA and `openapi-typescript` TS 6 support before Phase 2 if upgrading)
