# SAIC CAMPUS UI Module Inventory

**Baseline:** `86b0c5c9c1302bb96f62c413eaf797d376f83b2f` (`main` and cached `origin/main` at start of this increment; live remote DNS check was unavailable).
This inventory is based on route, component, provider, and test inspection. A desktop login screenshot
was inspected; protected student pages redirect to sign-in. Student, teacher, and attendance page
screenshots at desktop, tablet, and mobile widths have not yet been completed; see the final column.

| Surface / screen | Current quality | Missing interactions or states | Responsive concerns | Priority |
| --- | --- | --- | --- | --- |
| Admin overview, shell, route search | Strong foundation: live KPIs, audit events, API notices, keyboard route search | KPI refresh action; broader focus and empty-state QA | Main content is fluid; no screenshot check at desktop/tablet/mobile | P2 |
| Admin students | Premium API-backed summaries, responsive table/card directory, search, status/program/department filters, current-page sorting, profile and enrollment dialog | Refresh, pagination, profile menu (view, copy ID, email, verification route), and enrollment update use existing APIs; no student-create endpoint is exposed | Cards below wide-desktop breakpoint; authenticated desktop/tablet/mobile visual check remains NOT VERIFIED | P1 |
| Admin teachers | Premium directory cards with API-derived overview, real search/department/status/sort filters, expandable profile details, and focused provisioning/access dialogs | Create, copy invite token, refresh, filter, details, and access updates use existing API-backed actions | Responsive card and dialog layouts implemented; authenticated desktop/tablet/mobile visual check remains NOT VERIFIED | P1 |
| Admin attendance | Premium oversight workspace with API-derived summaries, sage/ivory composition, responsive session directory, status visualization, and inline detail/audit panel | Department, section, and subject filters use list API; search/date refine latest 100 loaded sessions; refresh/retry, student status edits, reason validation, and confirmed audited correction use existing APIs. API has no date/text query, pagination, or submitted-time selector | Responsive list/detail stacking and narrow forms implemented; authenticated desktop/tablet/mobile visual inspection remains NOT VERIFIED | P1 |
| Admin academics | Functional: program/session/term/batch/section/subject/offering creation | Form grouping, per-form validation feedback and empty/error retry | Many forms and selects; vertical length and narrow control widths NOT VERIFIED | P2 |
| Admin exams and results | Functional: grading scales, exams, components, detail and confirmation flows | Search/sort/paging for exam records; loading feedback for detail requests | Dense forms/detail panel need tablet and phone QA | P2 |
| Admin assignments | Live assignment and material summaries with status indicators | Filtering, detail actions and retry states are limited | Long list rows need narrow-width QA | P2 |
| Admin verification queue | Strong: searchable queue, details, document inspection, approve/reject confirmation | Queue pagination and keyboard dialog QA | Document/detail layout needs tablet and phone QA | P2 |
| Admin notices | Strong: authoring, audience targeting, search/status filter, publish/archive confirmation | Busy feedback consistency and request retry affordance | Long forms and attachment workflows need mobile QA | P2 |
| Admin routine | Functional: schedule filters, entry/exception forms, confirmations and statuses | Search, sorting/pagination, and clearer request retry in dense views | Several dependent selects; narrow form/table QA needed | P2 |
| Admin reports | API-backed summary/loading/empty states | Report-specific filters and exports depend on available API behavior | Chart/table layout not inspected at smaller widths | P3 |
| Admin settings | Account and session information | Editable settings are limited to what existing APIs expose | Compact page; screenshot QA not done | P3 |
| Public landing and login | Established branded layout and same-origin auth flow | Keyboard/focus and form error visual QA | Responsive landing/login code exists; viewport screenshots NOT VERIFIED | P2 |
| Flutter student home | Strong API-backed overview, schedule, attendance, assignments, results, subjects, notices, refresh; recent attendance bar | Several individual provider states now expose retry; visual hierarchy still needs device inspection | Adaptive gutters/grid and safe-area scrolling; real device widths NOT VERIFIED | P1 |
| Flutter student attendance | API-backed totals, subject summaries and recent records; pull-to-refresh | Filtering by subject/date is limited to existing screen behavior | Long record lists and text scaling need device QA | P2 |
| Flutter student assignments | Live list, submission and status flows | Search/filter feedback and submission error paths need review | Submission form/keyboard and attachment layout need phone QA | P2 |
| Flutter student results and exam schedule | Live result/schedule lists with loading, empty and error states | Filtering and detail navigation are limited by current API | Dense result rows and larger text need QA | P2 |
| Flutter student routine | Live schedule and exception presentation with retry | Day filtering/empty-state controls can be clearer where supported | Long schedules need narrow-screen/text-scale QA | P2 |
| Flutter student notices and materials | Live feeds, attachment/download actions, cached/offline states where supported | Search/filter controls are limited | Download/status feedback and long titles need device QA | P2 |
| Flutter teacher home | Live classes, assignments and routine with refresh | Assignment progress summaries are constrained by returned API data | Adaptive content width; phone/tablet screenshots NOT VERIFIED | P1 |
| Flutter teacher classes | Roster/detail and permission-aware states | Roster search/sort and pagination if backend supports it | Nested roster/detail surfaces need narrow-width QA | P2 |
| Flutter teacher assignments | Create, review and submission feedback flows | Form validation and busy states need consistency review | Keyboard, long forms and attachment feedback need QA | P2 |
| Flutter teacher exams and materials | Existing grade-entry, upload, download and status workflows | Long form progress/error feedback needs review | Tablet and phone form layouts NOT VERIFIED | P2 |
| Flutter notifications and preferences | Read/unread, mark-all-read, deep links, refresh, preference controls | Bulk action busy/error confirmation needs review | Long notification content and preference toggles need QA | P2 |
| Flutter profile and account settings | Profile, password/phone actions, locale/theme controls and status | Save/error feedback consistency and confirmation behavior need review | Keyboard inset, large text and safe-area QA needed | P2 |
| Flutter login, registration, verification, teacher pending | Existing auth/verification workflow and validation | Validation/accessibility behavior needs full route QA | Safe areas, keyboard, and text scaling need device QA | P2 |

## Visual QA

The desktop login page was visually inspected in the local browser during the previous increment.
Protected student, teacher, and attendance routes were not visually inspected because sign-in is
required. These modules' desktop, tablet, and mobile visual checks remain **NOT VERIFIED**. No
Android emulator or physical-device layouts were inspected.
