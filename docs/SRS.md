# SAIC CAMPUS
## Software Requirements Specification (SRS) & Technical Development Blueprint

**Product:** SAIC CAMPUS  
**Institution:** SAIC Institute of Management and Technology  
**Document Version:** 1.0  
**Status:** Proposed — Development Planning  
**Platforms:** Android, iOS, Admin Web  
**Languages:** Bangla and English  
**Primary Users:** Students and Teachers  
**System Administrator:** College Administration

---

# PART 01 — PRODUCT OVERVIEW

## 1.1 Product Vision

SAIC CAMPUS is a centralized digital campus management and academic companion platform designed exclusively for SAIC Institute of Management and Technology.

The platform will connect students, teachers and college administration through a unified system.

It will provide:

- Academic information management.
- Class and examination schedules.
- Student attendance.
- Assignments and study resources.
- Official notices and announcements.
- Student and teacher profiles.
- Administrative management.
- Real-time notifications.
- Academic progress tracking.

The system must prioritize simplicity, speed, reliability, security and accessibility.

## 1.2 Product Goals

1. Digitize essential academic activities.
2. Provide students with easy access to academic information.
3. Help teachers manage classes and academic responsibilities.
4. Centralize college announcements and academic resources.
5. Reduce unnecessary manual communication.
6. Provide administrators with centralized control.
7. Support future expansion without major architectural changes.

## 1.3 Product Scope

The product consists of three primary applications:

**A. Student Mobile Application**
- Android and iOS.
- Student registration and verification.
- Academic dashboard.
- Routine, attendance, assignments and results.
- Notices and learning resources.
- Profile and notifications.

**B. Teacher Mobile Application**
- Android and iOS.
- Teacher authentication.
- Teaching dashboard.
- Assigned classes and schedules.
- Attendance management.
- Assignments and learning materials.
- Authorized routine and notice management.

Student and Teacher experiences will use one Flutter application with role-based navigation and permissions.

**C. Admin Web Portal**
- Centralized administration.
- Student and teacher management.
- Academic configuration.
- Verification management.
- Routine and examination management.
- Notice publishing.
- Academic records and reporting.
- System configuration and audit logs.

---

# PART 02 — ACADEMIC STRUCTURE

## 2.1 Institution

SAIC Institute of Management and Technology

The institution will initially support two academic programs.

## 2.2 Diploma Engineering Departments

| No. | Department | Code |
|---|---|---|
| 1 | Computer Science & Technology | CST |
| 2 | Civil Technology | CT |
| 3 | Electrical Technology | ET |
| 4 | Mechanical Technology | MT |
| 5 | Electronics Technology | ENT |
| 6 | Architecture Technology | AT |
| 7 | Automobile Technology | AMT |
| 8 | Refrigeration & Air Conditioning | RAC |
| 9 | Food Technology | FT |
| 10 | Telecommunication Technology | TT |
| 11 | Electromedical Technology | EMT |
| 12 | Marine Technology | MRT |

## 2.3 BSc Engineering Departments

| No. | Department | Code |
|---|---|---|
| 1 | Computer Science & Engineering | CSE |
| 2 | Electrical & Electronic Engineering | EEE |
| 3 | Civil Engineering | CE |
| 4 | Mechanical Engineering | ME |
| 5 | Electronics & Communication Engineering | ECE |

## 2.4 Academic Hierarchy

```text
Institution
│
├── Academic Programs
│   │
│   ├── Diploma Engineering
│   │   ├── 12 Departments
│   │   └── Configurable Semesters
│   │
│   └── BSc Engineering
│       ├── 5 Departments
│       └── Configurable Semesters / Years
│
├── Academic Sessions
│
├── Batches
│
├── Sections
│
├── Subjects
│
├── Student Enrollments
│
└── Teacher Assignments
```

Academic structures must be database-driven.

Do not hardcode department, semester, session, batch, section or subject information in application source code.

Administrators must be able to create, update, deactivate and manage academic structures through the Admin Portal.

The system must support different academic structures for Diploma and BSc programs.

---

# PART 03 — USER ROLES AND AUTHENTICATION

## 3.1 Primary User Roles

### Student
- Self-registration using College ID.
- Academic identity verification.
- Personal academic dashboard.
- Access to assigned academic information.
- View routine, attendance, results and notices.
- Submit assignments.
- Access learning resources.

### Teacher
- Secure teacher authentication.
- Assigned class management.
- View teaching schedule.
- Manage attendance for authorized classes.
- Create and evaluate assignments.
- Upload learning materials.
- Manage authorized class routines.
- Publish authorized notices.

### Admin
- Full administrative access according to assigned administrative permissions.
- Verify students and teachers.
- Manage academic structures.
- Manage student and teacher accounts.
- Manage academic activities.
- Publish official notices and results.
- View reports and audit logs.

The application should support granular administrative permissions, not just a single unrestricted admin account.

## 3.2 Student Registration Workflow

1. Student installs the application.
2. Student selects Student Registration.
3. Student enters:
   - Full name.
   - Email address.
   - Phone number.
   - Password.
   - Student ID number.
   - Academic program.
   - Department.
   - Session.
   - Semester.
   - Batch and section, where applicable.
4. Student uploads College ID card images.
5. Student verifies their email or phone through the configured verification mechanism.
6. Student submits the registration request.
7. Account enters Pending Verification status.
8. Admin reviews the submitted information.
9. Admin approves or rejects the application.
10. Approved student receives Verified status and full authorized academic access.

## 3.3 Account Statuses

- Incomplete
- Pending Verification
- Under Review
- Verified
- Rejected
- Suspended
- Deactivated

Only Verified students can access protected academic information.

Rejected students must receive a rejection reason and an opportunity to correct and resubmit their application.

## 3.4 Duplicate Registration Prevention

- Student ID must be unique within the institution.
- A verified Student ID cannot be reused for another student account.
- Pending applications must also be checked for duplicates.
- Admin must be able to identify conflicting registrations.
- Approval must be performed transactionally to prevent duplicate verification.

## 3.5 Teacher Account Registration

Teachers should not receive unrestricted self-registration.

Recommended workflow:

1. Admin creates or invites a teacher account.
2. Teacher receives a secure invitation.
3. Teacher sets login credentials.
4. Teacher completes their profile.
5. Admin assigns department, subjects and classes.
6. Teacher account becomes active.

---

# PART 04 — FUNCTIONAL REQUIREMENTS

## 4.1 Student Dashboard

The student dashboard must show personalized academic information.

Required widgets:

- Welcome message.
- Student profile summary.
- Today's classes.
- Next class.
- Class location.
- Attendance overview.
- Pending assignments.
- Upcoming examinations.
- Latest notices.
- Important announcements.

Dashboard data must be filtered using the authenticated student's enrollment and academic assignments.

## 4.2 Class Routine Management

Requirements:

- Weekly timetable.
- Subject name and code.
- Teacher name.
- Class start and end time.
- Classroom or lab location.
- Class type.
- Routine update notifications.
- Cancelled class status.
- Rescheduled class status.
- Effective date for schedule changes.

Teachers may create or update routines only when authorized by Admin.

The system must detect:
- Teacher schedule conflicts.
- Classroom conflicts.
- Duplicate schedule entries.
- Invalid time ranges.
- Conflicts between recurring and exceptional schedules.

Admin must retain final control over official routine publication.

## 4.3 Attendance Management

Teacher functionality:

- View assigned classes.
- Open attendance session.
- View enrolled students.
- Mark Present, Absent or Late.
- Save attendance.
- Submit attendance.
- Correct attendance with permission.

Student functionality:

- View subject-wise attendance.
- View total attendance.
- View attendance percentage.
- View attendance history.
- Receive attendance shortage notifications.

Attendance must have an audit history.

Teachers must not modify attendance for unassigned classes.

## 4.4 Assignment Management

Teacher functionality:

- Create assignments.
- Add title and description.
- Select program, department, semester, batch and section.
- Set deadline.
- Attach files.
- Publish assignments.
- Review submissions.
- Provide marks and feedback.

Student functionality:

- View assignments.
- Download attachments.
- Upload submissions.
- View submission status.
- View deadline.
- Receive feedback and marks.

Submission statuses:

- Not Submitted
- Submitted
- Late Submitted
- Under Review
- Graded
- Returned for Revision

File uploads must enforce file-type and size restrictions.

## 4.5 Study Material Management

Supported resources:

- PDF.
- Images.
- Documents.
- Presentation files.
- Approved educational resources.

Resources must be categorized by:

- Program.
- Department.
- Semester.
- Subject.
- Academic session.
- Resource type.

Teachers can upload resources for authorized classes or subjects.

Admin can approve, remove or archive resources.

## 4.6 Notice Management

Notice categories:

- General Notice.
- Academic Notice.
- Examination Notice.
- Department Notice.
- Class Notice.
- Holiday Notice.
- Event Announcement.
- Emergency Announcement.

Notice audience options:

- Everyone.
- Students.
- Teachers.
- Diploma Students.
- BSc Students.
- Specific Department.
- Specific Semester.
- Specific Batch.
- Specific Section.

Required notice fields:

- Title.
- Description.
- Category.
- Audience.
- Attachments.
- Publication date.
- Expiration date.
- Priority.
- Publication status.
- Author.

Notices must support Draft, Scheduled, Published and Archived states.

## 4.7 Examination and Results

Examination management:

- Examination name.
- Examination type.
- Program.
- Department.
- Semester.
- Batch.
- Subject.
- Examination date.
- Time.
- Room.
- Instructions.

Result management:

- Subject-wise marks.
- Assessment type.
- Grade and grade points where applicable.
- Semester result.
- Published result history.

Important:

The grading structure must be configurable according to the institution's applicable academic regulations.

The system must not assume identical grading rules for Diploma and BSc.

Official results must not become visible before authorized publication.

## 4.8 Teacher Directory

Students may view approved teacher information.

Fields:

- Name.
- Profile image.
- Designation.
- Department.
- Academic qualification, if provided.
- Official institutional email, if provided.
- Assigned subjects.

Private personal contact information must not be publicly exposed.

## 4.9 Campus Services

Future modules:

- Event management.
- Lost and Found.
- Campus information.
- Department information.
- Student digital ID.
- Academic FAQ.
- Campus community.

These modules should remain optional until the core academic system is stable.

## 4.10 Notification System

Notification events:

- Registration submitted.
- Verification approved.
- Verification rejected.
- New notice published.
- Routine updated.
- Class cancelled.
- Assignment published.
- Assignment deadline approaching.
- Assignment graded.
- Attendance updated.
- Examination announced.
- Result published.

Requirements:

- Push notifications.
- In-app notification center.
- Read/unread status.
- Deep links to relevant pages.
- User notification preferences.
- Audience-specific delivery.

Never send the same notification repeatedly because of retry operations.

---

# PART 05 — APPLICATION SCREEN SPECIFICATION

## 5.1 Mobile Application Screens

### Authentication
1. Splash Screen
2. Onboarding
3. Language Selection
4. Login
5. Student Registration
6. College ID Upload
7. Verification Pending
8. Verification Result
9. Password Recovery

### Student Application
1. Home
2. Academic Routine
3. Examination Routine
4. Attendance
5. Assignments
6. Assignment Details
7. Submission
8. Study Materials
9. Notices
10. Notice Details
11. Teacher Directory
12. Campus Information
13. Digital Student ID
14. Notifications
15. Profile
16. Settings

### Teacher Application
1. Teacher Dashboard
2. My Classes
3. My Routine
4. Class Details
5. Attendance
6. Assignment Management
7. Submission Review
8. Study Material Upload
9. Authorized Routine Management
10. Authorized Notice Management
11. Student List
12. Notifications
13. Teacher Profile
14. Settings

## 5.2 Admin Web Screens

### Dashboard
- Student statistics.
- Teacher statistics.
- Pending verification requests.
- Active departments.
- Current academic session.
- Recent activities.
- Academic overview.

### User Management
- Students.
- Teachers.
- Pending verification.
- Rejected applications.
- Suspended accounts.
- User permissions.

### Academic Management
- Programs.
- Departments.
- Sessions.
- Semesters.
- Batches.
- Sections.
- Subjects.
- Student enrollments.
- Teacher assignments.

### Academic Operations
- Class routines.
- Examination routines.
- Attendance.
- Assignments.
- Study materials.
- Results.
- Notices.

### System Administration
- Notifications.
- Reports.
- Audit logs.
- File management.
- Settings.
- Admin accounts and permissions.

---

# PART 06 — SYSTEM ARCHITECTURE

## 6.1 Architecture Overview

Use a modular, API-first architecture.

```text
                    SAIC CAMPUS
                         |
            ┌────────────┴────────────┐
            |                         |
       Flutter Mobile             Next.js Web
        Android/iOS                Admin Portal
            |                         |
            └────────────┬────────────┘
                         |
                   HTTPS REST API
                         |
                    NestJS Backend
                         |
      ┌──────────────────┼──────────────────┐
      |                  |                  |
 Authentication      Academic          Notifications
    Module           Modules              Module
      |                  |                  |
      └──────────────────┼──────────────────┘
                         |
                  PostgreSQL
                         |
           ┌─────────────┴─────────────┐
           |                           |
      Object Storage             Background Jobs
      Documents/Images            Email/FCM
```

## 6.2 Mobile Architecture

Recommended structure:

```text
mobile/
├── lib/
│   ├── app/
│   │   ├── app.dart
│   │   ├── router/
│   │   └── theme/
│   │
│   ├── core/
│   │   ├── network/
│   │   ├── database/
│   │   ├── localization/
│   │   ├── storage/
│   │   ├── permissions/
│   │   ├── errors/
│   │   └── widgets/
│   │
│   ├── features/
│   │   ├── authentication/
│   │   ├── dashboard/
│   │   ├── academics/
│   │   ├── routine/
│   │   ├── attendance/
│   │   ├── assignments/
│   │   ├── resources/
│   │   ├── notices/
│   │   ├── results/
│   │   ├── notifications/
│   │   ├── profile/
│   │   └── teacher/
│   │
│   └── main.dart
│
├── test/
└── integration_test/
```

Use feature-first architecture with clear separation between:

- Presentation.
- Application/state management.
- Domain/business logic.
- Data/repositories.
- API models.

Use Riverpod for state management and GoRouter for navigation.

Use Drift for structured local persistence where appropriate.

Do not store passwords, private credentials or unrestricted authentication tokens in ordinary local database tables.

## 6.3 Backend Architecture

```text
backend/
├── src/
│   ├── auth/
│   ├── users/
│   ├── students/
│   ├── teachers/
│   ├── verification/
│   ├── programs/
│   ├── departments/
│   ├── sessions/
│   ├── semesters/
│   ├── batches/
│   ├── sections/
│   ├── subjects/
│   ├── enrollments/
│   ├── schedules/
│   ├── attendance/
│   ├── assignments/
│   ├── resources/
│   ├── notices/
│   ├── examinations/
│   ├── results/
│   ├── notifications/
│   ├── audit/
│   ├── storage/
│   └── common/
│
├── migrations/
├── test/
└── main.ts
```

Backend requirements:

- Modular NestJS architecture.
- DTO validation.
- Centralized exception handling.
- Authentication guards.
- Role and permission guards.
- Database transactions.
- API versioning.
- Structured logging.
- OpenAPI/Swagger documentation.
- Automated tests.

Start with a modular monolith. Do not introduce microservices without a demonstrated operational need.

## 6.4 Admin Web Architecture

```text
admin-web/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── users/
│   │   ├── verification/
│   │   ├── academics/
│   │   ├── routines/
│   │   ├── attendance/
│   │   ├── assignments/
│   │   ├── resources/
│   │   ├── notices/
│   │   ├── results/
│   │   └── reports/
│   ├── lib/
│   ├── hooks/
│   └── types/
│
└── tests/
```

Admin web must be responsive enough for desktop, laptop and tablet use.

---

# PART 07 — DATABASE DESIGN

## 7.1 Database Principles

- PostgreSQL as the primary relational database.
- UUID primary keys.
- Foreign key constraints.
- Appropriate unique constraints.
- Indexed frequently queried columns.
- Created and updated timestamps.
- Soft deletion or archival for appropriate records.
- Transactional handling of sensitive operations.
- Explicit academic relationships.
- Audit trails for critical changes.

Use UTC for stored timestamps and convert them to the institution's configured timezone in the user interface.

## 7.2 Core Database Tables

### Institution and Academic Structure

| Table | Purpose |
|---|---|
| institutions | College information |
| programs | Diploma and BSc |
| departments | Academic departments |
| academic_sessions | Academic sessions |
| academic_terms | Semesters or years |
| batches | Student batches |
| sections | Class sections |
| subjects | Academic subjects |
| subject_offerings | Subjects assigned to an academic cohort |

### Identity and Users

| Table | Purpose |
|---|---|
| users | Authentication identity |
| user_roles | User-role relationships |
| roles | Role definitions |
| permissions | Permission definitions |
| role_permissions | Role-permission mapping |
| student_profiles | Student-specific information |
| teacher_profiles | Teacher-specific information |
| student_enrollments | Student academic enrollment |
| teacher_assignments | Teacher-subject-class assignments |
| verification_requests | Student verification requests |

### Academic Operations

| Table | Purpose |
|---|---|
| class_schedules | Published class routine |
| schedule_exceptions | Cancelled/rescheduled classes |
| attendance_sessions | Individual class attendance sessions |
| attendance_records | Student attendance records |
| assignments | Assignment definitions |
| assignment_attachments | Assignment files |
| assignment_submissions | Student submissions |
| submission_feedback | Teacher feedback |
| study_resources | Learning resources |
| examinations | Examination schedules |
| exam_subjects | Examination subject mapping |
| assessments | Assessment and grading definitions |
| student_results | Student academic results |

### Communication and Administration

| Table | Purpose |
|---|---|
| notices | Official announcements |
| notice_targets | Notice audience mapping |
| notice_attachments | Notice files |
| notifications | User notification records |
| device_tokens | Push notification tokens |
| audit_logs | Critical action history |
| files | Uploaded file metadata |
| admin_settings | System configuration |

## 7.3 Important Database Relationships

```text
INSTITUTIONS
   |
   ├── PROGRAMS
   |      |
   |      └── DEPARTMENTS
   |              |
   |              └── SUBJECTS
   |
   ├── USERS
   |     ├── STUDENT_PROFILES
   |     |       └── STUDENT_ENROLLMENTS
   |     |
   |     └── TEACHER_PROFILES
   |             └── TEACHER_ASSIGNMENTS
   |
   └── ACADEMIC_SESSIONS
           |
           └── ACADEMIC_TERMS
                   |
                   └── BATCHES
                          |
                          └── SECTIONS
```

Academic operations connect through subject offerings and enrollments.

Attendance records must reference an attendance session and a valid student enrollment.

Assignment submissions must reference both an assignment and a student enrollment.

Results must reference the appropriate student enrollment, examination or assessment, and subject.

## 7.4 ERD — Main Entity Relationships

```mermaid
erDiagram
    INSTITUTION ||--o{ PROGRAM : has
    PROGRAM ||--o{ DEPARTMENT : contains
    DEPARTMENT ||--o{ SUBJECT : offers
    PROGRAM ||--o{ ACADEMIC_SESSION : uses
    ACADEMIC_SESSION ||--o{ ACADEMIC_TERM : contains
    ACADEMIC_TERM ||--o{ BATCH : contains
    BATCH ||--o{ SECTION : contains

    USERS ||--o| STUDENT_PROFILE : has
    USERS ||--o| TEACHER_PROFILE : has

    STUDENT_PROFILE ||--o{ STUDENT_ENROLLMENT : enrolls
    SECTION ||--o{ STUDENT_ENROLLMENT : contains

    TEACHER_PROFILE ||--o{ TEACHER_ASSIGNMENT : receives
    SUBJECT ||--o{ TEACHER_ASSIGNMENT : assigned

    SUBJECT ||--o{ SUBJECT_OFFERING : offered
    SECTION ||--o{ SUBJECT_OFFERING : schedules

    SUBJECT_OFFERING ||--o{ CLASS_SCHEDULE : has
    CLASS_SCHEDULE ||--o{ ATTENDANCE_SESSION : generates
    ATTENDANCE_SESSION ||--o{ ATTENDANCE_RECORD : contains
    STUDENT_ENROLLMENT ||--o{ ATTENDANCE_RECORD : receives

    SUBJECT_OFFERING ||--o{ ASSIGNMENT : contains
    ASSIGNMENT ||--o{ ASSIGNMENT_SUBMISSION : receives
    STUDENT_ENROLLMENT ||--o{ ASSIGNMENT_SUBMISSION : submits

    STUDENT_ENROLLMENT ||--o{ STUDENT_RESULT : receives
    SUBJECT ||--o{ STUDENT_RESULT : belongs

    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : performs
    USERS ||--o{ VERIFICATION_REQUEST : submits
```

This is the logical ERD. The final physical schema must be validated against actual migrations, foreign keys, indexes and unique constraints before production.

---

# PART 08 — API SPECIFICATION

## 8.1 API Standards

Base path:

`/api/v1`

Format:

- HTTPS.
- REST.
- JSON.
- Bearer token authentication.
- Consistent error responses.
- Pagination for collection endpoints.
- DTO validation.
- OpenAPI documentation.

Example success response:

```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully"
}
```

Example error response:

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "You do not have permission."
  }
}
```

Use consistent HTTP status codes.

## 8.2 Authentication Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register/student | Student registration |
| POST | /auth/login | Login |
| POST | /auth/logout | Logout |
| POST | /auth/refresh | Refresh session |
| POST | /auth/verify-email | Email verification |
| POST | /auth/verify-phone | Phone verification |
| POST | /auth/forgot-password | Password recovery |
| POST | /auth/reset-password | Reset password |
| GET | /auth/me | Current user |

## 8.3 Student Verification

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /verification/requests | Submit verification |
| GET | /verification/status | Own verification status |
| GET | /admin/verifications | List pending requests |
| GET | /admin/verifications/:id | View request |
| POST | /admin/verifications/:id/approve | Approve |
| POST | /admin/verifications/:id/reject | Reject |
| POST | /admin/verifications/:id/request-correction | Request correction |

Admin verification endpoints require appropriate permissions.

## 8.4 Student Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /students/me | Own profile |
| PATCH | /students/me | Update allowed profile fields |
| GET | /students/me/academic | Academic information |
| GET | /students/me/routine | Class routine |
| GET | /students/me/attendance | Attendance |
| GET | /students/me/assignments | Assignments |
| GET | /students/me/results | Published results |
| GET | /students/me/resources | Learning resources |
| GET | /students/me/notices | Targeted notices |

## 8.5 Teacher Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /teachers/me | Teacher profile |
| GET | /teachers/me/classes | Assigned classes |
| GET | /teachers/me/routine | Teaching schedule |
| GET | /teachers/me/students | Authorized student lists |
| POST | /attendance/sessions | Create attendance session |
| POST | /attendance/sessions/:id/submit | Submit attendance |
| PATCH | /attendance/records/:id | Correct authorized record |
| POST | /assignments | Create assignment |
| GET | /assignments/:id/submissions | Review submissions |
| POST | /submissions/:id/feedback | Provide feedback |
| POST | /resources | Upload learning material |

## 8.6 Academic Management Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | /admin/programs | Manage programs |
| GET/POST | /admin/departments | Manage departments |
| GET/POST | /admin/sessions | Manage sessions |
| GET/POST | /admin/terms | Manage semesters/years |
| GET/POST | /admin/batches | Manage batches |
| GET/POST | /admin/sections | Manage sections |
| GET/POST | /admin/subjects | Manage subjects |
| GET/POST | /admin/enrollments | Manage enrollments |
| GET/POST | /admin/teacher-assignments | Assign teachers |

Updates and deletions must use appropriate PATCH or DELETE endpoints and enforce dependency checks.

## 8.7 Routine Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /schedules | Read authorized schedules |
| POST | /schedules | Create schedule |
| PATCH | /schedules/:id | Update schedule |
| POST | /schedules/:id/publish | Publish schedule |
| POST | /schedules/:id/cancel | Cancel class |
| POST | /schedules/:id/reschedule | Reschedule class |

Routine creation and modification require the `routine.manage` permission.

## 8.8 Notice Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /notices | Get targeted notices |
| GET | /notices/:id | Notice details |
| POST | /notices | Create notice |
| PATCH | /notices/:id | Update notice |
| POST | /notices/:id/publish | Publish notice |
| POST | /notices/:id/archive | Archive notice |

## 8.9 Assignment and Results Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST | /assignments | List/create |
| GET/PATCH | /assignments/:id | Read/update |
| POST | /assignments/:id/submissions | Submit assignment |
| GET | /assignments/:id/submissions | Review submissions |
| POST | /results | Create results |
| PATCH | /results/:id | Update authorized results |
| POST | /results/:id/publish | Publish results |

## 8.10 API Security Rules

- Verify access on the server, never trust client-side role checks alone.
- Enforce ownership and academic assignment restrictions.
- Validate all request bodies.
- Protect private files through signed URLs or authenticated downloads.
- Use rate limits for authentication and sensitive operations.
- Use database transactions for approvals, attendance submission and result publication.
- Use idempotency keys where retrying sensitive operations could create duplicates.
- Maintain API versioning.

---

# PART 09 — ROLE-BASED ACCESS CONTROL (RBAC)

## 9.1 Permission Model

Use permissions rather than relying only on role names.

Example permissions:

- student.profile.read
- student.verify
- teacher.manage
- academic.structure.manage
- routine.read
- routine.manage
- attendance.read
- attendance.manage
- assignment.create
- assignment.grade
- resource.manage
- notice.publish
- result.publish
- reports.read
- audit.read

## 9.2 Permission Matrix

Legend:

- V = View
- C = Create
- E = Edit
- P = Publish
- A = Approve
- — = No access

| Module | Student | Teacher | Admin |
|---|---|---|---|
| Own Profile | V/E* | V/E* | V/E |
| Other Profiles | — | Assigned | V/E |
| Verification | Own Status | — | V/A |
| Academic Structure | V | V | V/C/E |
| Routine | V | V/C/E* | V/C/E/P |
| Attendance | Own V | Assigned V/C/E* | V/E |
| Assignments | V/C submission | V/C/E | V/E |
| Resources | V | V/C/E* | V/C/E |
| Notices | V | V/C/E* | V/C/E/P |
| Results | Own V | Authorized V/E* | V/E/P |
| Notifications | Own V | Own V | Manage |
| Reports | Own academic data | Assigned data | V |
| Audit Logs | — | — | Authorized V |
| User Management | — | — | V/C/E |

*Teacher permissions and profile editing are restricted by assigned responsibilities and explicit permissions.

Student profile editing must not allow changes to protected academic identity fields.

## 9.3 Important Access Restrictions

1. Students cannot access another student's private academic records.
2. Teachers cannot access unassigned classes.
3. Teachers cannot approve their own accounts.
4. Teachers cannot change student verification status.
5. Students cannot modify official attendance.
6. Students cannot modify examination results.
7. Only authorized users can publish official notices.
8. Only authorized users can publish results.
9. Administrative actions must be audited.
10. Critical administrative permissions must be separately assignable.

---

# PART 10 — UI/UX AND LOCALIZATION REQUIREMENTS

## 10.1 Branding

Use official SAIC Institute of Management and Technology branding.

Before designing the final identity, obtain the official:

- Logo.
- Brand colors.
- Institutional name styling.
- Official typography guidelines, if available.
- Any existing visual identity assets.

Do not invent an official logo or claim an unofficial color scheme is approved.

## 10.2 Design Principles

- Modern and professional.
- Minimal visual clutter.
- Consistent spacing.
- Clear typography.
- Responsive layouts.
- Accessible controls.
- Smooth transitions.
- Fast navigation.
- Clear loading and error states.
- Light and Dark themes.

## 10.3 Language Support

Support:

- Bangla (`bn`)
- English (`en`)

Requirements:

- User-selectable language.
- Localized navigation.
- Localized validation messages.
- Localized date and number presentation.
- Correct Bangla font rendering.
- Proper Unicode support.
- Persistent language preference.

Academic codes such as CST, CSE, EEE and official student IDs must remain unchanged.

## 10.4 Accessibility

- Support system font scaling.
- Adequate text contrast.
- Accessible button sizes.
- Screen reader labels.
- Avoid color-only status indicators.
- Support smaller mobile screens.
- Handle long Bangla text without overflow.

---

# PART 11 — NON-FUNCTIONAL REQUIREMENTS

## 11.1 Performance Targets

These are engineering targets to validate through testing, not guaranteed performance claims.

| Metric | Target |
|---|---|
| Warm dashboard load | Under 2 seconds on a good connection |
| Cached navigation | Under 1 second |
| UI rendering | Target 60 FPS on supported devices |
| Standard API response | P95 under 500 ms under agreed test load |
| List loading | Paginated |
| Image loading | Optimized thumbnails |
| App launch | Minimize startup work |
| Offline access | Cached academic information |

Performance testing must include low-end Android devices.

## 11.2 Reliability

- Graceful network failure handling.
- Automatic retry for safe operations.
- No duplicate attendance submissions.
- Database backup and recovery.
- Monitoring and error reporting.
- Safe deployment and rollback.
- Consistent data synchronization.

## 11.3 Security

- TLS for all production traffic.
- Secure password hashing using a modern password-hashing algorithm.
- Short-lived access tokens.
- Secure refresh-token rotation and revocation.
- Secure device token handling.
- API rate limiting.
- Input validation.
- Protection against unauthorized file access.
- Database backup protection.
- Audit logging.
- Administrative session security.
- Least-privilege access.

Sensitive student ID documents must not be exposed through public URLs.

## 11.4 Scalability

Architecture must support:

- More departments.
- Additional academic programs.
- Multiple academic sessions.
- More student batches.
- Additional teachers.
- Increased concurrent users.
- Future institutional expansion if explicitly required.

Do not prematurely introduce microservices.

---

# PART 12 — TESTING AND QUALITY ASSURANCE

## 12.1 Mobile Testing

- Widget tests.
- Unit tests.
- Integration tests.
- Navigation tests.
- Authentication tests.
- Localization tests.
- Offline behavior tests.
- Low-end device tests.
- Android and iOS compatibility tests.

## 12.2 Backend Testing

- Unit tests.
- API integration tests.
- Database constraint tests.
- RBAC tests.
- Verification workflow tests.
- Duplicate registration tests.
- Attendance integrity tests.
- Assignment submission tests.
- Result publication tests.
- File access security tests.

## 12.3 Admin Web Testing

- Dashboard tests.
- CRUD workflow tests.
- Verification approval tests.
- Academic setup tests.
- Permission tests.
- Responsive layout tests.
- Audit log tests.

## 12.4 Critical Acceptance Scenarios

1. A Diploma CST student must not see an unrelated BSc EEE class routine.
2. A pending student must not access protected academic information.
3. An approved student must receive the correct academic dashboard.
4. A teacher must only manage assigned classes.
5. An authorized teacher must be able to create a class routine.
6. A conflicting room or teacher schedule must be rejected.
7. A student must only see their own attendance.
8. Duplicate attendance submissions must not create duplicate records.
9. A published notice must reach only its intended audience.
10. An unpublished result must not be visible to students.
11. A rejected student must see the rejection reason.
12. All sensitive administrative changes must be recorded.

---

# PART 13 — DEPLOYMENT AND OPERATIONS

## 13.1 Environments

Maintain separate:

- Development.
- Staging.
- Production.

Never use production student records for ordinary development testing.

## 13.2 Infrastructure

Recommended deployment components:

- NestJS backend service.
- PostgreSQL database.
- Next.js Admin Web hosting.
- Private object storage.
- Background job processing.
- FCM integration.
- Monitoring and centralized logging.
- Automated database backups.

## 13.3 Release Strategy

1. Internal development builds.
2. Staging deployment.
3. Staff testing.
4. Selected student pilot.
5. Security and performance review.
6. College-wide release.
7. Monitoring and maintenance.

Production deployment, external billing, database migrations and app-store publication must require explicit human approval.

---

# PART 14 — PHASED DEVELOPMENT ROADMAP

## Phase 00 — Repository and Environment Audit

Deliverables:

- Inspect available repositories.
- Inspect installed tools.
- Confirm Flutter, Dart, Node.js and package manager versions.
- Confirm PostgreSQL availability.
- Establish project conventions.
- Prepare development documentation.
- Identify existing code and reusable assets.

Do not delete or overwrite existing projects without approval.

## Phase 01 — Architecture and Foundation

Deliverables:

- Monorepo or coordinated repository structure.
- Flutter application foundation.
- Next.js Admin Web foundation.
- NestJS backend foundation.
- PostgreSQL configuration.
- Environment management.
- Logging and error handling.
- API documentation foundation.
- CI checks.

## Phase 02 — Academic Database and Authentication

Deliverables:

- Institution configuration.
- Diploma and BSc programs.
- All 17 initial departments.
- Academic hierarchy.
- Users and roles.
- Student registration.
- College ID upload.
- Admin verification.
- Teacher invitation.
- Secure authentication.

## Phase 03 — Mobile Application and Admin Core

Deliverables:

- Official branding integration.
- Bangla and English localization.
- Light and Dark themes.
- Student dashboard.
- Teacher dashboard.
- Admin dashboard.
- Profile management.
- Role-based navigation.

## Phase 04 — Academic Management

Deliverables:

- Program management.
- Department management.
- Session and semester management.
- Batch and section management.
- Subject management.
- Enrollment management.
- Teacher assignments.
- Routine management.

## Phase 05 — Notices and Notifications

Deliverables:

- Notice publishing.
- Audience targeting.
- Notice attachments.
- In-app notifications.
- Push notifications.
- Notification preferences.

## Phase 06 — Attendance and Assignments

Deliverables:

- Attendance sessions.
- Attendance records.
- Attendance summaries.
- Assignment creation.
- Submission management.
- Feedback and grading.
- Academic audit trails.

## Phase 07 — Study Resources and Results

Deliverables:

- Digital resource library.
- Subject-wise categorization.
- Secure file access.
- Examination management.
- Results entry.
- Results approval and publication.
- Academic history.

## Phase 08 — Performance, Security and Testing

Deliverables:

- Performance profiling.
- Low-end Android testing.
- iOS compatibility testing.
- API load testing.
- RBAC audit.
- Security review.
- Offline caching.
- Backup and recovery testing.
- Automated regression tests.

## Phase 09 — Pilot and Production Release

Deliverables:

- Staging deployment.
- Admin training.
- Teacher onboarding.
- Selected student pilot.
- Feedback collection.
- Production deployment.
- Android release.
- iOS release.
- Monitoring and maintenance documentation.

---

# PART 15 — DEFINITION OF DONE

A development phase is not complete merely because code has been generated.

Each phase must satisfy:

1. Requirements implemented.
2. Existing architecture preserved where applicable.
3. No unrelated UI changes.
4. Code formatted.
5. Static analysis passed.
6. Relevant automated tests passed.
7. API contracts documented.
8. Database migrations reviewed.
9. RBAC verified.
10. Performance regressions checked.
11. Documentation updated.
12. Git changes reviewed.
13. Phase completion report prepared.

A phase must not claim success if critical tests are failing.

The final production release requires a complete acceptance review and explicit approval.

---

# PART 16 — FUTURE EXPANSION

Features intentionally excluded from the initial MVP:

- Campus community and group chat.
- AI Campus Assistant.
- Digital fee payment.
- Online examination system.
- Advanced analytics.
- Student marketplace.
- Event registration.
- QR-based attendance.
- Alumni network.
- Parent/guardian portal.

These features should be evaluated only after the core academic system is adopted successfully.

---

# FINAL PRODUCT PRINCIPLE

SAIC CAMPUS must be:

- Easy enough for a first-time student to use.
- Efficient enough for teachers to manage daily academic activities.
- Powerful enough for administrators to control the institution's academic information.
- Fast enough for budget Android devices.
- Secure enough for private academic records.
- Flexible enough for future academic expansion.

**The primary objective is not to create the largest possible application. It is to create the simplest reliable digital campus experience that genuinely improves academic life at SAIC Institute of Management and Technology.**
