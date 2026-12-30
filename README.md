# QR Attend

A production-oriented, multi-tenant **QR Attendance Management SaaS** platform (Web-only).

> **Stage 1: Project Foundation**  
> This repository currently contains the foundational architecture, design system, routing placeholders, API structure, PostgreSQL/Prisma setup, and documentation. Domain-specific attendance, QR token generation, and reporting features will be built in subsequent stages.

---

## Repository Structure

```text
qr-attend/
├── frontend/          # React + Vite + TypeScript + Tailwind CSS web application
├── backend/           # Node.js + Express + TypeScript + Prisma + PostgreSQL API
├── docs/              # Architecture and development setup documentation
├── .env.example       # Sample environment variables for frontend and backend
└── README.md          # Project overview
```

---

## Technology Stack

### Frontend (Web-Only)
- **React 18** with **TypeScript** (strict mode)
- **Vite** for fast bundling and HMR
- **Tailwind CSS** with custom SaaS design tokens
- **React Router** for client-side routing
- **Lucide React** for iconography
- **Recharts** for analytics visualization (prepared for upcoming stages)

### Backend
- **Node.js** & **Express.js** with **TypeScript** (strict mode)
- **Prisma ORM** with **PostgreSQL**
- **Zod** for environment and request schema validation
- **Swagger / OpenAPI 3.0** (`swagger-jsdoc` + `swagger-ui-express`) under `/api/v1/docs`
- Modular domain-ready architecture with centralized error handling and request logging

---

## Design System

| Token | Hex | Usage |
| :--- | :--- | :--- |
| **Navy** | `#14213D` | Primary brand, sidebar, headings |
| **White** | `#FFFFFF` | Surface backgrounds, cards |
| **Blue** | `#2878D0` | Primary interactive actions, links |
| **Teal** | `#14B8A6` | Success states, positive indicators |
| **Amber** | `#F59E0B` | Warnings, pending states |

---

## Documentation

- [Architecture Overview](./docs/architecture.md)
- [Development Setup Guide](./docs/development-setup.md)
