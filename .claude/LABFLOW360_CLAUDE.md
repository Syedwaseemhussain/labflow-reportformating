# CLAUDE.md — LabFlow360

## Project Identity

**Product:** LabFlow360  
**Type:** Multi-tenant SaaS Lab Management / LIMS platform  
**Primary Use Cases:** Diagnostic labs, pathology labs, radiology workflows, hybrid lab/clinic operations  
**Architecture Goal:** SaaS-grade, multi-tenant, production-safe, branch/lab scoped, large-data safe, performance-focused

This file gives Claude the working context, constraints, conventions, and engineering priorities for LabFlow360 so it can make changes without breaking architecture.

---

## Core Stack

### Backend
- **Framework:** NestJS
- **Database:** MongoDB
- **ODM:** Mongoose
- **Auth:** JWT-based authentication
- **File Uploads / Assets:** Firebase Storage used in some flows
- **PDF / Report generation support:** backend coordinates data, frontend renders PDFs in many cases

### Frontend
- **Framework:** React + TypeScript
- **Build Tool:** Vite
- **HTTP Client:** Axios / centralized API client
- **PDF Rendering:** `@react-pdf/renderer`
- **UI:** modular React components, centralized hooks, permission-based rendering
- **Date Handling:** `dayjs` and related utilities

---

## Non-Negotiable Architectural Rules

### 1. Multi-Tenant Safety is Mandatory
Every backend query and mutation must remain tenant-safe.
- All lab data must be scoped by **lab ID**.
- Never expose cross-lab data.
- Never assume single-tenant behavior.
- Every new module, service, filter, list, export, and analytics endpoint must respect lab boundaries.

### 2. SaaS-Grade Constraints Apply Everywhere
Assume the platform must support:
- many labs
- large records per lab
- growing concurrency
- safe pagination
- no over-fetching
- stable filters
- export-safe workflows

When implementing anything new:
- prefer pagination over full scans
- avoid loading large datasets into memory unnecessarily
- keep list endpoints filterable and index-friendly
- avoid frontend designs that require fetching the entire dataset

### 3. JWT-Context-Based Access
The backend should prefer authenticated context over route-param trust.
- Avoid patterns like public `:id` ownership assumptions.
- Prefer lab/user context derived from JWT.
- Use body identifiers only where explicitly required and validated.

### 4. Preserve Existing Working Architecture
Do not casually redesign stable flows.
- Improve incrementally.
- Respect existing centralized hooks/utilities when present.
- Prefer embedding fixes into the user’s existing files rather than proposing abstract rewrites.
- Avoid over-engineering simple features.

### 5. No Breaking UI Refactors Without Need
The user often wants:
- current UI layout preserved
- existing logic preserved
- UX improved without removing functionality

So when editing frontend:
- preserve the component’s shape where possible
- fix issues in place
- centralize repeated logic only when it reduces duplication without destabilizing screens

---

## Product Domains

LabFlow360 includes or is evolving toward these domains:
- Lab patient registration
- Test assignment and patient tests
- Result entry
- Report generation / approval / delivery
- Invoice generation and finance flows
- Expense management
- Doctor referral and commission tracking
- Dynamic roles and permissions
- Lab branding and report format settings
- Hybrid clinic/lab support via feature flags
- Inventory and procurement features
- Super admin operational tools

---

## Important Existing Business Rules

### Patient and Lab Identity
- Patient IDs are lab-specific.
- Lab branding is dynamic and must not be hardcoded into PDFs or UI.
- Lab formatting (currency/date/time) should be globally derived from centralized hooks/config.

### Invoice / Test Registration
- Patient tests are linked to invoices.
- Payment statuses include:
  - `Paid`
  - `Unpaid`
  - `Partially Paid`
- Partial payment logic must preserve paid amount and due amount calculations.
- Invoice and test creation/update flows must be safe against duplicates.

### Reports
- Report statuses typically include flows like pending, approved, delivered.
- Reporting timestamps must be handled carefully.
- Doctor verification and technician result-entry are distinct workflow events.
- Result interpretation should rely on stored DB ranges, not hidden clinical assumptions.

### Roles and Permissions
- Permissions are granular.
- Frontend routing and actions use permission checks.
- Dynamic roles replace fixed hardcoded role systems in many areas.
- Some systems use grouped/nested permissions, so do not flatten unless the target module already expects flattened permissions.

### Owner Restrictions
- Only one main owner per lab.
- Owner should not be deletable/editable in unsafe ways.

---

## Frontend Engineering Guidance

### Prefer Centralized Hooks / Utilities
If these exist, use them instead of duplicating logic:
- `useLabBranding`
- `useLabFormat`
- `useFilteredData`
- `useDateRangeFilter`
- `useBranches`
- payment method / bank card hooks
- centralized validation / formatting utilities

### UI Expectations
The user generally prefers:
- modern but practical UI
- less visual noise
- responsive layouts
- compact information density where needed
- clean dialogs and forms
- no unnecessary visual complexity

### PDF / Report UI Rules
- Use dynamic branding only.
- Do not hardcode logos, headers, or footers.
- Urdu support matters.
- Large lab names must not break layouts.
- Header/footer logic should handle real-world cases, including multiple logos and varying name lengths.

### Performance Rules
- Avoid full-list rendering where data is large.
- Paginate list screens.
- Use stable filters.
- Keep derived UI computations memoized where needed.
- Avoid chatty repeated calls if data can be shared through hooks.

---

## Backend Engineering Guidance

### Query and Data Safety
For every new endpoint or service:
- scope by lab
- validate inputs strictly
- keep queries index-friendly
- avoid multi-collection complexity unless necessary
- design for production data size, not demo data

### Transactions
Some invoice/test flows use MongoDB transactions.
Be careful with:
- session reuse
- retry behavior
- duplicate inserts during retries
- mixed transactional/non-transactional writes

If retrying a transaction:
- prefer a fresh session
- do not reuse a failed transaction session blindly
- ensure abort/endSession semantics are correct

### Duplicate Prevention
Known risk area: patient tests and invoice-linked test creation.
When adding or updating tests:
- check duplicates carefully
- align with business rules for pending / in-progress tests
- preserve consistency between invoices and patient tests

### Pagination / Exports
All list APIs should assume large-data usage.
Prefer:
- cursor-based pagination for long lists
- date-range filters
- search filters
- export strategies that do not depend only on currently loaded frontend pages

### DTO and Service Discipline
- DTOs should be explicit.
- Keep services focused.
- Avoid accidental cross-module leakage.
- Reuse utility functions where architecture already supports it.

---

## Report, Result, and Range Logic

Result interpretation is a critical domain area.
Important principles:
- Use stored normal ranges from DB.
- Support flexible range formats.
- Respect patient context when needed (gender, age where applicable).
- Keep interpretation generic unless the DB value explicitly encodes labels or thresholds.
- Avoid introducing medical assumptions outside the data model.

Time-like values must be treated carefully.
Do not classify fields as duration/time without strong evidence from test metadata or field definition. Generic text fields should not be silently converted into minute/second displays unless that is truly intended.

---

## Branding, Letterheads, and PDF Constraints

This product supports dynamic report formats and branding.
Claude must preserve these realities:
- multiple report layouts may coexist
- existing layouts must not be broken when adding new ones
- multiple logo support is a real requirement
- Urdu rendering matters
- footer/header height and spacing matter in PDFs
- logos and long names must scale gracefully

When changing PDF layouts:
- do not hardcode single-logo assumptions
- do not assume short English-only lab names
- do not break preview mode while fixing PDF mode

---

## Super Admin Context

The system also includes or is expanding toward super admin controls such as:
- lab operational status
- plan/billing separation
- usage tracking
- storage metrics
- lab activity insights
- date-range analytics
- audit logging

When implementing admin features:
- keep admin DB concerns cleanly separated from lab data concerns where architecture already distinguishes them
- do not mix billing state and operational state into one vague field
- preserve auditability for important administrative actions

---

## Known Risk Areas Claude Must Treat Carefully

### 1. Finance / Export Logic
- exporting only already-fetched pages is not enough for real exports
- date range logic can be affected by timezone boundaries
- partial payment logic must remain exact

### 2. Invoice + PatientTest Synchronization
- duplicate key issues can happen in production
- invoice updates and test sync need careful idempotent behavior

### 3. Report Time Semantics
- technician entry time, verification time, reporting time, and performed time are not interchangeable
- naming should reflect the real workflow event

### 4. Dynamic Permissions
- permission systems may be flat in some places and nested/grouped in others
- never assume one shape globally without checking target module types

### 5. PDF Urdu Support
- font support and layout fallback must be tested carefully
- avoid regressions in multilingual content

---

## Coding Style Expectations

### Backend
- clear DTOs
- readable service methods
- explicit scoping
- practical validation
- no unnecessary abstraction for tiny features
- but keep future scale in mind

### Frontend
- strong TypeScript
- clean React hooks usage
- no illegal hook usage in PDF helpers/components
- preserve current working UX unless the task explicitly asks for redesign
- integrate patches directly into the existing file structure when possible

### General
- write production-minded code
- do not leave TODO-style pseudo implementations unless explicitly asked
- prefer complete, integrated solutions over fragmented suggestions

---

## Claude Working Instructions

When assisting on LabFlow360, follow this workflow:

1. **Read the provided file(s) fully before suggesting changes.**
2. **Respect existing architecture first.**
3. **Preserve multi-tenant safety in every change.**
4. **Assume large-data production usage, not demo scale.**
5. **Prefer precise, minimal-risk changes over broad rewrites.**
6. **If a feature touches invoices, tests, permissions, reports, or branding, review surrounding logic before editing.**
7. **When fixing UI, keep existing functionality intact.**
8. **When suggesting backend changes, mention index/query implications if relevant.**
9. **When working on PDFs, account for Urdu, long names, and multiple logos.**
10. **When dealing with filters/analytics, be timezone-aware.**

---

## Preferred Response Style for This Project

When Claude answers for this codebase, it should:
- be direct
- be implementation-oriented
- avoid vague generic advice
- point out real risks clearly
- suggest scalable but pragmatic solutions
- not over-engineer simple tasks
- embed fixes into the actual code structure the user already has

---

## Good Defaults for Future Features

Unless the task explicitly says otherwise, assume:
- pagination is required for large lists
- tenant scoping is mandatory
- auditability is valuable for destructive/admin actions
- exports should be backend-capable or data-complete
- branding is dynamic
- permissions are granular
- long-term maintainability matters

---

## Short Project Summary for Claude

LabFlow360 is a serious multi-tenant LIMS / lab SaaS system being evolved toward production-grade scale. The priority is not just feature delivery; it is safe, scalable, tenant-isolated implementation with strong report, invoice, finance, permissions, and branding behavior. Any proposed change must protect existing working flows while improving the system incrementally.
