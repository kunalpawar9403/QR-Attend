# QR Attend — Production Deployment, Migration & Testing Guide

## 1. Environment Configuration

Separate development and production `.env` files strictly. Never expose backend secrets (`JWT_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL`, `SMTP_*`, `FCM_SERVER_KEY`) in `frontend/.env` (`VITE_*` variables are embedded in client bundles).

### Backend (`backend/.env`)
- `NODE_ENV=production`
- `PORT=4000`
- `DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/qr_attend?schema=public&connection_limit=20`
- `CORS_ORIGIN=https://app.yourdomain.com` (comma-separated for multiple allowed origins)
- `JWT_SECRET` (minimum 32 random bytes in production)
- `JWT_REFRESH_SECRET` (distinct minimum 32 random bytes in production)
- `COOKIE_SECURE=true` (required over HTTPS)
- `BCRYPT_ROUNDS=12`

### Frontend (`frontend/.env`)
- `VITE_API_BASE_URL=https://api.yourdomain.com/api/v1`

---

## 2. Database Migration & Rollback Strategy

1. **Take a pre-migration backup**:
   ```bash
   pg_dump "$DATABASE_URL" --format=custom --file="backup_$(date +%Y%m%d_%H%M%S).dump"
   ```
2. **Apply pending migrations safely (never use `migrate reset` in production)**:
   ```bash
   cd backend
   npx prisma generate
   npx prisma migrate deploy
   ```
3. **Rollback**: Restore the pre-migration `.dump` with `pg_restore --clean --if-exists -d "$DATABASE_URL" backup_file.dump` if a migration causes an issue, and redeploy the previous application image.

---

## 3. Manual Verification & Build Commands

### Backend
```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run typecheck
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run typecheck
npm run build
```

### QA Suites (Manual Execution)
- **Playwright**:
  ```bash
  cd qa/playwright
  npx playwright test
  ```
- **Newman**:
  ```bash
  newman run qa/postman/qr-attend.postman_collection.json -e qa/postman/qr-attend.postman_environment.json
  ```
- **JMeter** (100 / 500 / 1,000 concurrent users):
  ```bash
  jmeter -n -t qa/jmeter/qr-attend-100-users.jmx -l results-100.jtl
  jmeter -n -t qa/jmeter/qr-attend-500-users.jmx -l results-500.jtl
  jmeter -n -t qa/jmeter/qr-attend-1000-users.jmx -l results-1000.jtl
  ```

---

## 4. Production Deployment Checklist
- [ ] HTTPS/TLS enabled at reverse proxy / load balancer (`COOKIE_SECURE=true`).
- [ ] `NODE_ENV=production`, distinct strong `JWT_SECRET` and `JWT_REFRESH_SECRET` configured.
- [ ] PostgreSQL automated daily backups (`pg_dump`) and point-in-time recovery enabled.
- [ ] `/api/v1/health?deep=true` wired to load balancer health checks.
- [ ] `CORS_ORIGIN` restricted to exact production frontend origin(s).
- [ ] SMTP provider configured if email password reset / notifications are enabled.
- [ ] Rate limiters verified behind reverse proxy (`app.set('trust proxy', 1)` if behind Nginx/ALB).
