# OpsPulse — DevOps Incident & Runbook Tracker

**OpsPulse** is a full-stack MERN (`MongoDB`, `Express.js`, `React.js`, `Node.js`) web application built for engineering and DevOps teams to triage production incidents, maintain chronological investigation timelines, and link standardized operational runbooks for rapid remediation.

---

## Key Features & Workflows

- **Incident Command Dashboard (`/`)**
  - Live summary cards for Total Incidents, Active Incidents, Active Critical (`SEV1`/`SEV2`), Resolved Incidents, and **Mean Time to Resolve (MTTR)** powered by MongoDB aggregation (`GET /api/incidents/analytics`).
  - Server-side pagination (`page`, `limit`) plus multi-filter search across incident keys (`INC-001`), titles, affected services, and assignees, and filters for **Status** (`open`, `investigating`, `mitigated`, `resolved`), **Severity** (`SEV1`–`SEV4`), and **Environment** (`production`, `staging`, `development`).
  - Modal workflow to report new incidents with client-side + server-side Zod validation and optional runbook linking.
- **Incident Triage, Audit Timeline & Postmortem Export (`/incidents/:id`)**
  - Clickable status workflow transitions (`open` → `investigating` → `mitigated` → `resolved`) with automatic `resolvedAt` timestamp tracking and optional transition reason notes.
  - Chronological investigation timeline recording incident creation, runbook linking, status changes, and engineer notes.
  - **Markdown Postmortem Export Modal:** Generates a formatted postmortem report (metadata, impact summary, timeline, linked runbook steps) with clipboard copy and `.md` file download.
  - Inline ownership/assignee updates, runbook attachment/unlinking, one-click CLI command copy from linked remediation steps, and confirmed incident deletion.
- **Operational Runbook Library (`/runbooks`)**
  - Searchable, category-filtered playbook library (`compute`, `database`, `networking`, `deployment`, `security`, `other`).
  - Dynamic multi-step runbook creation modal (`title`, `command`, `notes`, `tags`).
  - Referential integrity protection: prevents deleting a runbook while incidents still link to it (`409 Conflict`).
- **API Health & Security Hardening**
  - Live navbar health indicator polling `/api/health` to verify backend and MongoDB connectivity.
  - HTTP security headers via `helmet`, API rate limiting via `express-rate-limit`, JSON body size cap (`100kb`), and escaped regex queries.

---

## Technologies Used

- **Frontend:** React.js 19, React Router DOM, Vite, Lucide Icons, custom CSS variables theme
- **Backend:** Node.js, Express.js, Zod (request validation), Helmet, `express-rate-limit`, Morgan, CORS
- **Database:** MongoDB (Mongoose ODM, atomic sequential key generation via `Counter` collection, `$facet` aggregation pipeline for analytics & MTTR)
- **Testing:** Vitest, Supertest, `mongodb-memory-server`

---

## Application Architecture

OpsPulse separates HTTP concerns, validation, business logic, and Mongoose persistence into clean layers:

```text
opspulse-incident-tracker/
├── client/                     # React + Vite SPA
│   └── src/
│       ├── api/                # Fetch wrapper & typed endpoint modules
│       ├── components/         # Navbar, StatsBar, Badges, Create & Postmortem modals
│       ├── constants/          # Shared enums & date formatters
│       ├── pages/              # IncidentsPage, IncidentDetailPage, RunbooksPage
│       └── styles/             # Responsive dark DevOps UI styles
├── docs/
│   └── screenshots/            # UI screenshots for documentation
└── server/                     # Node.js + Express REST API
    ├── src/
    │   ├── config/             # Environment & MongoDB connection management
    │   ├── constants/          # Shared domain enums
    │   ├── controllers/        # HTTP req/res handlers
    │   ├── middleware/         # Zod validation & centralized error handler
    │   ├── models/             # Incident, Runbook, and Counter Mongoose schemas
    │   ├── routes/             # /api/health, /api/incidents, /api/runbooks
    │   ├── seed/               # Idempotent sample DevOps data seeder
    │   ├── services/           # Business logic & MongoDB queries/aggregations
    │   ├── utils/              # AppError, asyncHandler, escapeRegex
    │   ├── validators/         # Zod schemas for body, params, and queries
    │   ├── app.js              # Express app factory (testable without listening)
    │   └── server.js           # Server bootstrap & graceful shutdown
    └── tests/                  # Integration tests (Supertest + mongodb-memory-server)
```

### API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Backend and MongoDB connection health check |
| `GET` | `/api/incidents` | List/filter incidents with pagination (`page`, `limit`) + summary counts |
| `GET` | `/api/incidents/analytics` | MongoDB `$facet` aggregation for severity/status counts, top services, and MTTR |
| `GET` | `/api/incidents/:id` | Fetch single incident with populated `linkedRunbook` |
| `POST` | `/api/incidents` | Create incident with atomic `INC-XXX` key |
| `PATCH` | `/api/incidents/:id` | Update incident fields, status workflow, or linked runbook |
| `POST` | `/api/incidents/:id/timeline` | Append investigation note to incident timeline |
| `DELETE` | `/api/incidents/:id` | Delete an incident |
| `GET` | `/api/runbooks` | List/filter operational runbooks |
| `GET` | `/api/runbooks/:id` | Fetch a single runbook |
| `POST` | `/api/runbooks` | Create a new runbook with remediation steps |
| `PUT` | `/api/runbooks/:id` | Update an existing runbook |
| `DELETE` | `/api/runbooks/:id` | Delete an unlinked runbook (`409` if referenced by incidents) |

---

## Setup & Installation Instructions

### Prerequisites
- **Node.js** v20+ (`v24.13.0` verified) and **npm**
- A **MongoDB Atlas** cluster (or local MongoDB URI)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/Shashwat-911/opspulse-incident-tracker.git
cd opspulse-incident-tracker
npm install
npm run install:all
```

### 2. Configure Environment Variables

Create `server/.env` from the provided example:

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and set your MongoDB Atlas connection string:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/opspulse?retryWrites=true&w=majority
CORS_ORIGIN=http://localhost:5173
```

> **MongoDB Atlas Note:** Ensure your Atlas IP Access List allows your current IP address (or `0.0.0.0/0` during evaluation) and that your database user has read/write permissions.

### 3. Seed Sample Data (Recommended)

Populate realistic DevOps incidents and runbooks into MongoDB:

```bash
npm run seed
```

---

## Running & Testing the Application

### Run Development Servers (API + React Frontend)

```bash
npm run dev
```

- **Frontend:** `http://localhost:5173` (proxies `/api` requests to `http://localhost:5000`)
- **Backend API:** `http://localhost:5000/api/health`

### Run Automated API Integration Tests

```bash
npm test
```

Tests run against an isolated in-memory MongoDB instance via `mongodb-memory-server` and `supertest`, validating health checks, Zod validation errors, safe regex search, sequential `INC-XXX` generation, status resolution timestamps, timeline logging, referential delete protection, and 400/404 error responses.

### Production Frontend Build

```bash
npm run build
```

---

## Known Limitations

- **Authentication & Multi-Tenancy:** No user login/RBAC is implemented yet; the `actor` / `author` field is entered manually for audit-trail attribution.
- **Runbook UI Editing:** Updating existing runbooks is supported on the API (`PUT /api/runbooks/:id`), while the React UI currently exposes Create and Delete workflows.
- **Real-Time Updates:** Timeline updates and dashboard metrics refresh on user actions or manual refresh rather than WebSocket/SSE push.
- **Runbook Deletion Policy:** Deleting a runbook linked to an incident is intentionally blocked (`409 Conflict`) until unlinked from those incidents.

---

## Screenshots / Demonstration

### Incident Command Dashboard
![OpsPulse Incident Command Dashboard](docs/screenshots/incidents-dashboard.png)

### Incident Detail, Timeline & Linked Runbook Steps
![OpsPulse Incident Detail and Timeline](docs/screenshots/incident-detail.png)

### Operational Runbook Library
![OpsPulse Operational Runbook Library](docs/screenshots/runbooks-library.png)

---

## AI Development Experience (Code0 / CodeZero)

> _Complete these 4 quick tasks inside VS Code using CodeZero (`frigga.code0`) and replace the placeholder bullets below with what CodeZero produced, what you independently verified, and your commit hashes._

### Task 1 — Application Understanding (`CodeZero Graph` + `Functions` Trace)
- **How Code0 helped:** _[Document how CodeZero Graph & Functions mapped the end-to-end flow across React, Express routes, services, and Mongoose models.]_
- **Independently verified:** _[Document the routes, validation rules, and DB queries you verified against the actual source files.]_
- **Outcome:** _[Summary of architectural findings.]_

### Task 2 — Frontend Component Enhancement (`RunbookEditModal` wired to `PUT /api/runbooks/:id`)
- **How Code0 helped:** _[Document how CodeZero helped build/wire an Edit Runbook flow in `RunbooksPage.jsx`.]_
- **Independently verified:** _[Document manual browser verification, form validation checks, and step ordering verification.]_
- **Outcome:** _[Final result & commit reference.]_

### Task 3 — Debugging & Edge-Case Audit (`Bug Hunter` Specialist)
- **How Code0 helped:** _[Document any edge cases or refactoring suggestions identified by CodeZero's Bug Hunter.]_
- **Independently verified:** _[Document the reproduction steps, fix applied, and manual/test verification.]_
- **Outcome:** _[Final result & commit reference.]_

### Task 4 — Testing & Review (`Test Writer` + `Security Reviewer` + `PR Reviewer`)
- **How Code0 helped:** _[Document the tests added and security/PR review checks performed by CodeZero specialists.]_
- **Independently verified:** _[Document `npm test` and `npm run build` outputs after your changes.]_
- **Outcome:** _[Final result & commit reference.]_
