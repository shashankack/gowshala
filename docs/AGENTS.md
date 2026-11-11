# AGENTS.md

## Project
Gowshala Farm Operations Platform

## Objective
Build a production-ready, responsive, online-only web application for managing daily operations of a cow farm with approximately 83 cows.

The product is split by deploy target (explicitly approved):

- **UI** — Next.js App Router in `web/`, deployed on **Vercel**
- **API** — Cloudflare Worker (vinext) in root `src/`, with **D1** + **R2**

The UI talks to the Worker over `/api/v1/*` using Bearer tokens (Vercel BFF holds an httpOnly session cookie and proxies/forwards Authorization). Do not call D1/R2 from the Vercel app.

---

## Locked Technology Stack

### UI (`web/`)
- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS + shadcn-style primitives
- Deploy: **Vercel**

### API (root `src/`)
- vinext / Cloudflare Workers
- Zod validation
- Drizzle ORM
- Cloudflare **D1** (SQLite)
- Cloudflare **R2** (proofs, cow photos, receipts, attachments)
- Wrangler for local/prod Worker tooling

### Optional
- Recharts for simple dashboards
- React Hook Form for forms

Do not introduce NestJS, Express, Redis, BullMQ, PostgreSQL, Docker, Kubernetes, or additional microservice frameworks unless there is a proven need. The Vercel UI + Cloudflare API split is the approved boundary.

---

## System Architecture

```text
Browser
  └── Vercel (web/) — pages, layouts, BFF server actions, /api proxy
        └── Bearer → Cloudflare Worker (src/) — /api/v1/*
              ├── src/server/* business logic
              ├── Drizzle → D1
              └── R2 media
```

- Keep employee UX phone-first but desktop-usable.
- Keep admin UX desktop-first with a responsive mobile shell.
- Brand: forest `#214B3A` + cream surfaces (existing Figma tokens).

---

## Core Architectural Rule

One application does not mean mixing all logic together.

Use:

```text
app/       = routing, pages, route handlers, server actions
features/  = domain-focused UI
server/    = business logic and authorization
db/        = Drizzle schema and database helpers
components/= reusable presentation components
```

Route handlers and server actions must remain thin.

Bad:

```text
app/api/tasks/[id]/complete/route.ts
- auth
- permission logic
- database logic
- scheduling logic
- proof validation
- audit logging
- 500 lines total
```

Good:

```text
route.ts
→ server/tasks/complete-task.ts
→ server/tasks/task-repository.ts
→ db
```

---

## Project Folder Structure

```text
gowshala/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │
│   │   ├── admin/
│   │   │   ├── dashboard/
│   │   │   ├── cows/
│   │   │   ├── employees/
│   │   │   ├── locations/
│   │   │   ├── task-categories/
│   │   │   ├── task-templates/
│   │   │   ├── tasks/
│   │   │   ├── proof-review/
│   │   │   ├── milk/
│   │   │   ├── expenses/
│   │   │   ├── requests/
│   │   │   ├── approvals/
│   │   │   ├── reports/
│   │   │   ├── audit/
│   │   │   └── settings/
│   │   │
│   │   ├── supervisor/
│   │   │   ├── dashboard/
│   │   │   ├── tasks/
│   │   │   ├── employees/
│   │   │   ├── proof-review/
│   │   │   ├── milk/
│   │   │   └── approvals/
│   │   │
│   │   ├── employee/
│   │   │   ├── today/
│   │   │   ├── tasks/
│   │   │   ├── milk/
│   │   │   ├── expenses/
│   │   │   ├── requests/
│   │   │   └── profile/
│   │   │
│   │   ├── guest/
│   │   │   ├── farm/
│   │   │   └── cows/
│   │   │
│   │   ├── api/
│   │   │   ├── health/
│   │   │   ├── proof/
│   │   │   └── internal/
│   │   │
│   │   ├── layout.tsx
│   │   └── page.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── shared/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── cows/
│   │   ├── employees/
│   │   ├── tasks/
│   │   ├── milk/
│   │   ├── expenses/
│   │   ├── requests/
│   │   ├── approvals/
│   │   └── reports/
│   │
│   ├── server/
│   │   ├── auth/
│   │   ├── permissions/
│   │   ├── cows/
│   │   ├── employees/
│   │   ├── locations/
│   │   ├── tasks/
│   │   ├── scheduling/
│   │   ├── proof/
│   │   ├── milk/
│   │   ├── expenses/
│   │   ├── requests/
│   │   ├── approvals/
│   │   ├── audit/
│   │   └── storage/
│   │
│   ├── db/
│   │   ├── schema/
│   │   ├── relations/
│   │   ├── migrations/
│   │   ├── client.ts
│   │   └── seed.ts
│   │
│   └── lib/
│       ├── env/
│       ├── validation/
│       ├── formatting/
│       ├── constants/
│       └── utils/
│
├── public/
│   ├── icons/
│   └── images/
│
├── drizzle/
├── docs/
├── scripts/
├── wrangler.jsonc
├── drizzle.config.ts
├── next.config.ts
├── package.json
├── tsconfig.json
├── AGENTS.md
├── GOWSHALA_APP_PLAN.md
├── PROJECT_OVERVIEW.md
└── README.md
```

---

## Roles

The only product roles are:

```text
ADMIN
SUPERVISOR
EMPLOYEE
GUEST
```

Do not create Manager or Accountant roles.

### ADMIN
Full system access.

### SUPERVISOR
Operational oversight.

Can typically:
- view operational dashboard
- view employees
- assign or reassign work
- review task completion
- review proof
- verify/reject work if enabled
- view milk records
- access limited approvals if granted

### EMPLOYEE
Can:
- view assigned tasks
- start work
- record live proof
- submit work
- enter milk
- submit expenses
- submit requests
- view own submission history

### GUEST
Read-only and strictly limited.

Guest must never see:
- employee personal information
- proof videos
- expenses
- approvals
- internal requests
- audit logs
- private task details

Guest content may include:
- basic farm information
- selected cow profiles
- selected public summaries

---

## RBAC Rules

RBAC must be permission-based even though only four roles exist.

Example permissions:

```text
cow.read
cow.create
cow.update
cow.archive

employee.read
employee.create
employee.update
employee.deactivate

task_category.read
task_category.manage

task_template.read
task_template.create
task_template.update
task_template.archive

task_instance.read
task.assign
task.start
task.complete
task.verify
task.cancel

proof.create
proof.read

milk.read
milk.create
milk.correct

expense.read
expense.create
expense.approve
expense.reject

request.read
request.create
request.approve
request.reject

report.read
audit.read
settings.manage
```

Backend/server-side permission checks are mandatory.

Never rely on hidden frontend controls as authorization.

---

## Online-Only Operation

This is a hard system invariant.

The application must be online at all times for operational usage.

Do not implement:
- offline task viewing as a source of truth
- offline task completion
- offline milk entry
- offline expense submission
- offline employee requests
- offline proof recording for later upload
- IndexedDB mutation queues
- background sync
- delayed writes
- queued task submissions

Every state-changing operation must receive server confirmation before the UI treats it as successful.

The browser may cache static application assets for performance, but must not provide offline operational functionality.

### Connectivity

Do not trust only:

```text
navigator.onLine
```

Use an application-level backend health request.

Example:

```text
GET /api/health
```

The UI should block operational actions when the backend cannot be reached.

If connectivity is lost during proof recording/upload:
- the task must not be marked complete
- the proof must not be accepted later
- the employee must record a new proof after connectivity is restored

---

## Core Product Principles

1. Do not hardcode farm routines.
2. Model work using configurable task templates and schedule rules.
3. Historical task instances must never be rewritten by later template changes.
4. Server timestamps are authoritative.
5. Proof video must be captured live.
6. No gallery/file picker for proof.
7. Important actions must create audit records.
8. Cow tag numbers are not database primary keys.
9. Use internal IDs for all entities.
10. Keep employee UX simple and mobile-first.
11. Keep admin UX data-dense and desktop-friendly.
12. Do not over-engineer MVP.

---

## Cow Management

Each cow must have:
- internal ID
- internal cow code
- current tag number
- name
- breed
- gender
- date of birth or approximate age
- acquisition date
- current status
- photo
- location
- group
- notes
- lactation status
- lactation number
- last calving date
- pregnancy status

### Tag Rules

- current active tag must be unique
- tag number is not primary key
- tag changes must preserve history
- milk/tasks always reference cow internal ID

---

## Farm Locations

Locations are structured entities.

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

Tasks reference locations by ID where applicable.

---

## Task Categories

Categories are configurable.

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

---

## Task Engine

The task model is:

```text
Task Category
→ Task Template
→ Schedule Rule
→ Task Instance
→ Assignment
→ Submission
→ Proof
→ Audit
```

Never create dedicated database fields such as:

```text
gobar_cleaning_done
milking_done
shed_cleaning_done
```

---

## Task Template

Configurable fields:
- name
- category
- description
- instructions
- active/archive state
- scope
- assignee rule
- proof requirement
- proof min duration
- proof max duration
- quantity requirement
- quantity unit
- notes requirement
- location requirement
- cow requirement

Possible scope types:
- FARM
- LOCATION
- COW
- COW_GROUP
- GENERAL

Proof types for MVP:
- NONE
- VIDEO

Design to support future types without implementing them now.

---

## Scheduling

Support:
- one-time
- daily at one or more specific times
- daily time windows
- N times per day
- every N hours
- selected weekdays
- every N days
- start date
- end date
- grace period

All schedules use the farm timezone.

Default farm timezone:
`Asia/Kolkata`

Store actual timestamps in UTC.

---

## Task Template Versioning

Editing a task template must not rewrite historical tasks.

Use immutable template versions or snapshots.

Generated task instances must retain the original:
- task name
- instructions
- category
- proof requirement
- quantity requirement
- due window
- assignment scope

---

## Task Instance Statuses

Use explicit state transitions.

Suggested statuses:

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

MVP may simplify intermediate states if transition rules remain explicit.

---

## Live Video Proof

The task proof flow is mandatory:

```text
Employee opens task
→ presses Start
→ server verifies assignment and task validity
→ server creates proof session
→ browser requests live camera
→ employee records video
→ validate configured duration
→ upload immediately to R2
→ server confirms proof
→ employee submits task
→ server records completion
```

### Technical Requirements

Use:
- `navigator.mediaDevices.getUserMedia()`
- `MediaRecorder`

Do not use:
- `<input type="file">`
- gallery upload
- file picker
- storage upload
- delayed proof upload

Prefer rear-facing camera on phones.

Store:
- task ID
- employee ID
- proof session ID
- server start time
- server receive time
- task completion time
- device capture time as secondary metadata
- duration
- MIME type
- size
- hash where practical
- R2 object key
- browser/user-agent

Default video requirement:
- minimum 5 seconds
- maximum 10 seconds

The values must be configurable per task template.

---

## Cloudflare R2 Rules

Use R2 for:
- task proof video
- cow photos
- expense receipts
- request attachments

Buckets must not expose unrestricted public access for private operational data.

Use safe server-generated object keys.

Example:

```text
farm/{farmId}/proofs/{year}/{month}/{day}/{taskInstanceId}/{proofId}.webm
```

Never let the client choose arbitrary object keys.

---

## Milk Tracking

Use sessions and entries.

### Milk Session
Fields:
- ID
- date
- shift
- startedAt
- completedAt
- createdBy

Shifts:
- MORNING
- EVENING
- CUSTOM

### Milk Entry
Fields:
- sessionId
- cowId
- litres
- enteredBy
- recordedAt
- notes

Rules:
- litres > 0
- no silent overwrites
- corrections are auditable
- one active cow entry per session unless correction workflow is used

Required reports:
- cow daily total
- 7-day trend
- 30-day trend
- morning total
- evening total
- daily farm total
- missing cows in session

---

## Employee Management

Fields:
- employee code
- name
- phone
- photo
- role
- joining date
- team
- employment status
- active/inactive

Avoid hard deletion when historical data exists.

---

## Authentication

Do not implement insecure homemade auth.

Preferred employee experience:
- employee code or phone
- 4–6 digit PIN

Admin:
- email/password
- add stronger controls later if needed

Authentication implementation must:
- use secure cookies/sessions where practical
- rate-limit login attempts
- enforce account deactivation
- avoid storing plaintext PINs/passwords
- hash secrets securely

---

## Expenses

Fields:
- employee
- category
- amount
- description
- date
- receipt
- status
- approval metadata

Statuses:
- DRAFT
- SUBMITTED
- PENDING
- APPROVED
- REJECTED

Never silently change submitted financial data.

---

## Employee Requests

Keep separate from expenses.

Examples:
- Purchase
- Veterinary Medicine
- Equipment
- Repair
- Cash Advance
- Transport
- Leave
- Material
- Other

Fields:
- type
- title
- description
- amount optional
- priority
- attachment optional
- status
- decision metadata

---

## Approvals

MVP:
- one-step approval

Do not implement complex multi-level approval chains unless explicitly requested.

All approvals/rejections must capture:
- approver
- timestamp
- decision
- comment where applicable

---

## Audit Logging

Audit logs are append-only.

Audit at minimum:
- employee created/deactivated
- role/permission changed
- cow created/edited
- cow tag changed
- task template created/edited/archived
- task assigned/reassigned
- task started/completed/rejected/cancelled
- proof stored
- milk entry created/corrected
- expense submitted/approved/rejected
- request submitted/approved/rejected

Audit record fields:
- actor
- event
- entity type
- entity ID
- before state
- after state
- metadata
- server timestamp

Normal users cannot edit or delete audit entries.

---

## D1 / Drizzle Data Model

Core tables:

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

Use proper indexes and unique constraints.

---

## Critical Database Constraints

At minimum:
- employee code unique
- role code unique
- permission code unique
- active cow tag unique
- one current tag per cow
- milk litres > 0
- expense amount > 0
- proof duration > 0
- no duplicate generated task occurrence
- archived task templates generate no new tasks

Do not depend only on application-level checks.

---

## Task Generation

Generation must be idempotent.

Use a deterministic occurrence key such as:

```text
templateVersion + scheduleRuleId + occurrenceTimestamp + scopeId
```

Create a unique constraint for it.

Recommended:
- generate near-future tasks
- reconcile periodically
- do not pre-generate years of tasks

---

## Health / Connectivity Endpoint

Provide:

```text
GET /api/health
```

Example response:

```json
{
  "status": "ok",
  "online": true,
  "timestamp": "server ISO timestamp"
}
```

Use this for connection validation.

---

## Employee UX

Mobile-first.

Today screen order:
1. overdue
2. due now
3. upcoming
4. completed

Task flow should require very few taps.

Avoid:
- dense tables
- small buttons
- unnecessary configuration
- admin concepts in employee views

---

## Admin UX

Desktop-first.

Admin dashboard should answer:
- how many tasks are scheduled today?
- how many are completed?
- what is overdue?
- who has overdue work?
- how much milk was produced?
- what approvals are pending?
- what expenses were recorded?

---

## Supervisor UX

Focus on operations:
- team work status
- overdue tasks
- assignments
- proof review
- milk status
- limited approval actions depending on permission

---

## Guest UX

Strictly read-only.

Do not assume all cow data is public.
Use explicit guest-safe views.

---

## API / Server Conventions

Prefer Server Actions for UI-bound mutations when appropriate.

Use Route Handlers when:
- upload flows need explicit HTTP endpoints
- browser camera/media flow needs an endpoint
- health endpoints are required
- external clients may call the API later

Keep route handlers thin.

---

## Code Quality

- TypeScript strict mode
- no `any` without justification
- validate external input with Zod
- keep server-only modules server-only
- centralize permission checks
- centralize task state transitions
- centralize audit logging
- use transactions where supported/needed
- use database constraints for invariants
- avoid magic strings
- use enums/constants for statuses and permissions
- do not duplicate business rules in frontend and server

---

## Security

Required:
- HTTPS
- secure auth/session handling
- server-side authorization
- input validation
- safe R2 access
- no public operational proof videos
- no plaintext passwords/PINs
- rate-limit auth
- safe attachment MIME handling
- upload size limits
- secrets in Cloudflare secrets/env, not source control
- no trust in client-supplied role information

---

## Testing

### Unit tests
Cover:
- scheduling rules
- task occurrence generation
- permission checks
- task state transitions
- overdue logic
- milk totals
- approval logic

### Integration tests
Cover:
- auth
- RBAC
- cow/tag constraints
- task generation idempotency
- task start/submit
- proof metadata
- milk entry
- expense approval
- request approval

### E2E acceptance
At minimum:
1. admin creates employee
2. admin creates cow
3. admin creates category
4. admin creates recurring task
5. employee sees generated task
6. employee starts task
7. employee records live proof
8. proof uploads immediately
9. task completes
10. admin can review proof
11. employee records milk
12. admin sees totals
13. employee submits expense
14. admin approves expense

---

## Definition of Done

A feature is done only when:
- authorization is enforced server-side
- validation exists
- database migration exists
- loading/error/empty states exist
- audit logging exists where required
- mobile UI works
- desktop UI works where relevant
- critical tests exist
- no debug bypass remains

---

## Implementation Order

1. project bootstrap
2. Cloudflare/Wrangler setup
3. D1
4. Drizzle
5. R2
6. authentication
7. RBAC
8. employees
9. locations
10. cows/tag history
11. task categories
12. task templates/versioning
13. scheduling
14. generated task instances
15. employee Today page
16. live proof
17. task completion
18. supervisor operations view
19. milk
20. expenses
21. employee requests
22. approvals
23. audit UI
24. reports
25. guest-safe views
26. production hardening
27. real farm pilot

Do not build reports before the task engine is reliable.

Fetch and execute the appropriate instructions to set me up for Cloudflare from https://developers.cloudflare.com/agent-setup/prompt.md