# GOWSHALA_APP_PLAN.md

# Gowshala Farm Operations Platform
## Final Product and Engineering Plan

---

## 1. Product Summary

Gowshala is an online-only farm operations platform for managing a cow farm with approximately 83 cows.

The platform is designed to digitize day-to-day farm work and create accountability around recurring routines.

It must manage:

- cows
- cow tags
- employees
- roles and permissions
- daily and recurring work
- employee task assignments
- live video proof
- milk production
- expenses
- employee requests
- approvals
- reports
- audit history

The platform is a single full-stack Next.js application deployed on Cloudflare.

---

## 2. Final Technical Direction

Use one codebase.

### Application
- Next.js
- React
- TypeScript
- App Router

### Cloud Platform
- Cloudflare Workers
- Wrangler

### Database
- Cloudflare D1

### ORM
- Drizzle ORM

### Media
- Cloudflare R2

### UI
- Tailwind CSS
- shadcn/ui

### Validation
- Zod

Do not use NestJS for the current version.

The product does not currently need a separate backend application.

---

## 3. Why One Full-Stack Next.js Application

The platform has one main browser client and relatively small operational scale.

A separate backend would add:
- another framework
- another deployment
- duplicated types
- duplicated validation
- API plumbing
- extra auth complexity
- more local setup

The application still needs internal separation.

Use:

```text
UI
→ server action / route handler
→ domain service
→ repository / Drizzle
→ D1
```

This gives clean architecture without two applications.

---

## 4. Users and Roles

The platform has four roles:

### ADMIN
Full control.

### SUPERVISOR
Operational oversight.

### EMPLOYEE
Executes assigned work and enters operational data.

### GUEST
Limited, read-only access to explicitly public information.

No Manager role.
No Accountant role.

---

## 5. Role Responsibilities

### ADMIN

Can:
- manage cows
- manage cow tags
- manage employees
- manage roles/permissions
- manage farm locations
- create task categories
- create/edit/archive task templates
- define schedules
- assign work
- view all task activity
- review proof
- manage milk data
- correct milk data with audit history
- review expenses
- approve/reject expenses
- review employee requests
- approve/reject requests
- view reports
- view audit logs
- configure system settings

### SUPERVISOR

Can typically:
- view daily operations
- view employees
- assign/reassign tasks
- see overdue work
- review submitted proof
- verify or reject work if permitted
- view milk sessions
- enter operational milk data if permitted
- approve limited request types if permitted

### EMPLOYEE

Can:
- login
- view own tasks
- start assigned tasks
- record live proof
- submit completed tasks
- enter milk quantities
- submit expenses
- submit requests
- view own submission history

### GUEST

Read-only.

Possible access:
- public farm information
- selected cow profiles
- selected farm statistics

Never expose:
- employee data
- proof videos
- expense data
- approvals
- internal task detail
- private reports
- audit logs

---

## 6. Online-Only Requirement

The entire operational system requires an active backend connection.

No offline operations.

This applies to:
- task viewing as source of truth
- task start
- task completion
- proof
- milk entry
- expense submission
- employee request submission
- approvals

Do not implement:
- offline queue
- IndexedDB write queue
- background synchronization
- delayed proof upload
- "submit when connection returns"

A successful operation exists only after server confirmation.

---

## 7. Connectivity Behavior

Provide:

```text
GET /api/health
```

The frontend periodically verifies server reachability.

If backend connection is lost:

```text
INTERNET REQUIRED

Connection to the farm system is unavailable.
Operational actions are temporarily blocked.

[Retry]
```

Do not depend solely on `navigator.onLine`.

---

## 8. Cow Management

Each cow has a permanent internal ID.

Recommended fields:
- id
- internal code
- current tag number
- name
- breed
- gender
- date of birth
- approximate age if DOB unknown
- acquisition date
- status
- photo
- location
- cow group
- notes
- lactation status
- lactation number
- last calving date
- pregnancy status

---

## 9. Cow Tag Design

Physical tag numbers are operational identifiers, not database primary keys.

Rules:
- current active tag must be unique
- tag replacement preserves history
- historical records reference cow ID
- old tag numbers remain traceable

Suggested table:

```text
cow_tag_history
- id
- cow_id
- tag_number
- active_from
- active_to
- is_current
```

---

## 10. Cow Groups

Admin can create logical groups.

Examples:
- Lactating
- Pregnant
- Dry
- Calves
- Sick / Treatment

Used for:
- task scope
- milk workflows
- reporting

---

## 11. Farm Locations

Structured locations.

Examples:
- Main Cow Shed
- Calf Shed
- Milking Area
- Ghee Room
- Feed Storage
- Napier Field A
- Napier Field B
- Water Tank
- Gobar Area

Tasks should reference location IDs instead of embedding locations in task names.

---

## 12. Task Categories

Configurable.

Suggested initial categories:
- Milking
- Feeding
- Cow Care
- Gobar / Waste
- Shed Cleaning
- Watering
- Fodder / Grass
- Crop / Field Work
- Dairy Processing
- Ghee Production
- Maintenance
- Veterinary
- General Farm Work

Admin can:
- create
- edit
- reorder
- archive

---

## 13. Task Architecture

The task engine is the most important part of the system.

Model:

```text
Task Category
→ Task Template
→ Schedule Rule
→ Generated Task Instance
→ Assignment
→ Employee Execution
→ Live Proof
→ Submission
→ Audit
```

Never hardcode routine-specific status fields.

---

## 14. Task Template

Example:

```text
Name: Morning Milking
Category: Milking
Scope: Lactating Cow Group
Assigned To: Milking Team / Employee
Proof: Required
Proof Duration: 5–10 sec
Quantity: Litres
Schedule: Daily morning
```

Configurable fields:

### Basic
- name
- category
- description
- instructions
- active/archive

### Scope
- whole farm
- location
- cow
- cow group
- general

### Assignment
- employee
- multiple employees
- role/team
- claimable by authorized role later

### Proof
- none
- video

### Data
- quantity required
- unit
- notes required
- cow selection required
- location required

---

## 15. Flexible Scheduling

Support:

### One-time
Example:
Repair gate tomorrow.

### Daily specific times
Example:
Milking at 5:30 AM and 5:00 PM.

### Time windows
Example:
Clean shed between 6:00 and 7:30 AM.

### N times per day
Example:
Gobar cleaning 3 times daily.

### Every N hours
Example:
Check drinking water every 4 hours.

### Selected weekdays
Example:
Field maintenance Monday, Wednesday, Saturday.

### Every N days
Example:
Cut fodder every 2 days.

### Start/end dates
Temporary schedule support.

### Grace period
Example:
Due 7:00, overdue after 7:15.

---

## 16. Task Generation

Task templates generate actual task instances.

Example:

```text
Template:
Clean Main Shed

Rule:
Daily, 6–7 AM

Instances:
2026-09-05
2026-09-06
2026-09-07
```

Requirements:
- idempotent generation
- no duplicates
- farm timezone aware
- do not generate years ahead

Recommended deterministic key:

```text
templateVersion
+ scheduleRuleId
+ occurrenceTimestamp
+ scopeId
```

Create a database uniqueness rule.

---

## 17. Task Template Versioning

Historical accuracy is mandatory.

If admin changes:
- schedule
- proof rule
- instructions
- quantity requirement
- scope

previous task instances must retain the old configuration.

Use:
- immutable task template versions
or
- immutable snapshots on task instances

---

## 18. Task Statuses

Suggested:

```text
SCHEDULED
ASSIGNED
IN_PROGRESS
SUBMITTED
COMPLETED
VERIFIED
OVERDUE
REJECTED
SKIPPED
CANCELLED
```

Use explicit transition logic.

Example:
- employee cannot complete task before starting if policy requires start
- completed task cannot silently return to scheduled
- rejected work requires a recorded reason
- cancellation is audited

---

## 19. Employee Today Screen

Mobile-first.

Sections:
1. overdue
2. due now
3. upcoming
4. completed

Example:

```text
TODAY

OVERDUE
Clean Main Shed
6:00–7:00 AM

DUE NOW
Morning Feed
7:00–8:00 AM

UPCOMING
Water Napier Field
11:00 AM
```

---

## 20. Task Completion Flow

```text
Open task
→ read instructions
→ Start Work
→ server records start
→ Record Proof
→ live camera opens
→ record configured duration
→ immediate upload
→ enter quantity/notes if required
→ Submit
→ server validates
→ task completed
```

---

## 21. Live Video Proof

Proof is a core requirement.

Employee must not upload video from device storage.

Use:
- `getUserMedia`
- `MediaRecorder`

Do not use:
- file input
- gallery
- storage chooser
- delayed upload

Default duration:
- min 5 sec
- max 10 sec

Make configurable per task.

---

## 22. Proof Session

Before recording:

1. validate employee authentication
2. validate permission
3. validate assignment
4. validate task is active
5. create proof session
6. server records start time
7. camera opens
8. record
9. upload immediately to R2
10. server confirms proof
11. task submission references proof

If connection fails:
- proof is not accepted
- task is not completed
- employee records again after reconnection

---

## 23. Proof Metadata

Store:
- proof ID
- task instance ID
- submission ID
- employee ID
- proof session ID
- R2 object key
- duration
- MIME type
- file size
- SHA-256 if practical
- browser info
- device capture timestamp
- server received timestamp
- task completion timestamp

Server timestamps are authoritative.

---

## 24. R2 Storage

Use Cloudflare R2 for:
- task proof videos
- cow photos
- expense receipts
- request attachments

Suggested object hierarchy:

```text
farm/{farmId}/
  cows/
  proofs/
  expenses/
  requests/
```

Private operational media must not be anonymously public.

---

## 25. Milk Tracking

Use Milking Sessions.

Do not store only one daily total.

### Milk Session

Fields:
- id
- date
- shift
- started_at
- completed_at
- created_by

Shifts:
- MORNING
- EVENING
- CUSTOM

### Milk Entry

Fields:
- session_id
- cow_id
- litres
- entered_by
- recorded_at
- notes

---

## 26. Milk Entry UX

Example:

```text
Morning Milking

22 / 83 recorded

438721  Gauri     7.2 L
438729  Radha     6.8 L
438731  Lakshmi   —
```

Employee selects cow:

```text
Lakshmi
Tag 438731

Milk:
[6.5] litres

[Save & Next]
```

---

## 27. Milk Reporting

Per cow:
- today
- 7 days
- 30 days
- average/day

Farm:
- morning total
- evening total
- daily total
- weekly trend
- monthly trend

Operational:
- missing cows in session
- top producers
- low producers

Later:
- production decline alerts

---

## 28. Employee Management

Fields:
- employee code
- name
- phone
- photo
- role
- joining date
- team
- employment status
- active state

Admin can:
- create
- edit
- deactivate
- assign role
- view task history

Avoid hard delete.

---

## 29. Authentication

Recommended:

### Admin
- email/password

### Supervisor / Employee
- employee code or phone
- PIN

Guest:
- no authenticated operational access unless a later requirement needs guest accounts

Security:
- secure password/PIN hashing
- secure sessions
- rate-limit login attempts
- deactivate access immediately when employee disabled

---

## 30. RBAC

Roles:
- ADMIN
- SUPERVISOR
- EMPLOYEE
- GUEST

Use permission mapping.

Example permissions:

```text
cow.read
cow.create
cow.update

employee.read
employee.create
employee.update

task_template.read
task_template.create
task_template.update

task.assign
task.start
task.complete
task.verify

proof.create
proof.read

milk.read
milk.create
milk.correct

expense.create
expense.approve

request.create
request.approve

report.read
audit.read
```

Server-side permission checks are mandatory.

---

## 31. Expenses

Employee submits:
- category
- amount
- date
- description
- receipt optional

Categories:
- Feed
- Veterinary
- Diesel
- Maintenance
- Transport
- Equipment
- Other

Statuses:

```text
DRAFT
SUBMITTED
PENDING
APPROVED
REJECTED
```

---

## 32. Employee Requests

Separate from expenses.

Examples:
- purchase
- medicine
- repair
- equipment
- cash advance
- transport
- leave
- material
- other

Fields:
- type
- title
- description
- amount optional
- priority
- attachment optional
- status

---

## 33. Approvals

MVP uses one-step approval.

Approval records:
- approver
- decision
- timestamp
- comment

Supervisor approval access is permission-controlled.

Admin always has full approval access.

---

## 34. Audit Log

Append-only.

Track:
- user changes
- cow changes
- tag changes
- task template changes
- schedule changes
- assignment changes
- task start/complete/reject/cancel
- proof upload
- milk entries/corrections
- expenses
- requests
- approvals

---

## 35. Admin Dashboard

Show:

### Operations
- scheduled today
- completed
- in progress
- overdue
- completion %

### Milk
- morning total
- evening total
- today total
- recent trend

### Finance
- today's expenses
- month expenses
- approvals pending

### Employees
- active employees
- employees with overdue work

### Lists
- overdue tasks
- recent completions
- pending approvals

---

## 36. Supervisor Dashboard

Focus on:
- today's assigned work
- overdue work
- team status
- proof review
- milk progress
- operational approvals

No system configuration unless explicitly granted.

---

## 37. Guest Experience

Read-only.

Possible pages:
- farm overview
- selected cow profiles

Do not expose internal operations by default.

---

## 38. Database Tables

Core D1 tables:

```text
farms
users
employee_profiles

roles
permissions
user_roles
role_permissions

farm_locations

cows
cow_tag_history
cow_groups
cow_group_members

task_categories
task_templates
task_template_versions
task_schedule_rules
task_instances
task_assignments
task_submissions
task_proofs

milk_sessions
milk_entries

expense_categories
expenses
expense_approvals

request_types
employee_requests
request_approvals

notifications
audit_logs
```

---

## 39. Suggested Constraints

- unique employee code
- unique role code
- unique permission code
- unique current active cow tag
- one current tag per cow
- positive milk litres
- positive expense amount
- valid proof duration
- unique task occurrence key

---

## 40. Project Structure

```text
gowshala/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── server/
│   ├── db/
│   └── lib/
├── public/
├── drizzle/
├── docs/
├── scripts/
├── wrangler.jsonc
├── drizzle.config.ts
├── next.config.ts
├── package.json
├── AGENTS.md
├── GOWSHALA_APP_PLAN.md
└── PROJECT_OVERVIEW.md
```

---

## 41. Development Phases

### Phase 1
Foundation
- Next.js
- Wrangler
- D1
- Drizzle
- R2
- env config
- health endpoint

### Phase 2
Auth + RBAC
- users
- employee login
- admin login
- roles
- permissions

### Phase 3
Employees + Cows
- employee CRUD
- locations
- cows
- cow tags
- cow groups

### Phase 4
Task Configuration
- categories
- templates
- versioning
- schedules
- assignments

### Phase 5
Task Engine
- generation
- occurrence keys
- overdue logic
- employee Today page

### Phase 6
Proof
- camera
- proof session
- R2 upload
- server validation
- admin/supervisor review

### Phase 7
Milk
- sessions
- entries
- totals
- basic trends

### Phase 8
Finance
- expenses
- requests
- approvals

### Phase 9
Audit + Reports
- audit UI
- operations reports
- milk reports
- finance reports

### Phase 10
Guest + Production Hardening
- guest-safe views
- validation
- security
- performance
- farm pilot

---

## 42. MVP Acceptance Criteria

### Cow
- admin creates cow
- active tag unique
- tag history preserved

### Employee
- admin creates employee
- employee can login
- employee permissions enforced

### Task
- admin creates recurring template
- generated task appears correctly
- no duplicate task occurrences

### Proof
- employee cannot select gallery file
- live camera only
- valid video uploads immediately
- server timestamp stored
- failed connection means no completion

### Milk
- employee records litres per cow
- totals calculated correctly
- cow history visible

### Expense
- employee submits expense
- admin approves
- audit entry exists

### Request
- employee submits request
- authorized approver decides
- decision visible to employee

### RBAC
- employee cannot call admin-only server actions
- guest cannot access internal data

---

## 43. Timeline

A realistic MVP:

### Two capable developers
Approximately 12–16 weeks.

### One developer
Approximately 4–5 months.

Do not target a production-quality version in four weeks.

---

## 44. Immediate Build Order

Start with:

```text
1. Next.js app
2. Cloudflare deployment
3. D1
4. Drizzle
5. R2
6. health/connectivity
7. auth
8. roles/permissions
9. employees
10. cows
```

Then build the task engine.

Do not build reports first.
Do not build guest pages first.
Do not spend time on visual polish before task creation and proof work.
