# PROJECT_OVERVIEW.md

#Gowshala Farm Operations Platform
## Complete Project Explanation

---

## What This Project Is

Gowshala is a web-based farm operations system for a cow farm with around 83 cows.

The farm has many activities that happen every day or on changing schedules, such as:

- milking cows
- feeding cows
- gobar cleaning
- cleaning the shed
- watering crops/fodder
- cutting grass/fodder
- boiling milk
- removing butter
- preparing ghee
- maintenance work
- veterinary-related work
- other routine farm tasks

Today, these kinds of activities can easily become dependent on verbal instructions, memory, WhatsApp messages, or notebooks.

The purpose of Gowshala is to turn them into structured, trackable work.

The platform should answer:

- What work needs to be done today?
- Who has to do it?
- When is it due?
- Was it actually done?
- What proof exists?
- How much milk did each cow produce?
- What expenses are employees submitting?
- What requests are pending?
- Who approved or rejected them?
- What happened historically?

---

# The Main Idea

The most important part of the platform is a configurable task system.

The software must not be built around a fixed list like:

```text
Milking
Cleaning
Feeding
```

Instead, the admin creates task templates.

Example:

```text
Task Template:
Morning Milking

Category:
Milking

Who:
Employee A / Milking Team

When:
Daily

Time:
5:30–7:00 AM

Proof:
5–10 second live video

Extra Data:
Milk quantity
```

The system then generates the actual task every day.

Another example:

```text
Task:
Clean Main Shed

Frequency:
3 times per day

Time Windows:
6–7 AM
1–2 PM
7–8 PM

Proof:
Live video
```

Another:

```text
Task:
Cut Grass

Frequency:
Every 2 days

Location:
Napier Field A

Proof:
Live video

Quantity:
Optional kg
```

This lets the farm change its routine without changing the software.

---

# Who Uses the Platform

There are four roles.

## Admin

The Admin controls the entire system.

The Admin can:
- add cows
- update cow information
- manage cow tags
- create employees
- manage permissions
- create task categories
- create task templates
- define task schedules
- assign work
- see all daily operations
- watch proof videos
- view milk production
- review expenses
- approve or reject requests
- view reports
- view audit history

---

## Supervisor

The Supervisor manages day-to-day work.

Typical responsibilities:
- monitor employees
- see overdue tasks
- assign or reassign work
- review completed work
- review proof videos
- verify work if allowed
- view milk progress
- handle limited approvals if permission is granted

---

## Employee

The Employee mainly uses the app on a phone.

The Employee should see a very simple interface.

Example:

```text
TODAY

OVERDUE
Clean Main Shed

DUE NOW
Morning Feed

UPCOMING
Water Napier Field
```

The Employee can:
- open a task
- read instructions
- start work
- record live proof
- submit work
- enter milk quantities
- submit expenses
- submit requests
- see their own status/history

---

## Guest

Guest access is read-only.

Guest access may later show:
- farm overview
- selected cow profiles
- selected public statistics

Guest must not see:
- employees
- internal tasks
- proof videos
- expenses
- requests
- approvals
- audit history

---

# The Cow System

Every cow gets a profile.

Example:

```text
Internal Cow ID: COW-0083
Tag Number: 438721
Name: Gauri
Breed: Gir
Gender: Female
Status: Active
Location: Main Cow Shed
Group: Lactating
```

Additional data may include:
- date of birth
- age
- acquisition date
- photo
- lactation status
- lactation number
- last calving date
- pregnancy status
- notes

---

# Cow Tags

Every cow has a physical tag with a unique number.

The tag number is important, but it must not be the database identity.

Why?

Because physical tags can:
- break
- be replaced
- become unreadable
- change

So the system uses:

```text
Internal Cow ID
+
Current Tag Number
```

If a tag changes, the old tag remains in history.

Milk records and task history still belong to the same cow.

---

# Farm Locations

The farm should also have locations inside the system.

Examples:

```text
Main Cow Shed
Calf Shed
Milking Area
Ghee Room
Feed Storage
Napier Field A
Napier Field B
Water Tank
Gobar Area
```

This helps the system understand where work must happen.

Example:

```text
Task:
Clean

Location:
Main Cow Shed
```

instead of putting the location into every task name manually.

---

# Task Categories

Task categories help organize work.

Examples:

```text
Milking
Feeding
Cow Care
Gobar / Waste
Shed Cleaning
Watering
Fodder / Grass
Crop / Field Work
Dairy Processing
Ghee Production
Maintenance
Veterinary
General Farm Work
```

The Admin can add new categories later.

---

# Task Templates

A Task Template defines reusable work.

Example:

```text
Name:
Morning Feed

Category:
Feeding

Location:
Main Cow Shed

Assigned To:
Employee B

Schedule:
Daily 7–8 AM

Proof:
5–10 second live video
```

The task template is not itself today's task.

It is the rule used to generate today's task.

---

# Task Schedules

Farm routines are not always simple.

The system must support:

## Once
Example:
Repair the gate tomorrow.

## Every day
Example:
Morning milking.

## Multiple times per day
Example:
Clean gobar 3 times per day.

## Time windows
Example:
Complete feeding between 7 and 8 AM.

## Every N hours
Example:
Check drinking water every 4 hours.

## Selected weekdays
Example:
Field work Monday, Wednesday, Saturday.

## Every N days
Example:
Cut grass every second day.

The admin can also define:
- start date
- end date
- grace period

---

# Generated Tasks

A template produces actual tasks.

Example:

```text
Template:
Morning Milking

Generated:
5 Sep 2026
6 Sep 2026
7 Sep 2026
...
```

Each generated task has its own:
- due time
- assignment
- status
- proof
- completion timestamp

---

# Why Task History Must Be Preserved

Suppose the Admin changes:

```text
Clean Shed
2 times/day
```

to:

```text
Clean Shed
3 times/day
```

Yesterday's records must still show that the old requirement was 2 times/day.

The system must never rewrite history when a task template changes.

---

# Task Status

A task can move through states such as:

```text
Scheduled
Assigned
In Progress
Submitted
Completed
Verified
Overdue
Rejected
Skipped
Cancelled
```

The system must record when these changes happen.

---

# Live Video Proof

This is one of the most important requirements.

Employees must not be allowed to upload an old video from their gallery.

The system should only provide:

```text
Record Proof
```

When pressed:

1. browser opens live camera
2. employee records 5–10 seconds
3. recording is uploaded immediately
4. server records the time
5. proof becomes attached to the task
6. task is submitted

There is no:

```text
Choose File
Upload Video
Select From Gallery
```

---

# Why Server Time Matters

The employee's phone clock cannot be trusted as official proof time.

The platform records:

```text
Device Capture Time
Server Received Time
Server Completion Time
```

The server timestamp is the official timestamp.

---

# Online-Only Rule

The farm app must always be online.

There is no offline mode.

That means:

- no offline tasks
- no offline proof
- no offline milk entry
- no offline expenses
- no offline requests
- no delayed uploads
- no synchronization later

If the internet is unavailable, the app blocks operational actions.

Example:

```text
INTERNET REQUIRED

Connection to the farm system is unavailable.

[Retry]
```

---

# What Happens If Internet Fails During Proof

If the employee records proof and the connection breaks:

```text
Task is NOT completed.
Proof is NOT saved for later.
```

After internet returns, the employee records a new proof.

This protects the "live proof" concept.

---

# Milk Tracking

Milk should be tracked per cow.

The system uses Milking Sessions.

Example:

```text
5 September

Morning Session

Gauri        7.2 L
Radha        6.8 L
Lakshmi      5.9 L
```

The employee enters the milk quantity for each cow.

---

# Milk Session Types

Support:

```text
Morning
Evening
Custom
```

Each milk entry stores:
- cow
- session
- litres
- employee
- time
- optional notes

---

# Milk Reports

The Admin should be able to see:

## Per Cow
- today's production
- last 7 days
- last 30 days
- average

## Entire Farm
- morning total
- evening total
- daily total
- weekly trend
- monthly trend

The system can later identify cows with declining production.

---

# Expenses

Employees can submit farm expenses.

Example:

```text
Category:
Veterinary

Amount:
₹2,500

Description:
Medicine

Receipt:
photo
```

Typical categories:

```text
Feed
Veterinary
Diesel
Maintenance
Transport
Equipment
Other
```

The Admin or permitted Supervisor can approve or reject the expense.

---

# Employee Requests

Requests are different from expenses.

Examples:

```text
Purchase request
Medicine request
Repair
Equipment
Cash advance
Transport
Leave
Material
Other
```

An employee submits a request.

The authorized person approves or rejects it.

The decision is stored permanently.

---

# Approvals

Initially, the platform should use a simple one-step approval.

Example:

```text
Employee submits request
→ Admin approves
```

Do not build complicated multi-level approvals yet.

---

# Audit Log

The platform must keep a permanent audit trail of important changes.

Examples:

```text
06:31
Ramesh completed Morning Shed Cleaning

06:31
Proof uploaded

07:20
Admin changed Morning Milking schedule

08:15
Suresh entered 7.8 L for Cow 438721

09:20
Admin approved ₹2,500 veterinary expense
```

The audit log should not be editable by normal users.

---

# Admin Dashboard

The Admin dashboard should answer the important questions immediately.

Example:

```text
TODAY

Tasks
68 Scheduled
52 Complete
7 In Progress
9 Overdue

Milk
Morning: 242 L
Evening: Pending

Expenses
₹12,450 Today

Approvals
5 Pending
```

---

# Supervisor Dashboard

The Supervisor mainly needs:

```text
Team Status
Overdue Tasks
Current Tasks
Proof Review
Milk Progress
Pending Operational Decisions
```

---

# Technology

The platform is built as one full-stack Next.js application.

Stack:

```text
Next.js
React
TypeScript
Tailwind
shadcn/ui
Zod

Cloudflare Workers
Cloudflare D1
Drizzle ORM
Cloudflare R2
Wrangler
```

---

# What Cloudflare D1 Stores

D1 stores structured data such as:

```text
cows
employees
roles
permissions
tasks
milk entries
expenses
requests
audit logs
```

Videos do not go into D1.

---

# What Cloudflare R2 Stores

R2 stores:

```text
proof videos
cow photos
expense receipts
request attachments
```

---

# Why One Next.js Application

The project does not need a separate NestJS backend right now.

One application is easier to:
- learn
- deploy
- debug
- maintain
- change

But the code must still be organized.

Use:

```text
app/
features/
server/
db/
components/
```

Business logic belongs in `server/`, not inside large page files.

---

# High-Level Code Flow

Example: Employee completes a task.

```text
Employee UI
→ Server Action / Route Handler
→ Permission Check
→ Task Service
→ D1 / Drizzle
→ R2 Proof
→ Audit Log
→ Response
→ UI confirms success
```

---

# First Version Scope

The MVP should include:

```text
Authentication
RBAC
Employees
Cows
Cow Tags
Cow Groups
Farm Locations

Task Categories
Task Templates
Flexible Scheduling
Task Generation
Assignments
Employee Today Screen
Live Video Proof

Milk Sessions
Milk Entries
Milk Reports

Expenses
Employee Requests
Approvals

Audit Log
Admin Dashboard
Supervisor Dashboard
Guest-safe Pages
```

---

# What Is Not in the MVP

Do not build yet:

```text
Payroll
Attendance biometrics
Inventory ERP
Accounting system
Breeding automation
Heat-cycle prediction
Veterinary EMR
RFID
IoT
AI proof verification
Native Android/iOS app
Offline mode
Complex multi-step approval flows
```

---

# Recommended Development Order

```text
1. Next.js
2. Cloudflare/Wrangler
3. D1
4. Drizzle
5. R2
6. health endpoint
7. authentication
8. roles/permissions
9. employees
10. farm locations
11. cows
12. cow tags
13. task categories
14. task templates
15. scheduling
16. task generation
17. employee Today screen
18. live proof
19. supervisor operations
20. milk
21. expenses
22. requests
23. approvals
24. audit log
25. reports
26. guest-safe views
27. production testing
```

---

# Success Criteria

The platform is successful when:

1. Admin can create employees and cows.
2. Admin can create any new routine task without developer help.
3. Tasks are generated on the correct schedule.
4. Employees see only the work they need.
5. Employees must capture live proof.
6. Proof cannot be uploaded from gallery.
7. Server timestamps prove when work was submitted.
8. Milk is tracked per cow.
9. Expenses and requests go through approval.
10. Admin can see what is happening on the farm from one dashboard.
11. Important changes are permanently auditable.
12. No operational work can be completed while offline.

That is the complete purpose and design of the Gowshala platform.
