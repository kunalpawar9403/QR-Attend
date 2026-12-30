# QR Attend — Stage 8 Security & Architecture Review

This document summarizes a complete source-code security review of the **QR Attend** repository (`frontend/` and `backend/`) across Stages 1–7.

---

## 1. Security Controls Matrix

| Domain | Implementation Reviewed | Status |
| :--- | :--- | :--- |
| **SQL Injection** | Prisma ORM parameterized queries (`prisma.*`) across all 14+ modules; `withTenantRls()` uses tagged template `tx.$executeRaw\`SELECT set_config(...)\`` (parameterized by Prisma). | **Protected** |
| **XSS** | React JSX auto-escaping on all rendered data; no `dangerouslySetInnerHTML` used; `helmet()` security headers enabled in `backend/src/app.ts`; `sanitizeInput` strips control characters and blocks `__proto__`/`constructor`/`prototype` keys. | **Protected** |
| **CSRF** | Double-submit cookie pattern in `backend/src/middleware/csrfMiddleware.ts`: `XSRF-TOKEN` cookie echoed in `X-CSRF-Token` header on cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`), combined with `SameSite` cookie attributes. | **Protected** |
| **Broken Access Control** | `authenticate`, `requireOrganization`, and `requirePermissions(...)` in `backend/src/middleware/authMiddleware.ts` validate JWT, active/non-suspended user, active `Membership`, and `RolePermission` codes. `Organizations` platform endpoint verifies `isSuperAdmin`. | **Protected (with 1 note below)** |
| **JWT Security** | Short-lived access tokens (`JWT_EXPIRES_IN=15m`) stored in React memory (`inMemoryAccessToken` in `frontend/src/services/apiClient.ts`)—never in `localStorage`. Refresh tokens are stored SHA-256 hashed in `refresh_tokens` with rotation, `familyId` reuse detection, and revocation on logout/password reset/suspension. | **Protected** |
| **Password Security** | `bcryptjs` hashing (`BCRYPT_ROUNDS` configurable via env, default `10`). Password reset tokens are cryptographically random (`generateSecureToken(32)`), stored SHA-256 hashed in `password_reset_tokens`, single-use (`usedAt`), and time-limited (`PASSWORD_RESET_EXPIRES_MINUTES`). | **Protected** |
| **Rate Limiting** | `express-rate-limit` in `backend/src/middleware/rateLimit.ts`: `loginRateLimiter` (10 req / 15 min), `passwordResetRateLimiter` (5 req / 15 min), `qrVerifyRateLimiter` (20 req / 5 min). | **Protected** |
| **Data Leakage** | `User.passwordHash` is excluded from `select` projections in `auth`, `users`, `employees`, `students`, `parents`, and `attendance` queries. `forgotPassword` returns generic responses in production. Error handler hides stack traces when `NODE_ENV !== 'development'`. | **Protected** |
| **Tenant Isolation** | Every tenant table carries `organizationId`. `authenticate` validates `x-organization-id` against active `Membership`. PostgreSQL Row-Level Security (`tenant_isolation_policy`) is enabled on 19 tenant tables via `20261228120000_stage3_auth_rls/migration.sql` and enforced in `withTenantRls()`. | **Protected** |

---

## 2. QR Attendance Engine Security Review (`backend/src/modules/qr/qr.service.ts`)

- **Replay Attack Prevention**: Dynamic challenges are consumed atomically inside `withTenantRls` using `tx.qrChallenge.updateMany({ where: { id, organizationId, status: 'PENDING', expiresAt: { gt: now } }, data: { status: 'VERIFIED', verifiedAt: now } })` and asserting `consumed.count === 1`.
- **Duplicate Attendance Prevention**: Enforced both by `tx.attendanceRecord.findUnique` and by PostgreSQL unique index `@@unique([organizationId, userId, attendanceDate, sessionKey])`.
- **Server-Side Authority**: `userId` is taken strictly from `req.auth.userId` and timestamps from server-side `new Date()`. Browser timestamps or user IDs are ignored.
- **Revocation & Regeneration**: `revokeQrCode` sets `isActive: false` and marks pending challenges `REVOKED`. `regenerateQrCode` rotates the static `token` and revokes old challenges.

---

## 3. Audit Findings & Hardening Recommendations

1. **Parent Scope Enforcement on Student Read APIs**:
   - *Observation*: `requirePermissions('reports:read')` allows `PARENT` role access to `/reports/*`, and `GET /students` does not yet filter by `studentParents` when `req.auth.roleName === 'PARENT'`.
   - *Recommendation*: In Stage 9 / pre-production hardening, add a role-aware filter in `students.service.ts` (`listStudents`, `getStudentById`) and `attendance.service.ts` (`listAttendanceRecords`) so `PARENT` users can only query records for their linked `StudentParent` children, and `STUDENT` / `EMPLOYEE` users can only query their own `userId` unless granted `attendance:review`.
2. **Global API Rate Limiting & Proxy Trust**:
   - *Recommendation*: Configure `app.set('trust proxy', 1)` in `backend/src/app.ts` when deploying behind a reverse proxy (Nginx/Cloudflare/ALB) so `req.ip` rate limiting and audit logs record the client IP accurately.
3. **Production HTTPS & Secure Cookies**:
   - *Recommendation*: Ensure `COOKIE_SECURE=true` and `NODE_ENV=production` are set in production so `qr_attend_refresh` (`HttpOnly`) and `XSRF-TOKEN` cookies are transmitted strictly over HTTPS.
