# Architecture Overview

## 1. System Architecture

**QR Attend** is designed as a **web-only, multi-tenant SaaS platform** with strict separation between the frontend SPA and backend REST API.

```text
┌──────────────────────────────┐        HTTPS / JSON        ┌──────────────────────────────┐
│      Frontend (Web SPA)      │ ─────────────────────────▶ │      Backend (REST API)      │
│  React + Vite + TypeScript   │                            │  Node.js + Express + TS      │
│  Tailwind CSS + Router       │ ◀───────────────────────── │  Zod + Swagger + Logger      │
└──────────────────────────────┘                            └──────────────┬───────────────┘
                                                                           │ Prisma ORM
                                                                           ▼
                                                            ┌──────────────────────────────┐
                                                            │     PostgreSQL Database      │
                                                            │  (Multi-tenant Schema)       │
                                                            └──────────────────────────────┘
```

---

## 2. Multi-Tenancy & Security Strategy (Stage 3)

- **Registration & Admin Approval Workflow**:
  - **Organization Owner Registration** (`POST /api/v1/auth/register`): Provisions the organization (with unique `joinCode`), all 8 system roles, subscription, and owner `ACTIVE` membership.
  - **Employee / Student Join Request** (`POST /api/v1/auth/join`): Accepts a valid `joinCode` or `slug`, creates a `PENDING` `Membership` and `RegistrationRequest` without granting workspace access.
  - **Admin Approval** (`GET /api/v1/users/registrations`, `POST /api/v1/users/registrations/:id/approve`, `POST /api/v1/users/registrations/:id/reject`): Approving atomically activates the `Membership`, links an `Employee` or `Student` record (preventing duplicates), and logs an `AuditLog`.
- **QR Attendance Security**:
  - Requires active `Membership` and active `Employee` or `Student` profile (`PROFILE_REQUIRED` if absent; no automatic fallback).
  - Uses organization `timezone` for `attendanceDate`, atomic `QrChallenge` consumption, `CHECK_IN_OUT` state machine support, and `GET /api/v1/attendance/today-status`.
- **Membership & RBAC Validation**: The backend never trusts an `x-organization-id` header without validating an active `Membership`, active `Organization`, non-suspended `User`, and role permissions (`SUPER_ADMIN`, `ORGANIZATION_OWNER`, `ORGANIZATION_ADMIN`, `HR_MANAGER`, `TEACHER`, `EMPLOYEE`, `STUDENT`, `PARENT`).
- **Authentication & Cookie Security**:
  - Short-lived JWT access tokens held in React memory only (never `localStorage`).
  - Long-lived refresh tokens stored hashed in PostgreSQL (`refresh_tokens`) with rotation and reuse detection, delivered via `HttpOnly` cookies.
  - Double-submit CSRF protection (`XSRF-TOKEN` cookie + `X-CSRF-Token` header) on cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`).
  - **Rate limiting** on `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, and `/qr/verify`.
- **QR Attendance Engine (Stage 5)**:
  - **Static QR**: Location-bound cryptographic credential (`STATIC_LOCATION` / `CHECK_IN_OUT`) with revocation (`POST /qr/:id/revoke`), regeneration (`POST /qr/:id/regenerate`), SVG download, and printable sheets.
  - **Dynamic QR**: Auto-rotating 30–60s one-time cryptographic challenges (`QrChallenge`) consumed atomically (`updateMany` with `status = 'PENDING'` and `expiresAt > now` inside a PostgreSQL RLS transaction) to prevent replay attacks.
  - **Server-Side Authority**: User identity (`req.auth.userId`), UTC timestamp, duplicate attendance prevention, optional geofencing check, and `AuditLog` recording are enforced strictly on the backend.

---

## 3. Backend Modular Architecture

The backend (`backend/src/`) follows a layered, feature-modular structure:

- `config/` — Validated environment variables (`env.ts`), Prisma client singleton (`prisma.ts`), and OpenAPI/Swagger configuration (`swagger.ts`).
- `modules/` — Feature modules mounted under `/api/v1`:
  - `health`: Service & PostgreSQL connectivity checks.
  - `auth`: Registration, login, JWT refresh, and current profile.
  - `organizations`: Multi-tenant organization lifecycle.
  - `users`: Organization member directory & role assignment.
  - `employees`, `students`, `parents`: Tenant-scoped subject profiles and parent-student links.
  - `departments`, `classes`, `batches`: Organizational hierarchy.
  - `attendance`: Attendance recording (with DB-level duplicate prevention via `sessionKey`) and correction workflows.
  - `qr`: QR code generation, short-lived cryptographic challenge nonces, and scan verification.
  - `reports`: Aggregated attendance summaries.
  - `leave`: Leave request submission, approval/rejection, and cancellation.
  - `settings`: Organization settings, locations, shifts, holidays, and audit logs.
- `middleware/` — Cross-cutting concerns:
  - `authMiddleware.ts`: JWT verification (`authenticate`), tenant scoping (`requireOrganization`), and RBAC (`requirePermissions`).
  - `sanitizeInput.ts`: Recursive input trimming, control-character stripping, and prototype-pollution protection.
  - `requestLogger.ts`: Structured HTTP request/response logging with request duration.
  - `validateRequest.ts`: Generic Zod validation middleware for `body`, `query`, and `params`.
  - `errorHandler.ts`: Centralized error handler mapping `AppError`, `ZodError`, and Prisma errors into consistent JSON responses.
  - `notFoundHandler.ts`: 404 handler for unmatched routes.
- `routes/v1/` — Versioned API router mounted at `/api/v1`.
- `utils/` — Shared utilities (`AppError.ts`, `logger.ts`, `asyncHandler.ts`).

---

## 4. Frontend Architecture

The frontend (`frontend/src/`) is organized for scalability and maintainability:

- `styles/` & `index.css` — Responsive design tokens (CSS custom properties + Tailwind CSS theme extensions).
- `components/ui/` — Reusable, accessible UI primitives (`Button`, `Card`, `Input`, `Badge`, `Spinner`, `PageHeader`, `EmptyState`).
- `layouts/` — Shell layouts:
  - `AuthLayout.tsx`: Split/centered layout for authentication routes.
  - `DashboardLayout.tsx`: Responsive sidebar + topbar shell for authenticated workspace routes.
- `pages/` — Route-level views:
  - `auth/`: `LoginPage`, `RegisterPage`, `ForgotPasswordPage` (Stage 1 placeholders).
  - `dashboard/`: `OverviewPage`, `SessionsPage`, `OrganizationsPage`, `UsersPage`, `AnalyticsPage`, `SettingsPage` (Stage 1 placeholders with zero fake operational data).
- `services/` — Typed HTTP client (`apiClient.ts`) and domain service modules (`healthService.ts`).
- `routes/` — Centralized `react-router-dom` configuration (`AppRouter.tsx`).
