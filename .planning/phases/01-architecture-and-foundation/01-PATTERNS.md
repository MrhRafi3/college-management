# Phase 01: Architecture and Foundation - Pattern Map

**Mapped:** 2026-11-26
**Repository Status:** Greenfield (no existing application source files in `backend/`, `admin-web/`, `mobile/`, `scripts/`, or `.github/` yet)
**Files analyzed:** 88 planned files/groups across 4 tiers (Root/CI, `backend/`, `admin-web/`, `mobile/`)
**Codebase analogs found:** 0 / 88 (all patterns anchored to git-tracked `01-RESEARCH.md` and canonical specs `01-CONTEXT.md`, `docs/SRS.md`, `docs/PHASE_00_AUDIT.md`, `01-VALIDATION.md`)

> **Tracked-Source & Greenfield Note:** `git ls-files` confirms only `.planning/phases/01-architecture-and-foundation/01-RESEARCH.md` is currently git-tracked (plus untracked spec/planning files `docs/SRS.md`, `docs/PHASE_00_AUDIT.md`, `GEMINI.md`, `.gitignore`, `.planning/*`). Zero pre-existing implementation analogs exist on disk. Every pattern assignment below therefore captures the **verified architectural specification and concrete reference code** from `01-RESEARCH.md`, `01-CONTEXT.md`, and `docs/SRS.md`.
>
> **Decision Resolution Note:** `01-CONTEXT.md` (D-12, line 36; D-16, line 42) already resolves both Open Questions raised in `01-RESEARCH.md` (lines 702–712):
> - Mobile iOS floor is **`iOS 15.0`** (`IPHONEOS_DEPLOYMENT_TARGET = 15.0`, aligned with Flutter `3.50.1`).
> - Wave 1 places **one consolidated `checkpoint:human-verify` gate** before `npm install` to review pinned manifests (`prisma@~7.10.1`, `typescript@~6.0.3` / `~5.9.3`) and `@swc/core`'s `postinstall` script.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| **Root, Tooling & CI** | | | | |
| `package.json` | config | batch | None (greenfield; ref: `01-RESEARCH.md:297,390-396`) | none (greenfield) |
| `eslint.config.mjs` | config | transform | None (greenfield; ref: `01-RESEARCH.md:130,298,696`) | none (greenfield) |
| `.prettierrc.json` | config | transform | None (greenfield; ref: `01-RESEARCH.md:130,299`) | none (greenfield) |
| `.prettierignore` | config | file-I/O | None (greenfield; ref: `01-RESEARCH.md:299`, `.gitignore`) | none (greenfield) |
| `.env.example` | config | file-I/O | None (greenfield; ref: `01-CONTEXT.md:24`, `01-RESEARCH.md:300`) | none (greenfield) |
| `.gitignore` *(modify/verify)* | config | file-I/O | `.gitignore:1-52` *(untracked baseline on disk)* | greenfield-spec |
| `scripts/db.mjs` | utility | file-I/O | None (greenfield; ref: `01-RESEARCH.md:305,392-396`) | none (greenfield) |
| `scripts/verify-clean-secrets.mjs` | utility | file-I/O | None (greenfield; ref: `01-RESEARCH.md:306,754`) | none (greenfield) |
| `scripts/openapi-check.mjs` | utility | transform | None (greenfield; ref: `01-RESEARCH.md:286-290,748`) | none (greenfield) |
| `docs/openapi/openapi.json` | model | transform | None (greenfield; ref: `01-RESEARCH.md:288,311`) | none (greenfield) |
| `.github/workflows/ci.yml` | config | batch | None (greenfield; ref: `01-CONTEXT.md:41`, `01-RESEARCH.md:303,760`) | none (greenfield) |
| **Backend (`backend/`)** | | | | |
| `backend/package.json` | config | batch | None (greenfield; ref: `01-RESEARCH.md:149-150,314,487-490`) | none (greenfield) |
| `backend/.env.example` | config | file-I/O | None (greenfield; ref: `01-CONTEXT.md:24`, `01-RESEARCH.md:315`) | none (greenfield) |
| `backend/nest-cli.json` | config | transform | None (greenfield; ref: `01-RESEARCH.md:320`) | none (greenfield) |
| `backend/tsconfig.json` | config | transform | None (greenfield; ref: `01-RESEARCH.md:321,404,492-494`) | none (greenfield) |
| `backend/tsconfig.build.json` | config | transform | None (greenfield; ref: `01-RESEARCH.md:322`) | none (greenfield) |
| `backend/vitest.config.ts` | config | batch | None (greenfield; ref: `01-RESEARCH.md:323,744`) | none (greenfield) |
| `backend/vitest.config.e2e.ts` | config | batch | None (greenfield; ref: `01-RESEARCH.md:324,744`) | none (greenfield) |
| `backend/prisma.config.ts` | config | file-I/O | None (greenfield; ref: `01-RESEARCH.md:528-536`) | none (greenfield) |
| `backend/prisma/schema.prisma` | model | CRUD | None (greenfield; ref: `01-RESEARCH.md:318,415-418`, `docs/SRS.md:778-791`) | none (greenfield) |
| `backend/prisma/migrations/<ts>_init_foundation/migration.sql` | migration | CRUD | None (greenfield; ref: `01-RESEARCH.md:319,418,756`) | none (greenfield) |
| `backend/src/main.ts` | config | request-response | None (greenfield; ref: `01-RESEARCH.md:326,400-408`) | none (greenfield) |
| `backend/src/app.module.ts` | config | request-response | None (greenfield; ref: `01-RESEARCH.md:327,400-408`) | none (greenfield) |
| `backend/src/openapi-export.ts` | utility | transform | None (greenfield; ref: `01-RESEARCH.md:328,408,498-499`) | none (greenfield) |
| `backend/src/config/env.validation.ts` | config | transform | None (greenfield; ref: `01-RESEARCH.md:329,517-519`) | none (greenfield) |
| `backend/src/config/security.config.ts` | config | transform | None (greenfield; ref: `01-CONTEXT.md:33`, `01-RESEARCH.md:329`) | none (greenfield) |
| `backend/src/config/storage.config.ts` | config | transform | None (greenfield; ref: `01-CONTEXT.md:27-29`, `01-RESEARCH.md:426-428`) | none (greenfield) |
| `backend/src/prisma/prisma.module.ts` | provider | CRUD | None (greenfield; ref: `01-RESEARCH.md:330`) | none (greenfield) |
| `backend/src/prisma/prisma.service.ts` | service | CRUD | None (greenfield; ref: `01-RESEARCH.md:540-566`) | none (greenfield) |
| `backend/src/common/dto/api-response.dto.ts` | model | transform | None (greenfield; ref: `01-RESEARCH.md:575-596`, `docs/SRS.md:956-974`) | none (greenfield) |
| `backend/src/common/interceptors/uniform-response.interceptor.ts` | middleware | transform | None (greenfield; ref: `01-RESEARCH.md:406`, `01-CONTEXT.md:19`) | none (greenfield) |
| `backend/src/common/filters/all-exceptions.filter.ts` | middleware | request-response | None (greenfield; ref: `01-RESEARCH.md:407`, `01-CONTEXT.md:19`) | none (greenfield) |
| `backend/src/common/pipes/validation.options.ts` | config | transform | None (greenfield; ref: `01-RESEARCH.md:45,473`) | none (greenfield) |
| `backend/src/common/logger/logger.config.ts` | config | event-driven | None (greenfield; ref: `01-RESEARCH.md:137,474,798`) | none (greenfield) |
| `backend/src/common/crypto/password-hasher.service.ts` | utility | transform | None (greenfield; ref: `01-CONTEXT.md:33`, `01-RESEARCH.md:119,472`) | none (greenfield) |
| `backend/src/common/notifications/otp-delivery.adapter.ts` | provider | event-driven | None (greenfield; ref: `01-CONTEXT.md:33`, `docs/PHASE_00_AUDIT.md:59`) | none (greenfield) |
| `backend/src/health/health.module.ts` | provider | request-response | None (greenfield; ref: `01-RESEARCH.md:332`) | none (greenfield) |
| `backend/src/health/health.controller.ts` | controller | request-response | None (greenfield; ref: `01-RESEARCH.md:332,408`) | none (greenfield) |
| `backend/src/health/health.service.ts` | service | request-response | None (greenfield; ref: `01-RESEARCH.md:332`) | none (greenfield) |
| `backend/src/health/dto/health-status.dto.ts` | model | transform | None (greenfield; ref: `01-RESEARCH.md:408`) | none (greenfield) |
| `backend/src/storage/storage.module.ts` | provider | file-I/O | None (greenfield; ref: `01-RESEARCH.md:333,423`) | none (greenfield) |
| `backend/src/storage/storage.interface.ts` | provider | file-I/O | None (greenfield; ref: `01-RESEARCH.md:47,423`) | none (greenfield) |
| `backend/src/storage/storage-token.util.ts` | utility | transform | None (greenfield; ref: `01-RESEARCH.md:429-432,601-616`) | none (greenfield) |
| `backend/src/storage/file-validation.service.ts` | service | transform | None (greenfield; ref: `01-RESEARCH.md:426-428,476`) | none (greenfield) |
| `backend/src/storage/local-disk-storage.provider.ts` | service | file-I/O | None (greenfield; ref: `01-RESEARCH.md:429-433`) | none (greenfield) |
| `backend/src/storage/s3-storage.provider.ts` | service | streaming | None (greenfield; ref: `01-RESEARCH.md:120,423,477`) | none (greenfield) |
| `backend/src/storage/storage.controller.ts` | controller | streaming | None (greenfield; ref: `01-CONTEXT.md:28`, `01-RESEARCH.md:433`) | none (greenfield) |
| `backend/src/storage/dto/signed-download-query.dto.ts` | model | transform | None (greenfield; ref: `01-RESEARCH.md:430-432`) | none (greenfield) |
| `backend/src/storage/storage.spec.ts` | test | file-I/O | None (greenfield; ref: `01-RESEARCH.md:757,771`, `01-VALIDATION.md:44`) | none (greenfield) |
| `backend/src/common/common.spec.ts` | test | request-response | None (greenfield; ref: `01-VALIDATION.md:42`) | none (greenfield) |
| `backend/test/health.e2e-spec.ts` | test | request-response | None (greenfield; ref: `01-RESEARCH.md:335,755-756,771`) | none (greenfield) |
| `backend/test/storage.e2e-spec.ts` | test | streaming | None (greenfield; ref: `01-VALIDATION.md:44`) | none (greenfield) |
| **Admin Web (`admin-web/`)** | | | | |
| `admin-web/package.json` | config | batch | None (greenfield; ref: `01-RESEARCH.md:153-154,337`) | none (greenfield) |
| `admin-web/.env.example` | config | file-I/O | None (greenfield; ref: `01-CONTEXT.md:24`, `01-RESEARCH.md:338,441`) | none (greenfield) |
| `admin-web/next.config.ts` | config | request-response | None (greenfield; ref: `01-RESEARCH.md:339`) | none (greenfield) |
| `admin-web/tsconfig.json` | config | transform | None (greenfield; ref: `01-RESEARCH.md:340,489`) | none (greenfield) |
| `admin-web/postcss.config.mjs` | config | transform | None (greenfield; ref: `01-RESEARCH.md:126,154`) | none (greenfield) |
| `admin-web/vitest.config.mts` | config | batch | None (greenfield; ref: `01-RESEARCH.md:341,772`) | none (greenfield) |
| `admin-web/vitest.setup.ts` | test | batch | None (greenfield; ref: `01-RESEARCH.md:772`) | none (greenfield) |
| `admin-web/src/proxy.ts` | middleware | request-response | None (greenfield; ref: `01-RESEARCH.md:343,440,621-634`) | none (greenfield) |
| `admin-web/src/lib/env.ts` | config | transform | None (greenfield; ref: `01-RESEARCH.md:355,517-519`) | none (greenfield) |
| `admin-web/src/lib/session-cookie.ts` | utility | transform | None (greenfield; ref: `01-RESEARCH.md:356,437-444,501-504`) | none (greenfield) |
| `admin-web/src/lib/refresh-lock.ts` | utility | request-response | None (greenfield; ref: `01-RESEARCH.md:357,443,799`) | none (greenfield) |
| `admin-web/src/lib/api-client.ts` | service | request-response | None (greenfield; ref: `01-RESEARCH.md:108,358`) | none (greenfield) |
| `admin-web/src/types/api.d.ts` | model | transform | None (greenfield; ref: `01-RESEARCH.md:289,360`) | none (greenfield) |
| `admin-web/src/app/globals.css` | config | transform | None (greenfield; ref: `01-RESEARCH.md:346,679`) | none (greenfield) |
| `admin-web/src/app/layout.tsx` | component | request-response | None (greenfield; ref: `01-RESEARCH.md:345`) | none (greenfield) |
| `admin-web/src/app/page.tsx` | component | request-response | None (greenfield; ref: `01-RESEARCH.md:347`) | none (greenfield) |
| `admin-web/src/app/login/page.tsx` | component | request-response | None (greenfield; ref: `01-RESEARCH.md:348`) | none (greenfield) |
| `admin-web/src/components/admin-shell.tsx` | component | request-response | None (greenfield; ref: `01-RESEARCH.md:353`, `docs/SRS.md:772`) | none (greenfield) |
| `admin-web/src/components/health-status-card.tsx` | component | request-response | None (greenfield; ref: `01-RESEARCH.md:347,350`) | none (greenfield) |
| `admin-web/src/app/api/health/route.ts` | route | request-response | None (greenfield; ref: `01-RESEARCH.md:350`) | none (greenfield) |
| `admin-web/src/app/api/auth/{login,logout,session,refresh}/route.ts` | route | request-response | None (greenfield; ref: `01-CONTEXT.md:32`, `01-RESEARCH.md:351,437-444`) | none (greenfield) |
| `admin-web/src/app/api/proxy/[...path]/route.ts` | route | streaming | None (greenfield; ref: `01-RESEARCH.md:352,445`) | none (greenfield) |
| `admin-web/src/lib/session-cookie.test.ts` | test | transform | None (greenfield; ref: `01-RESEARCH.md:772`, `01-VALIDATION.md:45`) | none (greenfield) |
| `admin-web/src/components/admin-shell.test.tsx` | test | request-response | None (greenfield; ref: `01-RESEARCH.md:128,759`) | none (greenfield) |
| **Mobile (`mobile/`)** | | | | |
| `mobile/pubspec.yaml` | config | batch | None (greenfield; ref: `01-RESEARCH.md:157-158,362`) | none (greenfield) |
| `mobile/analysis_options.yaml` | config | transform | None (greenfield; ref: `01-RESEARCH.md:131,363`) | none (greenfield) |
| `mobile/l10n.yaml` | config | transform | None (greenfield; ref: `01-RESEARCH.md:364,455,510-511`) | none (greenfield) |
| `mobile/android/*` & `mobile/ios/*` | config | batch | None (greenfield; ref: `01-CONTEXT.md:36`, `01-RESEARCH.md:365-366`) | none (greenfield) |
| `mobile/lib/main.dart` | config | event-driven | None (greenfield; ref: `01-RESEARCH.md:368`) | none (greenfield) |
| `mobile/lib/app/app.dart` | component | event-driven | None (greenfield; ref: `01-RESEARCH.md:370`) | none (greenfield) |
| `mobile/lib/app/router/app_router.dart` | provider | event-driven | None (greenfield; ref: `01-RESEARCH.md:371`) | none (greenfield) |
| `mobile/lib/app/theme/saic_theme.dart` | config | transform | None (greenfield; ref: `01-CONTEXT.md:38`, `01-RESEARCH.md:372`) | none (greenfield) |
| `mobile/lib/core/config/app_config.dart` | config | transform | None (greenfield; ref: `01-CONTEXT.md:36`, `01-RESEARCH.md:374`) | none (greenfield) |
| `mobile/lib/core/network/dio_client.dart` | provider | request-response | None (greenfield; ref: `01-RESEARCH.md:113,375`) | none (greenfield) |
| `mobile/lib/core/network/dto/api_envelope.dart` | model | transform | None (greenfield; ref: `01-CONTEXT.md:18-19`, `01-RESEARCH.md:290,375`) | none (greenfield) |
| `mobile/lib/core/database/app_database.dart` | store | CRUD | None (greenfield; ref: `01-RESEARCH.md:376,637-669`) | none (greenfield) |
| `mobile/lib/core/storage/secure_token_storage.dart` | service | file-I/O | None (greenfield; ref: `01-RESEARCH.md:377,454,510-511`) | none (greenfield) |
| `mobile/lib/core/localization/locale_controller.dart` | provider | event-driven | None (greenfield; ref: `01-RESEARCH.md:378,452`) | none (greenfield) |
| `mobile/lib/core/permissions/app_role.dart` | model | transform | None (greenfield; ref: `01-RESEARCH.md:379`, `docs/SRS.md:1103-1123`) | none (greenfield) |
| `mobile/lib/core/errors/app_failure.dart` | model | transform | None (greenfield; ref: `01-RESEARCH.md:380`) | none (greenfield) |
| `mobile/lib/core/widgets/foundation_shell_screen.dart` | component | request-response | None (greenfield; ref: `01-RESEARCH.md:381`) | none (greenfield) |
| `mobile/lib/l10n/app_{en,bn}.arb` | config | transform | None (greenfield; ref: `01-RESEARCH.md:382`) | none (greenfield) |
| `mobile/lib/features/*` *(SRS §6.2 stub dirs)* | config | event-driven | None (greenfield; ref: `01-RESEARCH.md:383`, `docs/SRS.md:662-674`) | none (greenfield) |
| `mobile/test/{app_smoke,secure_boundary,api_envelope_dto}_test.dart` | test | event-driven | None (greenfield; ref: `01-RESEARCH.md:385-387,773`) | none (greenfield) |

---

## Pattern Assignments

### 1. Monorepo Root, Tooling & PostgreSQL 17 Lifecycle

#### `package.json`, `eslint.config.mjs`, `.prettierrc.json`, `.env.example`, `.gitignore` (`config`, `batch`/`transform`/`file-I/O`)

**Blueprint source:** `01-CONTEXT.md` D-01, D-05, D-06, D-14, D-15 (lines 17, 23–24, 38, 41); `01-RESEARCH.md` Pattern 1 (lines 390–396), Pitfall 1 (lines 487–490), Validation (lines 747–748).

**Key rules to implement:**
- Declare `"private": true`, `"workspaces": ["backend", "admin-web"]` in root `package.json`. **Never** install `typescript` in root `devDependencies`; keep `typescript@~6.0.3` inside `backend/package.json` and `typescript@~5.9.3` inside `admin-web/package.json` (`01-RESEARCH.md:395,489`).
- Root scripts (`01-CONTEXT.md:45`, `01-RESEARCH.md:747-748`):
  - `db:start`, `db:stop`, `db:status`, `db:setup`, `db:migrate`, `db:test:migrate`, `db:reset`, `db:test:reset` -> `node scripts/db.mjs <cmd>`
  - `openapi:generate` -> `npm -w backend run openapi:export && npm -w admin-web run openapi:types`
  - `openapi:check` -> `node scripts/openapi-check.mjs`
  - `lint`, `format:check`, `typecheck`, `test:quick`, `verify`
- `eslint.config.mjs`: Unified ESLint 10 (`^10.15.0`) flat config with `@eslint/js`, `typescript-eslint`, and `eslint-config-prettier` (`01-RESEARCH.md:130,696`).
- `.gitignore`: Already exists untracked on disk (lines 1–52). Confirm coverage for `.env`, `.env.*`, `!.env.example`, `storage/`, `uploads/`, `backend/dist/`, `backend/src/generated/prisma/` (if regenerated at build/CI), `admin-web/.next/`, `mobile/.dart_tool/`, `mobile/build/`.

#### `scripts/db.mjs` (`utility`, `file-I/O`)

**Blueprint source:** `01-CONTEXT.md` D-05 (line 23), `docs/PHASE_00_AUDIT.md` (lines 34, 41–43), `01-RESEARCH.md` Pattern 1 (lines 392–396).

**Implementation pattern:**
- Detect `process.platform === 'darwin'` and prepend `/opt/homebrew/opt/postgresql@17/bin` to `PATH` when present (keg-only Homebrew `postgresql@17` `17.12`).
- Manage cluster at `/opt/homebrew/var/postgresql@17` via `pg_ctl -D /opt/homebrew/var/postgresql@17 -l /opt/homebrew/var/postgresql@17/logfile start|stop|status` — **never** run `brew services start` (`01-RESEARCH.md:396,464`).
- Ensure `saic_campus_dev` and `saic_campus_test` databases exist (`psql` check + `createdb`), and invoke `npx -w backend prisma migrate deploy` / `migrate reset --force` scoped to the requested database URL.

#### `scripts/verify-clean-secrets.mjs` & `scripts/openapi-check.mjs` (`utility`, `file-I/O` / `transform`)

**Blueprint source:** `01-CONTEXT.md` D-06, D-15 (lines 24, 41); `01-RESEARCH.md` (lines 306, 754, 760); `01-VALIDATION.md` (lines 41, 47).

**Implementation pattern:**
- `verify-clean-secrets.mjs`: Run `git ls-files` to fail if any `.env` (other than `.env.example`), `*.pem`, `*.key`, `google-services.json`, `GoogleService-Info.plist`, or files inside `storage/` are tracked, and scan tracked/example files for forbidden non-placeholder secret prefixes (`sk_`, `AKIA`, `BEGIN RSA PRIVATE KEY`, etc.).
- `openapi-check.mjs`: Regenerate `docs/openapi/openapi.json` (with `SKIP_DB_CONNECT=true`) and `admin-web/src/types/api.d.ts`, then fail if `git diff --exit-code docs/openapi/openapi.json admin-web/src/types/api.d.ts` detects uncommitted contract drift.

#### `.github/workflows/ci.yml` (`config`, `batch`)

**Blueprint source:** `01-CONTEXT.md` D-15 (line 41); `01-RESEARCH.md` (lines 303, 760, 815); `01-VALIDATION.md` (lines 47, 59, 69).

**Implementation pattern:**
- Trigger on `push` (`main`) and `pull_request` on `ubuntu-latest`.
- PostgreSQL 17 service container (`postgres:17-alpine`, port `5432:5432`, health check `pg_isready -U postgres -d saic_campus_test`).
- Steps:
  1. `node scripts/verify-clean-secrets.mjs`
  2. `npm ci` (Node `26.x` or LTS matching lockfile)
  3. `npm run lint`, `npm run format:check`, `npm run typecheck`
  4. `npm -w backend run prisma:generate`, `npm run db:test:migrate`, `npm -w backend run test`, `npm -w backend run test:e2e`, `npm -w backend run build`
  5. `npm run openapi:check`
  6. `npm -w admin-web run test`, `npm -w admin-web run build`
  7. Flutter (`3.50.1` via `subosito/flutter-action`): `flutter pub get`, `dart run build_runner build --delete-conflicting-outputs` (verify generated Drift/Riverpod clean), `flutter analyze`, `flutter test`. (iOS `xcodebuild` remains manual/optional per D-15 & `01-VALIDATION.md:69`.)

---

### 2. Backend (`backend/` — NestJS 12 ESM + Prisma 7.10.1 + Storage)

#### `backend/package.json`, `backend/tsconfig.json`, `backend/vitest.config.ts`, `backend/vitest.config.e2e.ts` (`config`, `batch`/`transform`)

**Blueprint source:** `01-RESEARCH.md` Standard Stack (lines 149–150), Pitfalls 1–2 (lines 487–495), Validation (lines 740–746).

**Implementation pattern:**
- `"type": "module"` in `backend/package.json`; pin `"prisma": "~7.10.1"` and `"typescript": "~6.0.3"`.
- `backend/tsconfig.json`: `"module": "NodeNext"`, `"moduleResolution": "NodeNext"`, `"target": "ES2023"`, `"emitDecoratorMetadata": true`, `"experimentalDecorators": true`, `"strict": true`. All relative TS imports in `backend/src/` and `backend/test/` MUST use `.js` specifiers (`01-RESEARCH.md:404,494`).
- `backend/vitest.config.ts` & `backend/vitest.config.e2e.ts`: Use `unplugin-swc` (`swc.vite()`) + `vite-tsconfig-paths` so NestJS DI metadata (`emitDecoratorMetadata`) works natively under ESM without Jest `--experimental-vm-modules` (`01-RESEARCH.md:127,138`). E2E specs use default `import request from 'supertest'` (`01-RESEARCH.md:494`).

#### `backend/prisma.config.ts` & `backend/prisma/schema.prisma` & `backend/src/prisma/prisma.service.ts` (`config`/`model`/`service`, `CRUD`)

**Blueprint source:** `01-RESEARCH.md` Pattern 3 (lines 410–419), Code Example 1 (lines 525–566); `docs/SRS.md` §7.1 (lines 778–791); `01-CONTEXT.md` D-04 (line 22).

**Copy-ready pattern (`01-RESEARCH.md:528-566`):**
```typescript
// backend/prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
```
```prisma
// backend/prisma/schema.prisma (no `url = env(...)` in Prisma 7)
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

// Phase 1 foundation model only (UUID PK + UTC TIMESTAMPTZ baseline; Phase 2 domain tables deferred)
model SystemMetadata {
  id        String   @id @default(uuid()) @db.Uuid
  key       String   @unique @db.VarChar(120)
  value     String   @db.Text
  createdAt DateTime @default(now()) @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @db.Timestamptz(3)

  @@map("system_metadata")
}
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
      connectionString:
        process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/saic_campus_dev',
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

#### `backend/src/config/{env.validation,security.config,storage.config}.ts` (`config`, `transform`)

**Blueprint source:** `01-CONTEXT.md` D-09, D-11 (lines 29, 33); `01-RESEARCH.md` Pitfall 8 (lines 517–519), Pattern 4 (lines 426–428).

**Key rules to implement:**
- **Zod 4 (`^4.6.7`) syntax only (`01-RESEARCH.md:518-519`):** Use `z.url()`, `z.string().min(32)` (for `STORAGE_SIGNING_SECRET`), `z.coerce.number().int()`, and `z.prettifyError(parsed.error)` — **never** `error.errors`, `error.format()`, or `error.flatten()`.
- **`security.config.ts` (D-11):** Lock baseline constants/env overrides: `argon2id` (`@node-rs/argon2`), `accessTokenTtl: '15m'`, `refreshTokenTtl: '14d'`, `adminIdleTimeoutHours: 8`, `adminMaxSessionHours: 24`, `otpChannel: 'email'`, `smsDriver: 'console'`.
- **`storage.config.ts` (D-07, D-08, D-09):** `driver: 'local' | 's3'`, `localRoot` (default `../storage`), `signedUrlTtlSeconds: 300`, `limits: { college_id: 5 * 1024 * 1024, assignment_submission: 25 * 1024 * 1024, study_resource: 25 * 1024 * 1024, notice_attachment: 25 * 1024 * 1024 }`.

#### `backend/src/common/**` (`dto`, `interceptors`, `filters`, `pipes`, `logger`, `crypto`, `notifications`)

**Blueprint source:** `01-CONTEXT.md` D-02, D-03, D-11 (lines 18–19, 33); `01-RESEARCH.md` Pattern 2 (lines 398–408), Code Example 2 (lines 571–596), Security Domain (line 798); `docs/SRS.md` §8.1 (lines 954–974).

**Copy-ready pattern (`01-RESEARCH.md:572-596` + D-03):**
```typescript
// backend/src/common/dto/api-response.dto.ts
import { applyDecorators, Type } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, ApiProperty, getSchemaPath } from '@nestjs/swagger';

export class ApiSuccessEnvelopeDto<TData> {
  @ApiProperty({ example: true })
  success!: true;

  data!: TData;

  @ApiProperty({ example: 'Operation completed successfully', required: false })
  message?: string;
}

export class ApiErrorDetailDto {
  @ApiProperty({ example: 'VALIDATION_ERROR' })
  code!: string;

  @ApiProperty({ example: 'Request validation failed' })
  message!: string;
}

export class ApiErrorEnvelopeDto {
  @ApiProperty({ example: false })
  success!: false;

  @ApiProperty({ type: ApiErrorDetailDto })
  error!: ApiErrorDetailDto;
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
- **`uniform-response.interceptor.ts`:** Wrap returned values into `{ success: true, data, message }`; **MUST bypass** `StreamableFile` (`if (data instanceof StreamableFile) return data;`) so signed downloads stream binary bytes cleanly (`01-RESEARCH.md:406`).
- **`all-exceptions.filter.ts`:** Catch all exceptions (`@Catch()`), map `HttpException` (including `class-validator` `BadRequestException` arrays) and Prisma `P2002` (`CONFLICT`) / `P2025` (`NOT_FOUND`) into `{ success: false, error: { code, message } }`, logging unexpected `500` errors via Pino without returning stack traces or SQL details (`01-RESEARCH.md:407`).
- **`logger.config.ts`:** `nestjs-pino` (`^5.3.2`) JSON logger generating/propagating `x-request-id` and redacting `['req.headers.authorization', 'req.headers.cookie', 'req.body.password', 'req.body.refreshToken', 'req.body.otp']` (`01-RESEARCH.md:137,798`).
- **`password-hasher.service.ts`:** Thin service wrapping `@node-rs/argon2` (`hash`, `verify` using Argon2id defaults) ready for Phase 2 (`01-RESEARCH.md:119,472`).
- **`otp-delivery.adapter.ts`:** Pluggable `OtpDeliveryAdapter` / `SmsAdapter` interface with dev console stub (logs non-production debug notice only when `NODE_ENV !== 'production'` and never stores/logs real credentials) (`01-CONTEXT.md:33`).

#### `backend/src/main.ts`, `backend/src/app.module.ts`, `backend/src/openapi-export.ts`, `backend/src/health/*` (`config`/`controller`/`service`, `request-response`/`transform`)

**Blueprint source:** `01-RESEARCH.md` Pattern 2 (lines 398–408), Pitfall 2 (lines 492–495).

**Key rules to implement:**
- `main.ts`: Apply `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })` (or strict CSP/nosniff), `app.setGlobalPrefix('api/v1')`, global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, global `UniformResponseInterceptor`, global `AllExceptionsFilter`, `nestjs-pino` logger (`app.useLogger(app.get(Logger))`), and Swagger UI at `/api/v1/docs` via `SwaggerModule.createDocument`.
- **Express 5 rule (`01-RESEARCH.md:403`):** Any wildcard route or global prefix exclusion MUST use named wildcards (`*splat` or `{*splat}`) — never bare `*` or `/*`.
- **`openapi-export.ts`:** Sets `process.env.SKIP_DB_CONNECT = 'true'`, creates Nest application via `NestFactory.create(AppModule, { logger: false })`, calls `SwaggerModule.createDocument(...)`, writes formatted JSON to `../docs/openapi/openapi.json`, and closes the app cleanly with exit code `0` (`01-RESEARCH.md:408,499`).
- **`health.controller.ts` / `health.service.ts`:** `GET /api/v1/health` checks `PrismaService.$queryRaw\`SELECT 1\`` and returns `{ status: 'ok', database: 'up', timestampUtc, storageDriver }` wrapped in `{ success: true, data }` and documented with `@ApiEnvelopeOkResponse(HealthStatusDto)`.

#### `backend/src/storage/**` (`module`, `interface`, `storage-token.util.ts`, `file-validation.service.ts`, `local-disk-storage.provider.ts`, `s3-storage.provider.ts`, `storage.controller.ts`, `dto/`)

**Blueprint source:** `01-CONTEXT.md` D-07, D-08, D-09 (lines 27–29); `01-RESEARCH.md` Pattern 4 (lines 421–433), Code Example 3 (lines 599–617), Don't Hand-Roll (lines 476–477).

**Copy-ready pattern (`01-RESEARCH.md:426-433,601-616`):**
```typescript
// backend/src/storage/storage-token.util.ts
import { createHmac, timingSafeEqual } from 'node:crypto';
import path from 'node:path';

export function signStorageToken(
  key: string,
  ttlSeconds: number,
  secret: string,
  purpose = 'download',
): { exp: number; sig: string } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds; // 300s default (5 min, D-08)
  const payload = `${key}|${exp}|${purpose}`;
  const sig = createHmac('sha256', secret).update(payload).digest('base64url');
  return { exp, sig };
}

export function verifyStorageToken(
  key: string,
  exp: number,
  sig: string,
  secret: string,
  purpose = 'download',
): boolean {
  if (!Number.isFinite(exp) || Math.floor(Date.now() / 1000) > exp) return false;
  const payload = `${key}|${exp}|${purpose}`;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function resolveContainedPath(rootDir: string, objectKey: string): string {
  const base = path.resolve(rootDir);
  const resolved = path.resolve(base, objectKey);
  if (!resolved.startsWith(base + path.sep)) {
    throw new Error('PATH_TRAVERSAL_REJECTED');
  }
  return resolved;
}
```
- **`storage.interface.ts`:** Export `STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER')` and `StorageProvider` interface (`putObject`, `getSignedReadUrl`, `openReadStream`, `deleteObject`, `headObject`).
- **`file-validation.service.ts`:** Validate buffer size against category policy (`5 MB` for `college_id`, `25 MB` for `assignment_submission` / `study_resource` / `notice_attachment`), inspect magic bytes via `fileTypeFromBuffer` from ESM `file-type@22.3.0`, and never trust client `mimetype` or filename (`01-RESEARCH.md:426-429,476`).
- **`local-disk-storage.provider.ts`:** Generate deterministic UUID keys (`<category>/<yyyy>/<mm>/<uuid>.<safeExt>`), write outside web root (`storage/`), verify containment via `resolveContainedPath`, and generate `/api/v1/storage/download?key=...&exp=...&purpose=...&sig=...`. **Never** mount `ServeStaticModule` or `express.static` on `storage/` (`01-RESEARCH.md:433,462`).
- **`s3-storage.provider.ts`:** Implement `StorageProvider` using `@aws-sdk/client-s3` (`PutObjectCommand`, `GetObjectCommand`, `DeleteObjectCommand`, `HeadObjectCommand`) + `getSignedUrl` from `@aws-sdk/s3-request-presigner` (`01-RESEARCH.md:120,477`).
- **`storage.controller.ts`:** `GET /api/v1/storage/download` validates `SignedDownloadQueryDto`, runs `verifyStorageToken` (`timingSafeEqual`), resolves stream via `StorageProvider.openReadStream`, sets `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, safe `Content-Disposition`, and returns `new StreamableFile(stream)`.

---

### 3. Admin Web (`admin-web/` — Next.js 16.4.6 + React 19 + BFF Cookie Proxy)

#### `admin-web/package.json`, `admin-web/tsconfig.json`, `admin-web/next.config.ts`, `admin-web/postcss.config.mjs`, `admin-web/vitest.config.mts` (`config`, `batch`/`transform`)

**Blueprint source:** `01-RESEARCH.md` Standard Stack (lines 126–129, 153–154), Pitfall 1 (lines 487–490).

**Key rules to implement:**
- Pin `"typescript": "~5.9.3"` inside `admin-web/package.json` (`openapi-typescript@7.13.0` peer dependency requires `^5.x`; `01-RESEARCH.md:108,489`).
- `next.config.ts`: Set response security headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, baseline CSP).
- `globals.css`: Tailwind CSS v4 `@import "tailwindcss";` (`01-RESEARCH.md:126,346,679`) — do not create `tailwind.config.ts`.
- `vitest.config.mts`: `@vitejs/plugin-react`, `vite-tsconfig-paths`, `environment: 'jsdom'`, `setupFiles: ['./vitest.setup.ts']`.

#### `admin-web/src/proxy.ts` (`middleware`, `request-response`)

**Blueprint source:** `01-RESEARCH.md` Pattern 5 (line 440), Pitfall 5 (lines 505–507), Code Example 4 (lines 621–634).

**Copy-ready pattern (`01-RESEARCH.md:622-634`):**
```typescript
// admin-web/src/proxy.ts (Next.js 16 replacement for middleware.ts — Node.js runtime only)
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
- **Do NOT** create `src/middleware.ts` and **do NOT** export `runtime = 'edge'` (`01-RESEARCH.md:440,506`). `proxy.ts` performs optimistic redirect only; cryptographic cookie verification always runs inside Route Handlers and Server Components.

#### `admin-web/src/lib/{env,session-cookie,refresh-lock,api-client}.ts` & `admin-web/src/types/api.d.ts` (`config`/`utility`/`service`/`model`)

**Blueprint source:** `01-CONTEXT.md` D-10, D-11 (lines 32–33); `01-RESEARCH.md` Pattern 5 (lines 435–445), Pitfall 4 (lines 501–504), Security Domain (lines 784–799).

**Key rules to implement:**
- **`env.ts`:** Zod 4 schema requiring `API_BASE_URL` (`z.url()`), `SESSION_SECRET` (`z.string().min(32)`), optional `COOKIE_SECURE` boolean string; fails fast using `z.prettifyError`.
- **`session-cookie.ts`:**
  - Seal `{ accessToken, refreshToken, sessionStartedAt, lastActivityAt }` using `node:crypto` AES-256-GCM (`randomBytes(12)` IV + `createCipheriv('aes-256-gcm', key32, iv)` + auth tag, base64url serialized). Keep payload under ~1.5 KB (`< 4096` byte cookie cap; `01-RESEARCH.md:141`).
  - Enforce **8-hour idle** (`now - lastActivityAt <= 8 * 3600_000`) and **24-hour max** (`now - sessionStartedAt <= 24 * 3600_000`) on every unseal (`01-CONTEXT.md:33`, `01-RESEARCH.md:442`).
  - **Safari `http://localhost` rule (`01-RESEARCH.md:441,503`):** Set cookie attribute `secure: process.env.COOKIE_SECURE === 'true' || request.nextUrl.protocol === 'https:'` alongside `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`.
  - **CSRF check (`01-RESEARCH.md:444,795`):** On every non-`GET`/`HEAD` BFF call, require matching `Origin` (or fallback `Referer`) host against `request.nextUrl.host` / `Host` header.
- **`refresh-lock.ts`:** Maintain an in-memory `Map<string, Promise<SessionPayload>>` keyed by SHA-256 hash of `refreshToken` so concurrent requests hitting `401` coalesce onto one `POST /api/v1/auth/refresh` rotation call (`01-RESEARCH.md:443,799`).
- **`api-client.ts` & `types/api.d.ts`:** Generate `src/types/api.d.ts` with `npx openapi-typescript ../docs/openapi/openapi.json -o src/types/api.d.ts` and wrap `createClient<paths>(...)` from `openapi-fetch` (`01-RESEARCH.md:108,289`). Browser components talk only to same-origin `/api/*` BFF endpoints and **never** receive raw access/refresh JWTs.

#### `admin-web/src/app/api/{health,auth/*,proxy/[...path]}/route.ts` (`route`, `request-response`/`streaming`)

**Blueprint source:** `01-CONTEXT.md` D-10 (line 32); `01-RESEARCH.md` (lines 350–352, 437–445).

**Key rules to implement:**
- `/api/health`: Calls upstream NestJS `GET /api/v1/health` via server `api-client` and returns envelope safely.
- `/api/auth/login`, `/api/auth/logout`, `/api/auth/refresh`, `/api/auth/session`: Contract-ready BFF handlers enforcing CSRF `Origin` checks on `POST`, sealing/clearing `saic_admin_session` cookie, and never returning `accessToken`/`refreshToken` to browser JSON.
- `/api/proxy/[...path]`: Validates session cookie & idle/max TTL, enforces CSRF `Origin` check on mutating methods, forwards `Authorization: Bearer <accessToken>` + `x-request-id`, retries once via `refresh-lock` on `401`, re-seals refreshed `lastActivityAt`/tokens, and forwards `new Response(upstream.body, { status, headers })` (`ReadableStream`) without buffering large files in Node heap (`01-RESEARCH.md:445`).

#### `admin-web/src/app/{layout,page,login/page}.tsx` & `admin-web/src/components/{admin-shell,health-status-card}.tsx` (`component`, `request-response`)

**Blueprint source:** `01-CONTEXT.md` D-14 (line 38); `01-RESEARCH.md` (lines 345–353); `docs/SRS.md` §6.4 (lines 746–773), §10.1 (lines 1174–1186).

**Key rules to implement:**
- Responsive desktop/laptop/tablet shell (`md:`/`lg:` collapsible sidebar + topbar), neutral `SaicAdmin` placeholder branding tokens (zero invented SAIC logos or claimed official palette), live backend health status card reading `/api/health`, and placeholder `/login` page wired to `/api/auth/login` contract.

---

### 4. Mobile (`mobile/` — Flutter 3.50.1 / Dart 3.14.0)

#### `mobile/pubspec.yaml`, `mobile/analysis_options.yaml`, `mobile/l10n.yaml`, `mobile/{android,ios}/*` (`config`, `batch`/`transform`)

**Blueprint source:** `01-CONTEXT.md` D-12, D-14 (lines 36, 38); `01-RESEARCH.md` Standard Stack (lines 109–113, 131, 157–158), Pattern 6 (lines 447–456), Pitfalls 6–7 (lines 509–515).

**Key rules to implement:**
- Initialize using `flutter create --org edu.saic.campus --platforms=android,ios --project-name saic_campus .` (Android + iOS only; no web/desktop folders; `01-CONTEXT.md:36`).
- Private/proprietary metadata: `publish_to: 'none'` in `pubspec.yaml` (`01-CONTEXT.md:38`).
- Platform floors (D-12): Android `minSdk = 24` (`FlutterExtension.kt` default in Flutter `3.50.1`), iOS `IPHONEOS_DEPLOYMENT_TARGET = 15.0` (Flutter `3.50.1` floor, resolved in `01-CONTEXT.md:36`).
- **Flutter `3.50.1` mandatory exclusions (`01-RESEARCH.md:453-455,510-511`):**
  - Do **NOT** add `sqlite3_flutter_libs` (`0.6.0+eol`). Use `drift: ^2.35.4` + `drift_flutter: ^0.3.1` + `drift_dev: ^2.35.3` (`build_runner: ^2.17.1`).
  - Do **NOT** set `synthetic-package` in `mobile/l10n.yaml` (removed in Flutter `3.50.1`). Use `arb-dir: lib/l10n`, `template-arb-file: app_en.arb`, `output-localization-file: app_localizations.dart`, and import `package:saic_campus/l10n/app_localizations.dart` directly.

#### `mobile/lib/main.dart`, `mobile/lib/app/{app.dart,router/app_router.dart,theme/saic_theme.dart}` (`config`/`component`/`provider`, `event-driven`)

**Blueprint source:** `01-CONTEXT.md` D-13, D-14 (lines 37–38); `01-RESEARCH.md` (lines 368–372, 452); `docs/SRS.md` §6.2 (lines 646–695), §10.1 (lines 1174–1186).

**Key rules to implement:**
- **`main.dart`:** Configure `FlutterError.onError` and `PlatformDispatcher.instance.onError` before `runApp(const ProviderScope(child: SaicCampusApp()))`.
- **`app.dart`:** `ConsumerWidget` building `MaterialApp.router` with `routerConfig: ref.watch(appRouterProvider)`, `theme: SaicTheme.light()`, `darkTheme: SaicTheme.dark()`, `themeMode`, `supportedLocales: AppLocalizations.supportedLocales`, `localizationsDelegates: AppLocalizations.localizationsDelegates`, and `locale: ref.watch(localeControllerProvider)`.
- **`app_router.dart`:** Riverpod 3 `Provider<GoRouter>` using unified `Ref` (`01-RESEARCH.md:452`), `StatefulShellRoute` / `GoRoute` foundation, and `refreshListenable` + `redirect` hook ready for Phase 2 role-aware Student/Teacher routing.
- **`saic_theme.dart`:** Isolated `SaicTheme.light()` and `SaicTheme.dark()` using neutral slate/indigo placeholder tokens and `ThemeData(useMaterial3: true, ...)` marked clearly as placeholder pending official SAIC branding (`01-CONTEXT.md:38`, `docs/SRS.md:1174-1186`).

#### `mobile/lib/core/**` (`config`, `network`, `database`, `storage`, `localization`, `permissions`, `errors`, `widgets`)

**Blueprint source:** `01-CONTEXT.md` D-02, D-12, D-13 (lines 18, 36–37); `01-RESEARCH.md` Pattern 6 (lines 452–455), Code Example 5 (lines 637–669), Validation (line 758); `docs/SRS.md` §6.2 (lines 653–695).

**Copy-ready pattern (`01-RESEARCH.md:639-669`):**
```dart
// mobile/lib/core/database/app_database.dart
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
- **`secure_token_storage.dart` (`service`, `file-I/O`):** Wrap `FlutterSecureStorage` (`^11.2.0`) using default `const AndroidOptions()` (RSA-OAEP + AES-GCM) and `IOSOptions(accessibility: KeychainAccessibility.first_unlock_this_device)`. **Never** pass `encryptedSharedPreferences: true` (removed in v10/v11; `01-RESEARCH.md:454,511`).
- **`app_config.dart` (`config`, `transform`):** Read `const String.fromEnvironment('API_BASE_URL', defaultValue: 'http://10.0.2.2:3001/api/v1')` (or localhost override) and lock `defaultTimezone = 'Asia/Dhaka'` (`01-CONTEXT.md:36`).
- **`dio_client.dart` & `dto/api_envelope.dart`:** `Dio` (`^5.11.1`) configured with `/api/v1` base URL, explicit connect/receive timeouts, interceptor injecting Bearer token from `SecureTokenStorage`, and contract-aligned Dart DTOs (`ApiSuccessEnvelope<T>`, `ApiErrorEnvelope`, `ApiErrorDetail`, `HealthStatusDto`) matching `docs/openapi/openapi.json` (`01-CONTEXT.md:18-19`).
- **`app_failure.dart` & `app_role.dart` & `locale_controller.dart`:** Dart 3 `sealed class AppFailure` hierarchy, `AppRole` (`student`, `teacher`) + permission identifiers matching SRS §9.1, and Riverpod 3 `Notifier<Locale>` guarding async gaps with `if (!ref.mounted) return;` (`01-RESEARCH.md:452`).
- **`features/` stubs:** Create SRS §6.2 feature directories (`authentication`, `dashboard`, `academics`, `routine`, `attendance`, `assignments`, `resources`, `notices`, `results`, `notifications`, `profile`, `teacher`) ready for Phases 2–7.

#### `mobile/test/{app_smoke,secure_boundary,api_envelope_dto}_test.dart` (`test`, `event-driven`/`CRUD`/`transform`)

**Blueprint source:** `01-RESEARCH.md` (lines 385–387, 758, 773); `01-VALIDATION.md` (lines 46, 58).

**Key rules to implement:**
- `app_smoke_test.dart`: Pumps `ProviderScope(child: SaicCampusApp())` (overriding DB with `NativeDatabase.memory()`) and verifies `MaterialApp.router`, `SaicTheme`, and `FoundationShellScreen` render cleanly without overflow.
- `secure_boundary_test.dart`: Opens `AppDatabase(NativeDatabase.memory())`, inspects `allTables` / column names to assert zero columns named `password`, `token`, `accessToken`, `refreshToken`, `secret`, or `otp` exist in Drift tables, and exercises `CacheEntries` round-trip UTC DateTime write/read (`01-CONTEXT.md:37`, `01-RESEARCH.md:386`).
- `api_envelope_dto_test.dart`: Parses sample `{ "success": true, "data": { ... }, "message": "..." }` and `{ "success": false, "error": { "code": "...", "message": "..." } }` payloads matching `docs/openapi/openapi.json`.

---

## Shared Patterns

### 1. Uniform `/api/v1` JSON Envelope & OpenAPI-First Contract
**Source:** `01-CONTEXT.md` D-02, D-03 (lines 18–19); `01-RESEARCH.md` (lines 286–290, 405–408, 571–596); `docs/SRS.md` §8.1 (lines 954–974).
**Apply to:** All `backend/src/**` controllers, interceptors, exception filters, `docs/openapi/openapi.json`, `admin-web/src/types/api.d.ts`, `admin-web/src/lib/api-client.ts`, and `mobile/lib/core/network/dto/*`.
- Success JSON: `{ "success": true, "data": <T>, "message"?: string }` (binary `StreamableFile` streams bypass wrapper).
- Error JSON: `{ "success": false, "error": { "code": string, "message": string } }`.
- Contract pipeline: NestJS `@nestjs/swagger` -> offline `npm run openapi:generate` (`SKIP_DB_CONNECT=true`) -> `docs/openapi/openapi.json` -> `openapi-typescript` (`admin-web/src/types/api.d.ts`) + `openapi-check` CI verification + contract-verified Dart DTOs (`mobile/test/api_envelope_dto_test.dart`).

### 2. PostgreSQL 17 + Prisma 7 Discipline & Local M1 Memory Hygiene
**Source:** `01-CONTEXT.md` D-04, D-05 (lines 22–23); `01-RESEARCH.md` Pattern 1 & 3 (lines 390–396, 410–419, 528–566); `docs/PHASE_00_AUDIT.md` (lines 34, 41–43).
**Apply to:** `scripts/db.mjs`, `backend/prisma.config.ts`, `backend/prisma/schema.prisma`, `backend/src/prisma/prisma.service.ts`, `.github/workflows/ci.yml`.
- UUID primary keys (`@id @default(uuid()) @db.Uuid`) and UTC timestamps (`@db.Timestamptz(3)`) on every table.
- Separate `saic_campus_dev` and `saic_campus_test` databases; explicit `PrismaPg` timeouts (`connectionTimeoutMillis: 5000`, `idleTimeoutMillis: 30000`, `max: 10` dev / `5` test).
- Homebrew `postgresql@17` starts/stops explicitly via `pg_ctl` (`npm run db:start` / `db:stop`), never as a persistent LaunchAgent daemon.

### 3. Security & Privacy Boundaries (ASVS Level 1)
**Source:** `01-CONTEXT.md` D-06..D-11, D-13 (lines 24–33, 37); `01-RESEARCH.md` Security Domain (lines 778–799); `docs/SRS.md` §6.2, §8.10, §11.3 (lines 694, 1088–1098, 1261–1276).
**Apply to:** `backend/src/common/logger/*`, `backend/src/storage/*`, `backend/src/config/*`, `admin-web/src/lib/*`, `admin-web/src/app/api/**`, `mobile/lib/core/{database,storage}/*`, `scripts/verify-clean-secrets.mjs`.
- **Zero raw secrets in repo or logs:** `.env` untracked, `nestjs-pino` redacts `authorization`/`cookie`/`password`/`token`/`otp`, `verify-clean-secrets.mjs` enforced in CI.
- **Zero raw JWTs in browser JS or ordinary SQLite:** Admin Web seals tokens in AES-256-GCM `HttpOnly` cookies (8h idle / 24h max, single-flight refresh lock, CSRF `Origin` checks, Safari `http://localhost` `secure` toggle); Mobile isolates tokens in `flutter_secure_storage` v11 and forbids credentials in Drift (`secure_boundary_test.dart`).
- **Private object storage:** Never serve `storage/` statically; validate buffer magic bytes (`file-type`) + size caps (`5 MB` College ID, `25 MB` assignments/resources/notices) + `path.resolve` containment + 5-min HMAC-SHA256 `timingSafeEqual` signed downloads with `X-Content-Type-Options: nosniff`.

### 4. Version Pinning, ESM Compatibility & Wave 1 Supply-Chain Gate
**Source:** `01-CONTEXT.md` D-16 (line 42); `01-RESEARCH.md` Summary, Package Legitimacy Audit & Pitfalls 1–2, 6, 8 (lines 72–76, 165–236, 487–519).
**Apply to:** `package.json`, `backend/package.json`, `admin-web/package.json`, `mobile/pubspec.yaml`, `mobile/l10n.yaml`.
- Pin `"prisma": "~7.10.1"` (avoid `8.0.0-rc.36`), `"typescript": "~6.0.3"` in `backend/`, and `"typescript": "~5.9.3"` in `admin-web/` (avoid `7.0.2`).
- Place one consolidated `checkpoint:human-verify` gate in Wave 1 before `npm install` reviewing the pinned npm manifest and `@swc/core`'s `postinstall.js` script (`01-CONTEXT.md:42`, `01-RESEARCH.md:199,712`).
- Enforce NestJS 12 ESM `.js` relative import specifiers, Express 5 `*splat` wildcards, Zod 4 `.issues`/`z.prettifyError()`, and Flutter `3.50.1` removals (`drift_flutter` without `sqlite3_flutter_libs`, no `synthetic-package` in `l10n.yaml`, no `encryptedSharedPreferences`, `iOS 15.0` minimum).

---

## No Analog Found

Because this is a **greenfield Phase 1 initialization** (`mobile/`, `backend/`, `admin-web/`, `scripts/`, and `.github/` do not exist on disk yet), **all 88 planned files/groups have no pre-existing source-code analog** in `/Users/rafi/Documents/PROJECTS/SAIC CAMPUS`.

Every file's structure and implementation details are therefore anchored directly to the verified blueprint documents rather than existing source files:

| File Group | Role | Data Flow | Blueprint Reason & Reference |
|------------|------|-----------|----------------------------|
| Root & CI (`package.json`, `eslint.config.mjs`, `.prettierrc.json`, `scripts/*`, `.github/workflows/ci.yml`) | config / utility | batch / file-I/O | Greenfield monorepo orchestration (`01-RESEARCH.md:297-306,390-396`; `01-CONTEXT.md:17,23,41`) |
| Backend NestJS 12 + Prisma 7 (`backend/**`) | config / controller / service / model / middleware / provider / migration / test | request-response / CRUD / file-I/O / streaming / transform | Greenfield modular monolith & private storage foundation (`01-RESEARCH.md:313-335,398-433,525-617`; `docs/SRS.md:696-745`) |
| Admin Web Next.js 16 BFF (`admin-web/**`) | config / middleware / route / utility / service / component / model / test | request-response / streaming / transform | Greenfield HTTP-only sealed-cookie BFF + OpenAPI client (`01-RESEARCH.md:336-360,435-445,621-634`; `docs/SRS.md:746-773`) |
| Mobile Flutter 3.50.1 (`mobile/**`) | config / component / provider / service / store / model / test | event-driven / request-response / CRUD / transform | Greenfield unified Android/iOS shell & Drift/SecureStorage boundary (`01-RESEARCH.md:361-387,447-456,637-669`; `docs/SRS.md:641-695`) |

---

## Metadata

**Analog search scope:** Entire `/Users/rafi/Documents/PROJECTS/SAIC CAMPUS` working tree (`git ls-files`, `git status --short`, directory walk) plus canonical docs (`01-CONTEXT.md`, `01-RESEARCH.md`, `01-VALIDATION.md`, `docs/SRS.md`, `docs/PHASE_00_AUDIT.md`, `GEMINI.md`, `.gitignore`, `.planning/config.json`).
**Existing application source files scanned:** 0 (greenfield Phase 1 repository; 1 git-tracked research artifact + untracked documentation/config files).
**Pattern extraction date:** 2026-11-26
