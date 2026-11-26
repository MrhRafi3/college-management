# SAIC CAMPUS

## What This Is

SAIC CAMPUS is a centralized digital campus management and academic companion platform built exclusively for SAIC Institute of Management and Technology. It connects students, teachers, and college administration across three coordinated surfaces powered by a single API-first backend: a unified Flutter mobile application (Android & iOS, serving both Student and Teacher experiences via role-based navigation and permissions) and a responsive Next.js Admin Web Portal, backed by a modular NestJS REST API and PostgreSQL 17.

## Core Value

Verified students and authorized teachers always see accurate, strictly scoped academic information — routines, attendance, assignments, resources, notices, and results — while college administration retains transactional, auditable control over verification, academic structures, and publication.

## Requirements

### Validated

- ✓ **Phase 00 Environment & Repo Audit** — Git repo initialized at `/Users/rafi/Documents/PROJECTS/SAIC CAMPUS`, toolchain verified (`Flutter 3.50.1`, `Dart 3.14.0`, `Android SDK 36.0.0`, `Xcode 27.2`, `Node.js v26.13.1`, `npm 11.20.0`, `GSD Core 1.23.0`, `graphifyy v0.9.120`), native `arm64` `postgresql@17` (`17.12`) installed on-demand, and SRS saved to [SRS.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/SRS.md) — Phase 00

### Active

- [ ] **Monorepo & API-First Foundation:** Coordinated `mobile/`, `backend/`, `admin-web/`, and `docs/` workspace using `npm`, NestJS (`/api/v1` + Prisma ORM + OpenAPI/Swagger), Next.js Admin Web, Flutter (Riverpod + GoRouter + Drift), PostgreSQL 17, private storage adapter, logging, and CI checks.
- [ ] **Database-Driven Academic Hierarchy:** Institution config, Diploma (12 departments) and BSc (5 departments) programs, sessions, terms/semesters, batches, sections, subjects, subject offerings, student enrollments, and teacher assignments managed purely from PostgreSQL without hardcoded structure.
- [ ] **Identity, Verification & Granular RBAC:** Student self-registration with College ID image upload, transactional duplicate-ID prevention, admin approval/rejection/correction loop, teacher invite-only onboarding, and server-enforced permission guards (`student.verify`, `routine.manage`, `attendance.manage`, `result.publish`, etc.).
- [ ] **Bilingual & Accessible UI Core:** Full Bangla (`bn`) and English (`en`) localization, Light/Dark themes, placeholder branding tokens (pending official SAIC assets), student/teacher/admin dashboards, profile management, and role-based navigation.
- [ ] **Academic Operations:** Conflict-checked class & exam routines (including cancellations/reschedules), idempotent attendance sessions & audit history, assignments with submissions/grading/feedback, categorized study resources with signed/authenticated file access, and configurable Diploma vs BSc grading/result publication.
- [ ] **Targeted Notices & Notifications:** Draft/Scheduled/Published/Archived notices with audience targeting, push (FCM) and in-app notification center, deep links, preferences, and duplicate-retry prevention.
- [ ] **Verification, Security & Release Readiness:** Automated unit/integration/RBAC/widget tests covering all 12 SRS critical acceptance scenarios, offline caching, low-end Android profiling, backup/recovery verification, and staging-to-production release checklists.

### Out of Scope

- **Campus community and group chat** — Explicitly deferred past MVP in SRS Part 16 until core academic adoption stabilizes.
- **AI Campus Assistant** — Explicitly deferred past MVP in SRS Part 16.
- **Digital fee payment & financial gateway** — Explicitly deferred past MVP in SRS Part 16.
- **Online examination / proctoring system** — Explicitly deferred past MVP in SRS Part 16.
- **Advanced analytics, student marketplace, event registration, QR attendance, alumni network, parent/guardian portal** — Explicitly deferred past MVP in SRS Part 16.
- **Microservices architecture** — Explicitly prohibited in SRS §6.3 and §11.4 without demonstrated operational need; start with a modular NestJS monolith.

## Context

- **Source Specification:** [docs/SRS.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/SRS.md) (v1.0, Parts 01–16) and [docs/PHASE_00_AUDIT.md](file:///Users/rafi/Documents/PROJECTS/SAIC%20CAMPUS/docs/PHASE_00_AUDIT.md).
- **Hardware & Runtime Environment:** Apple MacBook Air M1 (`arm64`, 8 GB Unified Memory, macOS `27.2.1`). Services such as `postgresql@17` are run on-demand rather than as always-on daemons to preserve memory.
- **Academic Context:** Two initial programs at SAIC Institute of Management and Technology — **Diploma Engineering** (12 departments: `CST`, `CT`, `ET`, `MT`, `ENT`, `AT`, `AMT`, `RAC`, `FT`, `TT`, `EMT`, `MRT`) and **BSc Engineering** (5 departments: `CSE`, `EEE`, `CE`, `ME`, `ECE`), each supporting independent configurable term/grading structures.

## Constraints

- **Database:** PostgreSQL 17 (`arm64` native via Homebrew `postgresql@17`) with Prisma ORM, UUID PKs, UTC `TIMESTAMPTZ` storage, explicit FKs/indexes, and transactional guards on sensitive workflows.
- **Branding Integrity (SRS §10.1):** Do not invent official SAIC logos or claim unofficial brand colors are approved; isolate theme tokens (`SaicTheme`) for clean swap when official assets arrive.
- **Grading Configurability (SRS §4.7):** Never assume identical grading rules across Diploma and BSc; model assessment/grading schemas in the database.
- **Security & Privacy (SRS §8.10, §11.3):** Sensitive student College ID images and private attachments must never use public unauthenticated URLs; passwords/tokens must never reside in ordinary Drift tables; server enforces all ownership and RBAC checks.
- **Release Safety (SRS §13.3):** Production deployments, external billing, production migrations, and store publication require explicit human approval.

## Key Decisions

| Decision | Rationale | Outcome |
|---|---|---|
| Single monorepo (`mobile/`, `backend/`, `admin-web/`, `docs/`) using `npm` | Coordinates Flutter, NestJS, and Next.js contracts and shared CI cleanly; `npm 11.20.0` is verified locally | — Pending |
| NestJS modular monolith + Prisma ORM + PostgreSQL 17 | Matches SRS §6.3 monolith constraint, delivers typed migrations/transactions, and avoids Docker overhead on 8 GB M1 | — Pending |
| Native `arm64` Homebrew `postgresql@17` (on-demand) | Avoids Docker RAM overhead on 8 GB M1 while matching production PostgreSQL 17 semantics | ✓ Good (installed) |
| Pluggable storage adapter (local disk dev / S3-compatible prod) | Enables secure signed/authenticated file handling locally without external cloud lock-in during early phases | — Pending |
| Neutral placeholder branding & configurable grading schemas | Honors SRS §10.1 and §4.7 until official SAIC branding assets and Diploma/BSc grading rules are provided | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-11-26 after Phase 00 audit and GSD project initialization*
