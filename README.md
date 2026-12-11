# DocTrack — Clinical Doctor & Patient Management Portal

## Description

**DocTrack** is a secure, performance-engineered clinical administration platform that enables authenticated healthcare administrators to orchestrate physician directories, manage patient caseloads, and uncover real-time operational insights from a unified workspace. Built with a decoupled Next.js client and a standalone Node.js/Express REST API backed by MongoDB, DocTrack pairs sub-second indexed search, multi-faceted filtering, and flicker-free pagination with interactive data visualizations—delivering clean clinical UX without sacrificing database efficiency or route-level security.

---

## Setup Guide

### Prerequisites
- **Node.js** `>= 20.x` (tested on `v24.20.0`)
- **npm** `>= 10.x`
- **MongoDB** `>= 6.x` (local instance, MongoDB Atlas URI, or the built-in `dev:embedded` mode using `mongodb-memory-server`)

### 1. Environment Configuration
Reference templates are provided at the root ([`.env.example`](./.env.example)), [`backend/.env.example`](./backend/.env.example), and [`frontend/.env.example`](./frontend/.env.example).

Create the local environment files:

```bash
# Backend environment
cp backend/.env.example backend/.env

# Frontend environment
cp frontend/.env.example frontend/.env.local
```

Key environment variables:
- `backend/.env`: `PORT`, `MONGODB_URI`, `USE_EMBEDDED_MONGO`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
- `frontend/.env.local`: `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:5000/api/v1`)

### 2. Install Dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 3. Seed & Run Backend (Port `5000`)

**Option A — Standard MongoDB / MongoDB Atlas:**
```bash
npm --prefix backend run seed
npm --prefix backend run dev
```

**Option B — Zero-Install Embedded MongoDB (for local evaluation without `mongod`):**
```bash
npm --prefix backend run dev:embedded
```
*(Automatically starts an isolated MongoDB 7.x engine and seeds 1 Admin user, 12 Doctors, and 36 Patients.)*

### 4. Run Frontend (Port `3000`)

```bash
npm --prefix frontend run dev
```

Open **[http://localhost:3000](http://localhost:3000)** and sign in with the seeded administrator account:
- **Email:** `admin@doctrack.io`
- **Password:** `Admin@123456`

### 5. Run Verification & Production Builds

```bash
# Backend typecheck, build, and 10 Vitest + Supertest API integration tests
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix backend test

# Frontend lint, typecheck, and Next.js production build
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

---

## System Architecture

DocTrack enforces a strict separation of concerns between the **Next.js Client Application** and the **Standalone Express REST Server**:

```text
┌──────────────────────────────┐        REST / JSON + HttpOnly JWT Cookie        ┌───────────────────────────────────┐
│   Next.js 15 App Router      │  ────────────────────────────────────────────▶  │   Standalone Express REST API     │
│   (frontend/ :3000)          │  ◀────────────────────────────────────────────  │   (backend/ :5000)                │
│                              │                                                 │                                   │
│ • Edge middleware.ts guard   │                                                 │ • Helmet + CORS + Rate Limiter    │
│ • TanStack Query v5 cache    │                                                 │ • Input Sanitizer + Zod Schemas   │
│ • URL-synced filter state    │                                                 │ • JWT Cookie Auth (requireAuth)   │
│ • Dynamic Recharts bundles   │                                                 │ • Thin Controllers -> Services    │
└──────────────────────────────┘                                                 └─────────────────┬─────────────────┘
                                                                                                   │ Mongoose ODM
                                                                                                   │ (.lean() + Pipelines)
                                                                                                   ▼
                                                                                 ┌───────────────────────────────────┐
                                                                                 │            MongoDB                │
                                                                                 │                                   │
                                                                                 │ • users (unique email index)      │
                                                                                 │ • doctors (compound + text index) │
                                                                                 │ • patients (doctorId + condition  │
                                                                                 │   + visitDate compound indexes)   │
                                                                                 └───────────────────────────────────┘
```

### Data & Security Flow
1. **Route Protection**: Next.js `middleware.ts` inspects the `doctrack_token` cookie at the edge to redirect unauthenticated requests away from `/dashboard`, `/doctors`, and `/patients`. On initial mount, `AppShell` hydrates `/api/v1/auth/me` so expired or tampered tokens are immediately rejected.
2. **Backend Defense-in-Depth**: Every request passes through `helmet`, strict origin `cors` (`credentials: true`), `express-rate-limit` (with stricter limits on `/auth/login`), recursive `$`-operator sanitization (`sanitizeInput`), `Zod` schema validation (`validateRequest`), and cryptographic JWT verification (`requireAuth`).
3. **RESTful Resource Hierarchy**:
   - `POST /api/v1/auth/login` | `POST /api/v1/auth/logout` | `GET /api/v1/auth/me`
   - `GET/POST /api/v1/doctors` | `GET/PATCH/DELETE /api/v1/doctors/:id`
   - `GET/POST /api/v1/doctors/:id/patients`
   - `GET/POST /api/v1/patients` | `PATCH/DELETE /api/v1/patients/:id`
   - `GET /api/v1/analytics/dashboard` | `GET /api/v1/filters/options`

---

## Technical Decisions

### 1. TanStack Query v5 + URL Search Params instead of Redux / Context API
- **Why**: In an administrative portal dominated by paginated tables, multi-criteria filtering, and cross-entity mutations (adding or deleting a patient affects the patient table, the doctor's `patientCount`, and dashboard charts simultaneously), storing server data in Redux or React Context forces manual loading flags, stale-cache boilerplate, and prop-drilling/context-cascade re-renders.
- **How we implemented it**:
  - **TanStack Query v5** manages all server state with structured query keys (`['doctors', 'list', params]`, `['patients', 'list', params]`, `['analytics', 'dashboard', params]`), `placeholderData: keepPreviousData` for seamless pagination without UI flashing, and targeted mutation invalidations.
  - **URL Search Params + Local Input Debouncing**: Filter/page state lives in the URL (making views shareable and back-button friendly), while `SearchInput` isolates controlled typing state locally with a cancellable `300ms` timer so keystrokes never trigger full-page or chart re-renders.

### 2. Paginate-Before-Lookup Aggregation & Compound Indexing in MongoDB
- **Why**: Computing `patientCount` for each doctor using separate queries per row creates an **N+1 query bottleneck**, while running `$lookup` across the entire `doctors` collection before `$skip`/`$limit` degrades linearly as the registry grows.
- **How we implemented it**:
  - For chronological and alphabetical doctor listings, `doctor.service.ts` applies `$match` (backed by compound indexes `{ specialization: 1, createdAt: -1 }` and `{ hospital: 1, createdAt: -1 }`) and `$sort` **first**, then enters a `$facet` pipeline where `$skip` and `$limit` slice the result set to 10 records **before** running `$lookup` against `patients` (using the `{ doctorId: 1, createdAt: -1 }` index). This bounds join work to at most `limit` documents per request.
  - Similarly, `analytics.service.ts` computes dashboard KPIs, condition breakdowns, patients-per-doctor caseloads, and daily trends via parallel `$facet` aggregation pipelines rather than pulling documents into Node.js memory.

---

## Visual Evidence

### Desktop Views (`1440×900`)

| Login Portal | Admin Dashboard & Visualizations |
| :---: | :---: |
| ![Login Desktop](./docs/screenshots/login-desktop.png) | ![Dashboard Desktop](./docs/screenshots/dashboard-desktop.png) |

| Doctor Directory (Search, Filter & Pagination) | Doctor Detail & Corresponding Patients |
| :---: | :---: |
| ![Doctors Desktop](./docs/screenshots/doctors-desktop.png) | ![Doctor Detail Desktop](./docs/screenshots/doctor-detail-desktop.png) |

| Dedicated Patient Registry |
| :---: |
| ![Patients Desktop](./docs/screenshots/patients-desktop.png) |

### Mobile Views (`390×844`)

| Mobile Dashboard | Mobile Doctor Cards |
| :---: | :---: |
| ![Dashboard Mobile](./docs/screenshots/dashboard-mobile.png) | ![Doctors Mobile](./docs/screenshots/doctors-mobile.png) |
