# Development Setup Guide

## Prerequisites

- **Node.js** `>= 20.x` (LTS recommended)
- **npm** `>= 10.x`
- **PostgreSQL** `>= 15.x` (running locally or via Docker)

---

## 1. Environment Configuration

1. Review `.env.example` at the repository root.
2. Create `backend/.env` based on `backend/.env.example`:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Create `frontend/.env` based on `frontend/.env.example`:
   ```bash
   cp frontend/.env.example frontend/.env
   ```
4. Update `DATABASE_URL` in `backend/.env` with your PostgreSQL credentials and database name.

---

## 2. Backend Setup

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init_stage2
npm run prisma:seed
npm run dev
```

Once running:
- API Base URL: `http://localhost:4000/api/v1`
- Health Check: `http://localhost:4000/api/v1/health`
- Swagger UI: `http://localhost:4000/api/v1/docs`

---

## 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Once running:
- Web App URL: `http://localhost:5173`

---

## 4. Verification & Type Checking

### Backend
```bash
cd backend
npm run typecheck
npm run build
```

### Frontend
```bash
cd frontend
npm run typecheck
npm run build
```
