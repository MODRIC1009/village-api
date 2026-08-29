# 🏘️ Village API

<div align="center">

**A B2B SaaS API platform providing structured access to a large village-level geographical dataset for India**

[![Status](https://img.shields.io/badge/status-live-brightgreen?style=for-the-badge)](https://village-api-six.vercel.app)
[![Villages](https://img.shields.io/badge/villages-473%2C349-blue?style=for-the-badge)](https://village-api-six.vercel.app)
[![States](https://img.shields.io/badge/states-29-orange?style=for-the-badge)](https://village-api-six.vercel.app)
[![License](https://img.shields.io/badge/license-MIT-purple?style=for-the-badge)](LICENSE)

[🔧 Live API](https://village-api-six.vercel.app) • [📊 Admin Dashboard](https://village-api-6eck.vercel.app) • [🏢 B2B Portal](https://village-api-6eck.vercel.app/portal) • [🎯 Live Demo](https://village-api-m4kl.vercel.app)

</div>

---

## 📌 What is This?

This is my capstone project built during my internship program. The goal was to design and build a production-ready B2B SaaS API platform that gives businesses structured access to India's complete village-level geographical data — all **473,349 villages** across **29 states**, **474 districts**, and **5,070 sub-districts**.

Businesses building Indian e-commerce platforms, logistics apps, KYC systems, or address forms always struggle to find reliable, standardized village data. This project solves that by providing a clean REST API they can plug directly into their applications — similar to how companies use Google Maps API or Twilio.

---

## 🔗 Live Deployments

| Application | URL | Description |
|-------------|-----|-------------|
| 🔧 **Backend API** | [village-api-six.vercel.app](https://village-api-six.vercel.app) | REST API — all endpoints live |
| 📊 **Admin Dashboard** | [village-api-6eck.vercel.app](https://village-api-6eck.vercel.app) | React dashboard for platform admins |
| 🏢 **B2B Registration Portal** | [village-api-6eck.vercel.app/portal](https://village-api-6eck.vercel.app/portal) | Self-service portal for B2B clients |
| 🎯 **Demo Contact Form** | [village-api-m4kl.vercel.app](https://village-api-m4kl.vercel.app) | Live autocomplete demo for B2B clients |

### 🔑 Test Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@villageapi.com | Admin@123 |
| B2B User | test@testcompany.com | Test@1234 |

> **Tip:** Visit the demo app first — type any village name and watch 473,000+ villages get searched in real-time. That's the most visual proof of what this API does.

---

## ⚙️ Tech Stack

| Layer | Technology | Why I chose it |
|-------|-----------|----------------|
| Backend Runtime | Node.js + Express.js | Fast, non-blocking — perfect for API servers |
| Database | NeonDB (PostgreSQL) | Free serverless Postgres, auto-scales |
| ORM | Prisma v5 | Type-safe queries, easy migrations, single shared client instance across serverless invocations |
| Frontend | React 18 + Vite | Fast builds, great ecosystem |
| Styling | Tailwind CSS | Utility-first, rapid development |
| Charts | Recharts | React-native charting library |
| Authentication | JWT + bcryptjs | Stateless, secure, industry standard |
| Hosting | Vercel | Auto-deploy from GitHub, edge network |
| Data Import | Python + pandas | Best for processing Excel files at scale |

---

## 📊 Data Statistics

| Metric | Value | Notes |
|--------|-------|-------|
| Total Villages | **473,349** | From 29 states/UTs |
| Total Districts | **474** | All major districts |
| Total Sub-Districts | **5,070** | Block/Taluka level |
| States/UTs Covered | **29 of 36** | Coverage is not yet complete; one source file was corrupted |
| Data Source | **MDDS Dataset** | Ministry of Drinking Water & Sanitation |
| Import Method | Python → SQL → psql | Batch inserts with ON CONFLICT DO NOTHING |

---

## 🗄️ Database Design

Designed following **Third Normal Form (3NF)** with proper foreign key relationships and indexing for fast hierarchical queries.

Country → State → District → SubDistrict → Village


| Table | Purpose | Records |
|-------|---------|---------|
| Country | Root of hierarchy | 1 (India) |
| State | State/UT level | 29 |
| District | District level | 474 |
| SubDistrict | Block/Taluka level | 5,070 |
| Village | Village/Area level | 473,349 |
| User | B2B client accounts | — |
| ApiKey | API credentials | — |
| ApiLog | Usage tracking | — |

---

## 🔌 API Endpoints

All public endpoints require an `X-API-Key` header. Auth/admin routes use JWT Bearer tokens.

### Public Endpoints (API Key Required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/v1/states` | List all 29 states |
| `GET` | `/v1/states/:id/districts` | Get districts for a state |
| `GET` | `/v1/districts/:id/subdistricts` | Get sub-districts |
| `GET` | `/v1/subdistricts/:id/villages` | Get villages (paginated) |
| `GET` | `/v1/search?q=...` | Search villages by name |
| `GET` | `/v1/autocomplete?q=...` | Typeahead suggestions |

### Auth Endpoints (No Auth Required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | B2B user registration |
| `POST` | `/api/auth/login` | B2B user login → JWT |
| `POST` | `/api/auth/admin/login` | Admin login → JWT |

### User Endpoints (JWT Required)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/auth/apikeys` | List my API keys |
| `POST` | `/api/auth/apikeys` | Generate new API key |
| `DELETE` | `/api/auth/apikeys/:id` | Revoke an API key |

### Admin Endpoints (JWT + Admin Role)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/admin/stats` | Platform analytics |
| `GET` | `/api/admin/users` | List all B2B users |
| `PATCH` | `/api/admin/users/:id/approve` | Approve a user |
| `PATCH` | `/api/admin/users/:id/suspend` | Suspend a user |
| `PATCH` | `/api/admin/users/:id/plan` | Update subscription plan |
| `GET` | `/api/admin/villages` | Browse village data with state/district/name filters and pagination |
| `GET` | `/api/admin/states` | List states for admin |
| `GET` | `/api/admin/states/:id/districts` | Get districts by state for admin |

### Standard Response Format

```json
{
  "success": true,
  "count": 25,
  "data": [...],
  "meta": {
    "query": "Mumbai",
    "limit": 20
  }
}
```

### Standard Error Format

Every error response includes a machine-readable code and a request ID for tracing:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_API_KEY",
    "message": "Invalid or revoked API key"
  },
  "requestId": "7588c3a7-f64f-4d7a-9ecf-8c806061c0d8"
}
```

### Sample Autocomplete Response

```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "value": 123456,
      "label": "Manibeli",
      "fullAddress": "Manibeli, Akkalkuwa, Nandurbar, MAHARASHTRA, India"
    }
  ]
}
```

---

## 💳 Subscription Plans

| Plan | Daily Limit | Burst Limit | Price |
|------|-------------|-------------|-------|
| Free | 5,000 requests | 100/min | $0/month |
| Premium | 50,000 requests | 500/min | $49/month |
| Pro | 300,000 requests | 2,000/min | $199/month |
| Unlimited | 1,000,000 requests | 5,000/min | $499/month |

---

## ✨ Key Features

- **🗄️ Normalized Database** — 3NF schema with proper foreign keys and indexing for fast hierarchical queries across 473K records
- **📥 Bulk Data Pipeline** — Python script using pandas that reads 30 Excel files and imports 473,349 village records via SQL batch inserts
- **🔐 Dual Auth System** — JWT tokens for dashboard sessions + API Key/Secret pairs for programmatic B2B access (same pattern as Stripe/Twilio)
- **📊 Admin Dashboard** — Real-time analytics, user management with approve/suspend, and village data browser with state/district/name filters and pagination
- **📈 Request Tracing & Usage Logging** — Every request gets a unique request ID for debugging, and API calls are logged to the `ApiLog` table for usage analytics
- **🏢 B2B Self-Service Portal** — Clients register, get approved, generate up to 5 API keys, and manage their own keys independently
- **⚡ Rate Limiting** — Plan-based limits enforced per API key with proper 429 responses and `X-RateLimit-*` headers
- **🛡️ Hardened Error Handling** — Centralized validation, standardized error codes, and security headers (CORS allowlist, `X-Content-Type-Options`, etc.) on every response
- **🎯 Live Demo App** — Standalone contact form showing real-time village autocomplete with auto-fill of full address hierarchy
- **🚀 Production Deployment** — Three separate Vercel deployments with GitHub CI/CD and environment-based configuration

---

## 📁 Project Structure

village-api/
├── api/
│ ├── index.js # Express server + public API routes
│ ├── routes/
│ │ ├── auth.js # Login, register, API key management
│ │ └── admin.js # Admin-only routes (stats, user mgmt)
│ ├── middleware/
│ │ ├── auth.js # JWT + API key verification
│ │ ├── rateLimit.js # Plan-based rate limiting
│ │ ├── requestContext.js # Request IDs + security headers
│ │ └── apiUsage.js # Logs each request to ApiLog
│ └── lib/
│ ├── prisma.js # Shared Prisma client instance
│ ├── errors.js # Standardized error responses
│ └── validation.js # Reusable input validators
├── frontend/ # React admin dashboard + B2B portal
│ ├── vercel.json # Frontend routing config for Vercel
│ ├── .env.example # Environment variable template
│ └── src/
│ ├── pages/
│ │ ├── Login.jsx # Admin login page
│ │ ├── Dashboard.jsx # Admin dashboard with charts
│ │ └── UserPortal.jsx # B2B registration + API key UI
│ └── utils/
│ └── api.js # Axios with JWT interceptors
├── demo/
│ └── index.html # Standalone demo contact form
├── prisma/
│ ├── schema.prisma # Full database schema (8 tables)
│ └── migrations/ # Indexing/hardening migration
├── scripts/
│ └── import_data.py # Python data import pipeline
├── vercel.json # Backend Vercel deployment config
└── package.json


---

## 🛠️ Local Setup

### Prerequisites

- Node.js v18+
- Python 3.x
- A [NeonDB](https://neon.tech) account (free)
- A [Vercel](https://vercel.com) account (free)

### Steps

**1. Clone the repository**
```bash
git clone https://github.com/MODRIC1009/village-api.git
cd village-api
```

**2. Install Node.js dependencies**
```bash
npm install
```

**3. Set up environment variables**

Create a `.env` file in the root:
```env
DATABASE_URL=your_neondb_connection_string
JWT_SECRET=your_jwt_secret_key
ADMIN_EMAIL=admin@villageapi.com
ADMIN_PASSWORD=your_admin_password
ALLOWED_ORIGINS=http://localhost:5173
```

**4. Push the database schema**
```bash
npx prisma db push
```

**5. Import village data (optional — takes ~5 min)**
```bash
pip install pandas psycopg2-binary openpyxl odfpy
python scripts/import_data.py
```

**6. Start the backend**
```bash
node api/index.js
# Server running on http://localhost:3000
```

**7. Start the frontend (new terminal)**
```bash
cd frontend
npm install
# Create frontend/.env with: VITE_API_URL=http://localhost:3000
npm run dev
# Dashboard at http://localhost:5173
# B2B Portal at http://localhost:5173/portal
```

**8. Open the demo**
```bash
# Just open demo/index.html in your browser
# (add your generated API key to the API_KEY constant first)
```

---

## 🔐 Security

- Passwords hashed with **bcryptjs** (never stored plaintext)
- API secrets shown only once at creation — stored as a bcrypt hash
- JWT tokens expire after **7 days**
- Role-based access control (public / B2B user / admin)
- Rate limiting enforced per API key, with per-minute burst and daily caps
- Allowlisted CORS origins (`ALLOWED_ORIGINS`) instead of open CORS
- Security headers on every response (`X-Content-Type-Options`, `X-Frame-Options`, etc.)
- Every request gets a unique request ID, returned in error responses for easier debugging
- Centralized input validation and standardized error codes across all routes

---

## 🎓 What I Learned Building This

1. **Database normalization in practice** — designing 3NF schemas, foreign key relationships, and indexing strategies for large datasets
2. **Bulk data handling** — importing 473K rows efficiently using Python pandas, SQL batch inserts, and idempotent upserts
3. **API security patterns** — JWT for sessions, API Key/Secret pairs for programmatic access — the same model used by Stripe, Twilio, and SendGrid
4. **Full-stack deployment** — three separate Vercel deployments for backend, frontend, and demo with environment-specific configs
5. **React architecture** — multi-page SPAs with React Router, protected routes, JWT interceptors, and component state management
6. **Production hardening** — connection pooling for serverless functions, request tracing, centralized error handling, and input validation
7. **Real-world debugging** — database connection timeouts, PostCSS build failures, Prisma version conflicts, and PowerShell quirks on Windows
8. **SaaS product thinking** — designing tiered subscription plans, user approval workflows, and self-service portals for B2B clients
9. **Evaluating AI-assisted code changes** — reviewed a large automated refactor, kept the genuinely useful parts (connection pooling, validation, request tracing), and discarded incomplete features that referenced missing dependencies and database tables before they reached production

---

## 👨‍💻 Author

**Nihal Antony Lopez**
B.Tech Information Technology — NSUT Delhi (Graduating 2028)
Internship Capstone Project — Bluestock Fintech, 2026

---

<div align="center">

</div>
