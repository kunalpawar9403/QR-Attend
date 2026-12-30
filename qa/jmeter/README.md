# JMeter Performance & Concurrency Evaluation Guide

## Test Plans
- `qr-attend-100-users.jmx` — 100 concurrent users (10s ramp-up, 120s duration)
- `qr-attend-500-users.jmx` — 500 concurrent users (30s ramp-up, 180s duration)
- `qr-attend-1000-users.jmx` — 1,000 concurrent users (60s ramp-up, 300s duration)

## Key Architectural Considerations

1. **API Latency**:
   - `GET /api/v1/health` executes a single `SELECT 1` probe and should stay under 20ms p95 at 100–500 users.
   - `POST /api/v1/qr/verify` runs inside `withTenantRls()` (`$transaction`) with `set_config`, challenge/QR lookup, duplicate check, `AttendanceRecord` insert, and `AuditLog` insert.
2. **Database Connections (Prisma + PostgreSQL)**:
   - By default, Prisma's connection pool size is `num_physical_cpus * 2 + 1`. At **500–1,000 concurrent users**, configure `?connection_limit=50&pool_timeout=20` in `DATABASE_URL` or deploy **PgBouncer** in transaction-pooling mode.
   - Note: `withTenantRls` uses `set_config(..., true)` (transaction-local), which is safe with PgBouncer transaction pooling.
3. **Concurrent Attendance Transactions**:
   - `AttendanceRecord` enforces `@@unique([organizationId, userId, attendanceDate, sessionKey])`.
   - `QrChallenge` uses atomic `updateMany({ where: { id, status: 'PENDING', expiresAt: { gt: now } } })` so concurrent scans of the same challenge result in exactly 1 `201 Created` and `400`/`409` for all competing requests without race conditions.

## Manual Execution Example (Non-GUI)
```bash
jmeter -n -t qr-attend-100-users.jmx -JqrToken=<VALID_STATIC_TOKEN>
```
