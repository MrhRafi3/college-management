# Graph Report - SAIC CAMPUS  (2026-11-26)

## Corpus Check
- Corpus is ~11,692 words - fits in a single context window. You may not need a graph.

## Summary
- 156 nodes · 331 edges · 8 communities
- Extraction: 72% EXTRACTED · 27% INFERRED · 1% AMBIGUOUS · INFERRED: 90 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Monorepo & Foundation Architecture
- Academic Hierarchy & RBAC
- Database, Security & QA
- Operations, Notices & Storage
- Bilingual UI & Branding
- Programs, Exams & Results
- Roadmap & Staged Release
- MVP Scope & Future Services

## God Nodes (most connected - your core abstractions)
1. `Phase 00 — Repository and Environment Audit` - 20 edges
2. `Phase 1: Architecture and Foundation` - 12 edges
3. `SAIC CAMPUS Phased Roadmap (ROADMAP.md)` - 11 edges
4. `Phase 2: Academic Database and Authentication` - 11 edges
5. `Phase 3: Mobile Application and Admin Core` - 11 edges
6. `Examination & Configurable Results System` - 10 edges
7. `SAIC CAMPUS` - 9 edges
8. `Phase 8: Performance, Security and Testing` - 9 edges
9. `Database-Driven Academic Hierarchy` - 8 edges
10. `Student Enrollment` - 8 edges

## Surprising Connections (you probably didn't know these)
- `SAIC CAMPUS Digital Campus Management Platform` --semantically_similar_to--> `SAIC CAMPUS`  [EXTRACTED] [semantically similar]
  .planning/PROJECT.md → docs/SRS.md
- `Unified Flutter Mobile App (Student & Teacher, Riverpod, GoRouter, Drift)` --semantically_similar_to--> `Unified Flutter Mobile Application`  [EXTRACTED] [semantically similar]
  .planning/PROJECT.md → docs/SRS.md
- `Modular Monolith NestJS REST API (/api/v1, Prisma ORM, PostgreSQL 17)` --semantically_similar_to--> `NestJS Modular Backend`  [EXTRACTED] [semantically similar]
  .planning/PROJECT.md → docs/SRS.md
- `EXAM-01: Examination Management, Schedules, and Student/Admin Exam Routine Views` --implements--> `Examination & Configurable Results System`  [INFERRED]
  .planning/REQUIREMENTS.md → docs/SRS.md
- `GEMINI Embedded Project Summary and Constraints (Source: PROJECT.md)` --semantically_similar_to--> `Core Value: Strictly Scoped Academic Information and Auditable Admin Control`  [EXTRACTED] [semantically similar]
  GEMINI.md → .planning/PROJECT.md

## Hyperedges (group relationships)
- **SAIC CAMPUS Multi-Platform System Architecture** — docs_srs_flutter_mobile_app, docs_srs_nextjs_admin_portal, docs_srs_nestjs_backend, docs_srs_postgresql_database, docs_srs_private_object_storage, docs_srs_background_jobs_fcm [EXTRACTED 1.00]
- **Student Registration and Admin Verification Flow** — docs_srs_student_role, docs_srs_student_registration_workflow, docs_srs_account_statuses, docs_srs_duplicate_registration_prevention, docs_srs_admin_role, docs_srs_private_object_storage [EXTRACTED 1.00]
- **Enrollment-Anchored Academic Operations** — docs_srs_subject_offering, docs_srs_student_enrollment, docs_srs_teacher_assignment, docs_srs_class_routine_management, docs_srs_attendance_management, docs_srs_assignment_management, docs_srs_examination_and_results [EXTRACTED 1.00]

## Communities (8 total, 0 thin omitted)

### Community 0 - "Monorepo & Foundation Architecture"
Cohesion: 0.11
Nodes (26): SAIC CAMPUS Project Charter (PROJECT.md), Unified Flutter Mobile App (Student & Teacher, Riverpod, GoRouter, Drift), Modular Monolith NestJS REST API (/api/v1, Prisma ORM, PostgreSQL 17), Responsive Next.js Admin Web Portal, Validated Requirement: Phase 00 Environment and Repo Audit, SAIC CAMPUS Digital Campus Management Platform, ARCH-01: Monorepo Structure and .env.example Templates, ARCH-02: NestJS Modular Monolith (/api/v1, DTO Validation, Logging, Swagger) (+18 more)

### Community 1 - "Academic Hierarchy & RBAC"
Cohesion: 0.12
Nodes (30): ACAD-01: Database-Driven Academic Hierarchy (Diploma 12 + BSc 5 Departments), ACAD-02: Student Enrollments and Teacher-Subject-Class Assignments, ACMG-01: Admin Web Academic Hierarchy CRUD Workflows with Dependency Checks, AUTH-01: Granular RBAC Roles, Permissions, and Server-Side Guards, AUTH-03: Invite-Only Teacher Account Onboarding, DASH-01: Student Auth/Onboarding Screens and Verified-Only Student Home Dashboard, DIRC-01: Teacher Directory Public Academic Fields and Private Contact Isolation, PROF-01: Profile Management with Immutable Student Academic Fields and Admin User Management (+22 more)

### Community 2 - "Database, Security & QA"
Cohesion: 0.13
Nodes (18): ARCH-03: PostgreSQL 17 + Prisma Schema Foundation (UUID PKs, UTC Timestamps, Migrations), ARCH-05: Flutter Mobile App Scaffold (Riverpod, GoRouter, Drift Persistence Boundary), AUTH-02: Password Hashing, JWT Access, Rotating Refresh Tokens, and Rate-Limited Auth, PERF-01: Offline Drift Caching for Read-Only Academic Data Without Token Storage, PERF-02: Performance Validation (Warm < 2s, Cached < 1s, 60 FPS, API P95 < 500ms, Low-End Android), QUAL-01: Automated Test Suite Covering 12 SRS Critical Acceptance Scenarios (SRS §12.4), RELY-01: PostgreSQL Backup and Recovery Procedure Verified via Restore Test, SECR-01: RBAC and Signed File Isolation Audit with audit_logs (+10 more)

### Community 3 - "Operations, Notices & Storage"
Cohesion: 0.16
Nodes (21): ARCH-04: Private Object Storage Abstraction (Local Disk Dev / S3 Signed Access), ASGN-01: Teacher Assignment Creation, File Validation, Publishing, and Grading, ASGN-02: Student Cohort Assignment Submissions, Lifecycle Statuses, and Marks/Feedback, ATND-01: Teacher Attendance Sessions (Assigned Only, Idempotent Submit, Audit Corrections), ATND-02: Student Self-Scoped Attendance Summary, History, and Shortage Notifications, NOTC-01: Notice Management (8 SRS Categories, Lifecycle, Attachments, Granular Targeting), NOTF-01: In-App Notification Center (Read/Unread, Deep Links, Preferences Across 12 SRS Events), NOTF-02: FCM Push Notification Pipeline and Retry Idempotency (+13 more)

### Community 4 - "Bilingual UI & Branding"
Cohesion: 0.14
Nodes (12): DASH-02: Teacher Auth, Teaching Dashboard, and Role-Based Mobile Navigation, DASH-03: Admin Web Dashboard (Stats, Pending Verification Metrics, Activity Feed), UIUX-01: Tokenized SaicTheme Branding Architecture with Light and Dark Themes, UIUX-02: Full Bangla (bn) and English (en) Localization with Immutable Academic Codes, UIUX-03: Accessibility Baseline (Font Scaling, Contrast, Screen Readers, Small Android Screens), Phase 3: Mobile Application and Admin Core, Bangla (bn) and English (en) Localization with Immutable Department Codes, Admin Web Screen Specification (+4 more)

### Community 5 - "Programs, Exams & Results"
Cohesion: 0.27
Nodes (10): Academic Context: Diploma Engineering (12 Depts) and BSc Engineering (5 Depts), EXAM-01: Examination Management, Schedules, and Student/Admin Exam Routine Views, RESL-01: Configurable Database Grading Rules Supporting Diploma vs BSc, RESL-02: Approval-Gated Transactional Result Publication (result.publish), Phase 7: Study Resources and Results, SAIC Institute of Management and Technology, BSc Engineering Program, Diploma Engineering Program (+2 more)

### Community 6 - "Roadmap & Staged Release"
Cohesion: 0.31
Nodes (7): DEPL-01: Isolated Staging Environment Setup and Deployment, DEPL-02: Admin Training Guide, Teacher Onboarding Checklist, and Pilot Feedback Workflow, DEPL-03: Production Deployment Checklists, Monitoring Alerts, Release Builds, and Human Approval Gates, SAIC CAMPUS Phased Roadmap (ROADMAP.md), Phase 9: Pilot and Production Release, Environment Isolation & Staged Release Strategy, Ten-Phase Development Roadmap (Phase 00-09)

### Community 7 - "MVP Scope & Future Services"
Cohesion: 0.25
Nodes (8): Out of Scope for MVP: Chat, AI Assistant, Digital Fee Payment, Online Exams, Analytics, Portals, CAMP-01: v2 Digital Student ID Card Screen and Campus/Department Info Pages, CAMP-02: v2 Academic FAQ and Lost-and-Found Modules, CAMP-03: v2 Event Management and Registration, CAMP-04: v2 QR-Based Attendance, CAMP-05: v2 Future Expansion Modules (Chat, AI Assistant, Fee Payment, Online Exams, Portals), Optional Campus Services, SAIC CAMPUS

## Ambiguous Edges - Review These
- `Student Registration & Verification Workflow` → `Background Jobs & FCM Push Pipeline`  [AMBIGUOUS]
  docs/SRS.md · relation: calls
- `Optional Campus Services` → `Mobile Application Screen Specification`  [AMBIGUOUS]
  docs/SRS.md · relation: conceptually_related_to
- `Modular API-First Monolith Architecture` → `Ten-Phase Development Roadmap (Phase 00-09)`  [AMBIGUOUS]
  docs/SRS.md · relation: conceptually_related_to

## Knowledge Gaps
- **8 isolated node(s):** `SAIC CAMPUS Requirements Specification (REQUIREMENTS.md)`, `UIUX-03: Accessibility Baseline (Font Scaling, Contrast, Screen Readers, Small Android Screens)`, `DEPL-02: Admin Training Guide, Teacher Onboarding Checklist, and Pilot Feedback Workflow`, `CAMP-01: v2 Digital Student ID Card Screen and Campus/Department Info Pages`, `CAMP-02: v2 Academic FAQ and Lost-and-Found Modules` (+3 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 10 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `SAIC CAMPUS Phased Roadmap (ROADMAP.md)` connect `Roadmap & Staged Release` to `Monorepo & Foundation Architecture`, `Academic Hierarchy & RBAC`, `Database, Security & QA`, `Operations, Notices & Storage`, `Bilingual UI & Branding`, `Programs, Exams & Results`?**
  _High betweenness centrality (0.225) - this node is a cross-community bridge._
- **What connects `SAIC CAMPUS Requirements Specification (REQUIREMENTS.md)`, `UIUX-03: Accessibility Baseline (Font Scaling, Contrast, Screen Readers, Small Android Screens)`, `DEPL-02: Admin Training Guide, Teacher Onboarding Checklist, and Pilot Feedback Workflow` to the rest of the system?**
  _8 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Monorepo & Foundation Architecture` be split into smaller, more focused modules?**
  _Cohesion score 0.11491935483870967 - nodes in this community are weakly interconnected._
- **Why does `Phase 00 — Repository and Environment Audit` connect `Monorepo & Foundation Architecture` to `Operations, Notices & Storage`, `Bilingual UI & Branding`, `Programs, Exams & Results`, `Roadmap & Staged Release`?**
  _High betweenness centrality (0.214) - this node is a cross-community bridge._
- **Should `Academic Hierarchy & RBAC` be split into smaller, more focused modules?**
  _Cohesion score 0.12043010752688173 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Student Registration & Verification Workflow` and `Background Jobs & FCM Push Pipeline`?**
  _Edge tagged AMBIGUOUS (relation: calls) - confidence is low._
- **What is the exact relationship between `Optional Campus Services` and `Mobile Application Screen Specification`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._