# SAIC CAMPUS

Centralized digital campus management platform for SAIC Institute of Management and Technology. It connects students, teachers, and college administration across three coordinated surfaces backed by a single API-first NestJS service and PostgreSQL 17 database.

## Capabilities

- **Authentication & RBAC:** Argon2id password hashing, JWT access tokens with rotating opaque refresh sessions, and permission-based access control (`STUDENT`, `TEACHER`, `ADMIN`, `SUPER_ADMIN`).
- **Student Onboarding & Verification:** Student registration with college ID image upload, private signed-URL storage access, and transactional admin review/approval/rejection workflows.
- **Teacher Provisioning & Scoping:** Admin-driven teacher account creation (invite token or initial password), section/subject-offering assignments, and granular permission grants.
- **Academic Structure:** Programs (Diploma and BSc), departments, academic sessions, terms, batches, sections, subjects, and subject offerings.
- **Academic Operations:** Class routines, attendance sessions and student attendance summaries, study materials, assignments and grading, notices, and configurable grading scales with exam marks and published results.

## Architecture & Stack

| Component | Path | Stack |
| :--- | :--- | :--- |
| REST API | `backend/` | NestJS 12, TypeScript, Prisma 7, PostgreSQL 17, Swagger/OpenAPI, Vitest |
| Admin Portal | `admin-web/` | Next.js 16 (App Router BFF), React 19, TypeScript, Tailwind CSS 4, `openapi-fetch`, Vitest |
| Mobile App | `mobile/` | Flutter 3.50 / Dart 3.14, Riverpod, GoRouter, Dio, Drift, `flutter_secure_storage` |
| Scripts & Docs | `scripts/`, `docs/` | Database lifecycle scripts, secret hygiene checks, OpenAPI contract checks, SRS |

## Prerequisites

- **Node.js:** `>= 22.0.0` (with npm workspaces)
- **PostgreSQL:** PostgreSQL 17
- **Flutter / Dart:** Flutter `3.50.x` / Dart `3.14.x` (for mobile development)

## Environment Configuration

Copy the example templates and replace placeholder secrets before running locally:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp admin-web/.env.example admin-web/.env.local
```

Key environment files:
- `.env.example` — Root PostgreSQL binary/data paths and `DATABASE_URL` / `TEST_DATABASE_URL`.
- `backend/.env.example` — API port (`3001`), CORS origins, local/S3 storage settings, JWT secrets/TTLs, optional `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, and `DEMO_LOGIN_ENABLED=false` (local development only).
- `admin-web/.env.example` — `API_BASE_URL`, `SESSION_SECRET`, and `COOKIE_SECURE`.

## Local Development Setup

### 1. Install Dependencies & Start Database

```bash
npm install
npm run db:start
npm run db:setup
npm -w backend run prisma:generate
npm -w backend run db:seed
```

### 2. Run the Backend API

```bash
npm -w backend run start:dev
```

The API listens on `http://localhost:3001/api/v1` with Swagger docs at `http://localhost:3001/api/v1/docs` and health status at `GET /api/v1/health`.

### 3. Run the Admin Web Portal

```bash
npm -w admin-web run dev
```

The Admin Portal runs at `http://localhost:3000`.

### 4. Run the Flutter Mobile App

```bash
cd mobile
flutter pub get
flutter run
```

By default, local development builds target `http://10.0.2.2:3001/api/v1` on Android emulators and `http://localhost:3001/api/v1` on iOS simulators. Override for physical devices or remote environments with:

```bash
flutter run --dart-define=API_BASE_URL=https://your-api-host/api/v1
```

## Verification & Testing

For cPanel CloudLinux Node.js Selector deployment, see [docs/CLOUDLINUX_NODEJS_SETUP.md](docs/CLOUDLINUX_NODEJS_SETUP.md).

Run checks from the repository root:

```bash
npm run verify:static   # Secret hygiene, Prisma generate, ESLint, Prettier, TypeScript, OpenAPI sync
npm run verify:backend  # Test DB migrations, unit tests, e2e tests, and NestJS build
npm run verify:web      # Admin Web unit tests and Next.js production build
npm run verify:mobile   # Flutter static analysis and widget/unit tests
```
