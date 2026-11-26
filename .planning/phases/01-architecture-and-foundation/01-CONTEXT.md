# Phase 1: Architecture and Foundation - Context

**Gathered:** 2026-11-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Establish the coordinated `mobile/`, `backend/`, `admin-web/`, and `docs/` monorepo foundation (`ARCH-01` through `ARCH-07`) with working NestJS (`/api/v1`, Prisma ORM, PostgreSQL 17, OpenAPI/Swagger, structured logging, centralized exception handling), Next.js Admin Web shell with HTTP-only cookie session proxy architecture and OpenAPI-generated TypeScript types, unified Flutter mobile app scaffold (`Android` + `iOS`, Riverpod, GoRouter, Drift boundary, maintained Dart DTOs), private storage abstraction with authenticated HMAC-signed download endpoint, environment/config validation, and local + GitHub Actions verification gates. Domain schemas/endpoints beyond foundation health, storage plumbing, and auth proxy contracts belong to Phases 2–7.

</domain>

<decisions>
## Implementation Decisions

### Monorepo & API Contract Strategy
- **D-01:** Use a single `npm` monorepo layout (`backend/`, `admin-web/`, `mobile/`, `docs/`) with root orchestration scripts — **Reversibility:** costly — moving package boundaries or workspace paths later breaks CI workflows, root scripts, and cross-app tooling.
- **D-02:** Adopt OpenAPI-first API contracts exported from NestJS (`@nestjs/swagger` at `/api/v1`) with generated TypeScript types consumed by `admin-web/` and explicitly maintained, contract-aligned Dart DTOs in `mobile/` — **Reversibility:** costly — changing contract generation or envelope schemas later affects every endpoint and client data layer.
- **D-03:** Enforce uniform `/api/v1` JSON response envelopes (`{ success: true, data, message }` / `{ success: false, error: { code, message } }`), global DTO validation pipes, and centralized exception mapping from Phase 1 onward.

### Database & Local Environment Management
- **D-04:** Use PostgreSQL 17 (`postgresql@17` via Homebrew `arm64`, on-demand service) with Prisma ORM, UUID primary keys, and UTC `TIMESTAMPTZ` timestamps — **Reversibility:** one-way — changing ORM, PK format, or timestamp semantics after migrations exist requires schema migration and data backfill.
- **D-05:** Maintain separate `saic_campus_dev` and `saic_campus_test` databases managed through root `npm` scripts (start/stop/bootstrap/migrate/reset helpers targeting `/opt/homebrew/opt/postgresql@17/bin` when on macOS without running a persistent background daemon).
- **D-06:** Keep all `.env` files untracked and provide complete `.env.example` templates across `backend/`, `admin-web/`, and root without storing real credentials or secrets.

### Storage Abstraction & File Security Policy
- **D-07:** Implement a production-ready `StorageProvider` abstraction targeting an **S3-compatible** object-storage interface (`S3` / `Cloudflare R2` / `MinIO`) backed in local development by private local disk storage (`storage/`, gitignored) — **Reversibility:** costly — changing object key structure or storage interface signatures later requires adapting all upload/download modules and migrating stored pointers.
- **D-08:** Serve private local development downloads exclusively through an authenticated, HMAC-signed download endpoint (never public static file serving) with a **5-minute signed URL TTL**.
- **D-09:** Enforce upload guardrails in Phase 1 storage/config policy: **5 MB max** for College ID uploads and **25 MB max** for assignment submissions and study resources, plus server-side MIME/type validation.

### Auth Proxy & Security Config Baseline
- **D-10:** Next.js Admin Web communicates with NestJS via an **HTTP-only, Secure, SameSite cookie session proxy** (BFF/Route Handler layer) that handles **server-side refresh-token rotation** so browser JavaScript never holds raw access/refresh JWTs — **Reversibility:** costly — altering browser session transport later requires rewriting Admin Web auth middleware, proxy routes, and CSRF/cookie handling.
- **D-11:** Lock Phase 1 security config baseline (prepared for Phase 2 implementation): **Argon2id** password hashing, **15-minute** access tokens, **14-day** rotating/revocable refresh tokens, Admin Web **8-hour idle / 24-hour max** session policy, and **Email OTP + pluggable SMS adapter** (with console/dev stubs in development and zero live credentials).

### Mobile Foundation, Compatibility & Licensing
- **D-12:** Scaffold `mobile/` for **Android and iOS only** (no web/desktop targets) using placeholder org/bundle ID **`edu.saic.campus`** (replaceable before app-store/Firebase release), **Android `minSdk 24` (Android 7.0)** and **iOS `15.0`** minimums (aligned with Flutter `3.50.1` supported iOS floor), and default institutional timezone **`Asia/Dhaka`** — **Reversibility:** costly — updating package/bundle IDs later touches Gradle, Xcode `pbxproj`, and future push-notification config files.
- **D-13:** Wire Riverpod, GoRouter, Drift local database boundary (strictly prohibiting credentials or unrestricted auth tokens in ordinary Drift tables per SRS §6.2), and secure token storage placeholder cleanly in `mobile/lib/core/` and `mobile/lib/app/`.
- **D-14:** Use **Private / Proprietary** repository headers/metadata (no open-source license assumed without institutional authorization) and `SaicTheme` neutral placeholder tokens pending official SAIC brand assets.

### Verification, Supply-Chain Gate & CI Pipeline
- **D-15:** Provide root `npm` verification scripts and a GitHub Actions workflow (`.github/workflows/ci.yml` on `ubuntu-latest` with a PostgreSQL 17 service container) covering `backend` (lint, unit/e2e tests, build), `admin-web` (lint, typecheck, build), and `mobile` (`flutter analyze` + `flutter test`), leaving macOS iOS `xcodebuild` checks optional/manual.
- **D-16:** Place one consolidated `checkpoint:human-verify` gate in Wave 1 before running `npm install`, surfacing the pinned npm package manifest (`prisma@~7.10.1`, `typescript@~6.0.3`/`~5.9.3`) and `@swc/core` `postinstall` script for `[SUS]` (`<30d`) review.

### the agent's Discretion
- Exact monorepo root script names (`db:start`, `db:stop`, `db:setup`, `openapi:generate`, `verify`, etc.) and workspace wiring details.
- Exact OpenAPI-to-TypeScript generation package (e.g., `openapi-typescript`) and lint/formatter configuration aligned with NestJS, Next.js, and Dart `3.14.0` / Flutter `3.50.1`.
- Exact NestJS structured logger library (e.g., `nestjs-pino` or structured JSON logger) and health-check payload details inside the standard response envelope.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Product & Technical Blueprint
- `docs/SRS.md` §6.1–6.4 — Modular monolith architecture, Flutter mobile layout, NestJS backend modules, Next.js Admin Web structure
- `docs/SRS.md` §7.1 — PostgreSQL database principles (UUID PKs, UTC storage, timezone conversion, auditability)
- `docs/SRS.md` §8.1, §8.10 — `/api/v1` REST standards, JSON response envelopes, server-side security rules
- `docs/SRS.md` §10.1, §11.3, §13.1–13.3 — Placeholder branding integrity, security controls, env separation, release gates
- `docs/SRS.md` §14 (Phase 01) & §15 — Phase 01 deliverables and Definition of Done

### Environment & Planning Baseline
- `docs/PHASE_00_AUDIT.md` — Verified M1 `arm64` toolchain versions (`Flutter 3.50.1`, `Dart 3.14.0`, `Node v26.13.1`, `npm 11.20.0`, `postgresql@17` `17.12`), missing optional tools, and project conventions
- `.planning/PROJECT.md` — Core value, constraints, and Phase 00 decisions
- `.planning/REQUIREMENTS.md` (`ARCH-01`..`ARCH-07`) — Phase 1 acceptance requirements
- `.planning/ROADMAP.md` (Phase 1) — Phase 1 goal and success criteria
- `graphify-out/GRAPH_REPORT.md` — Knowledge graph bridges and requirement relationships across SRS and GSD docs

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None yet (`mobile/`, `backend/`, and `admin-web/` do not exist on disk yet; this is a greenfield Phase 1 foundation).

### Established Patterns
- Global environment rules in `GEMINI.md` and `AGENTS.md`: native `arm64` tooling, zero persistent daemons on 8 GB M1 RAM, never commit/log secrets, verify builds/linters/tests after edits.
- `.gitignore` already excludes `.env`, `.env.*`, `node_modules/`, `.next/`, `dist/`, `build/`, `mobile/.dart_tool/`, `mobile/build/`, `storage/`, `uploads/`, and `graphify-out/cache/`.

### Integration Points
- Root `package.json` will orchestrate `backend/` and `admin-web/` workspaces, root PostgreSQL 17 dev/test DB scripts, OpenAPI TypeScript codegen, and monorepo verification commands alongside `mobile/` Flutter CLI commands.

</code_context>

<specifics>
## Specific Ideas

- Keep local dev zero-Docker using Homebrew `postgresql@17` (`17.12`) with explicit start/stop/test-reset scripts and distinct `saic_campus_dev` / `saic_campus_test` databases.
- Design the storage abstraction and Next.js cookie proxy cleanly now so Phase 2 (academic hierarchy, student College ID uploads, JWT/refresh rotation) plugs directly into proven plumbing without rework.

</specifics>

<deferred>
## Deferred Ideas

- Domain tables/endpoints for institution, programs, 17 departments, auth registration/verification, and RBAC guards — Phase 2 (`ACAD-*`, `AUTH-*`, `VERF-*`).
- Official SAIC Institute logo, color scheme, typography, and Bangla/English screens — Phase 3 (`UIUX-*`, `DASH-*`, pending official branding assets).
- Diploma vs BSc academic grading regulations and exam/result publication — Phase 7 (`EXAM-*`, `RESL-*`, pending institutional grading rules).
- Live SMTP, SMS gateway, Firebase/FCM, and production S3/R2 bucket credentials — Staging/Production phases (never stored in repo).

</deferred>

---

*Phase: 01-architecture-and-foundation*
*Context gathered: 2026-11-26*
