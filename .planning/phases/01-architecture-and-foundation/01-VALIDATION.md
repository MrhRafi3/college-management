---
phase: "01"
slug: "architecture-and-foundation"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-26"
---

# Phase 01 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|---|---|
| **Framework** | `Vitest ^5.1.2` (`backend/` + `admin-web/`) & `flutter_test` (`mobile/`, Flutter `3.50.1`) |
| **Config file** | `none — Wave 0 installs` (`backend/vitest.config.ts`, `backend/vitest.config.e2e.ts`, `admin-web/vitest.config.mts`, `mobile/pubspec.yaml`) |
| **Quick run command** | `npm run test:quick` (`vitest run` unit specs + `flutter test`) |
| **Full suite command** | `npm run verify` (`lint`, `format:check`, `typecheck`, `openapi:check`, `backend` unit+e2e against `saic_campus_test`, `admin-web` test+build, `flutter analyze` + `flutter test`) |
| **Estimated runtime** | ~45 seconds |

---

## Sampling Rate

- **After every task commit:** Run workspace quick check (`npm -w backend run test`, `npm -w admin-web run test`, or `cd mobile && flutter analyze && flutter test`)
- **After every plan wave:** Run `npm run db:start && npm run verify && npm run db:stop`
- **Before `/gsd-verify-work`:** Full `npm run verify` suite must be green (zero persistent `postgresql@17` daemon left running on M1 8 GB host)
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---|---|---|---|---|---|---|---|---|---|
| 01-01-01 | 01 | 1 | ARCH-01 | T-01-01 | No `.env` or secret committed; workspace resolution clean | script / smoke | `node scripts/verify-clean-secrets.mjs` | ❌ W0 | ⬜ pending |
| 01-02-01 | 02 | 2 | ARCH-02 | T-01-02 | ValidationPipe whitelist + Pino redaction + uniform error envelope | unit + e2e | `npm -w backend run test && npm -w backend run test:e2e` | ❌ W0 | ⬜ pending |
| 01-02-02 | 02 | 2 | ARCH-03 | T-01-03 | Prisma 7 `PrismaPg` migrates cleanly on `saic_campus_test` with UUID PKs & UTC `TIMESTAMPTZ` | integration | `npm run db:test:migrate && npm -w backend run test:e2e` | ❌ W0 | ⬜ pending |
| 01-02-03 | 02 | 2 | ARCH-04 | T-01-04 | Magic-byte MIME + 5MB/25MB caps + path containment + 5m HMAC signed URL (`timingSafeEqual`) | unit + e2e | `npm -w backend run test -- storage && npm -w backend run test:e2e -- storage` | ❌ W0 | ⬜ pending |
| 01-03-01 | 03 | 2 | ARCH-06 | T-01-05 | AES-256-GCM sealed `HttpOnly` cookie, 8h idle / 24h max, CSRF Origin check, single-flight refresh lock | unit + build | `npm -w admin-web run test && npm -w admin-web run typecheck && npm -w admin-web run build` | ❌ W0 | ⬜ pending |
| 01-04-01 | 04 | 2 | ARCH-05 | T-01-06 | Drift tables exclude credentials/tokens; `flutter_secure_storage` boundary isolated; DTO parses `/api/v1` envelope | widget + unit | `cd mobile && flutter analyze && flutter test` | ❌ W0 | ⬜ pending |
| 01-05-01 | 05 | 3 | ARCH-07 | T-01-07 | End-to-end `npm run verify` + OpenAPI freshness check + `.github/workflows/ci.yml` validation | full suite | `npm run verify` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Root `package.json`, `eslint.config.mjs`, `.prettierrc.json`, `scripts/db.mjs`, `scripts/verify-clean-secrets.mjs`, `.env.example`
- [ ] `backend/vitest.config.ts`, `backend/vitest.config.e2e.ts`, `backend/test/health.e2e-spec.ts`, `backend/src/storage/storage.spec.ts`
- [ ] `admin-web/vitest.config.mts`, `admin-web/vitest.setup.ts`, `admin-web/src/lib/session-cookie.test.ts`
- [ ] `mobile/test/app_smoke_test.dart`, `mobile/test/secure_boundary_test.dart`, `mobile/test/api_envelope_dto_test.dart`
- [ ] `.github/workflows/ci.yml`

*(Note: Task IDs in Per-Task Verification Map align with Wave 0–3 plans created by `gsd-planner`.)*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|---|---|---|---|
| Optional macOS iOS Simulator / Xcode build verification | ARCH-05 | CI runs `ubuntu-latest` without macOS runner | Run `cd mobile && flutter build ios --no-codesign` on macOS when verifying native iOS Pods/Xcode 27.2 compilation |
| Supply-chain `[SUS]` npm manifest review | ARCH-01 | 31 mainstream packages triggered `<30d` timestamp check (`@swc/core` has `postinstall`) | Review pinned `package.json` manifests + `@swc/core` `postinstall.js` at Wave 1 checkpoint before executing `npm install` |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
