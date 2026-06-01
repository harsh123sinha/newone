# ProductVault — Multi-Tenant Product Management App

## Architecture Overview

```
product-mgmt/
├── backend/
│   ├── server.js           # Express app entry point
│   ├── db.js               # Multi-tenant DB connection manager
│   ├── middleware/
│   │   └── auth.js         # JWT + tenant DB authorization middleware
│   └── routes/
│       ├── auth.js         # POST /api/auth/login, /register
│       └── products.js     # GET/POST/DELETE /api/products
├── frontend/
│   └── index.html          # Single-page HTML/CSS/JS frontend
│   └── uploads/            # (auto-created) uploaded images
└── setup.sql               # MySQL: creates both company DBs + tables
```

## How Multi-Tenancy Works

- Each company (`company_a`, `company_b`) has its **own MySQL database**
- JWT token contains `userId` + `companyId`
- Auth middleware extracts `companyId` → connects to **that tenant's DB** → validates the user exists there
- Product routes use `req.tenantDb` (set by middleware) — data never crosses tenants

## Setup Instructions

### 1. MySQL Setup
```bash
mysql -u root -p < setup.sql
```

### 2. Backend
```bash
cd backend
npm install
node server.js
```
Server starts at: http://localhost:3000

### 3. Frontend
Open http://localhost:3000 in your browser (served by Express).

Or open `frontend/index.html` directly — update `const API = 'http://localhost:3000/api'`

## API Endpoints

### Auth
| Method | Endpoint              | Body                                      | Auth |
|--------|-----------------------|-------------------------------------------|------|
| POST   | /api/auth/register    | username, email, password, company_id     | ❌   |
| POST   | /api/auth/login       | email, password, company_id               | ❌   |

### Products
| Method | Endpoint              | Body / Params                             | Auth |
|--------|-----------------------|-------------------------------------------|------|
| GET    | /api/products         | —                                         | ✅   |
| POST   | /api/products         | name, description, image (file)           | ✅   |
| GET    | /api/products/:id     | id (param)                                | ✅   |
| DELETE | /api/products/:id     | id (param)                                | ✅   |

## Test Demo Credentials
- **Company A**: alice@companya.com / password123 / company_a
- **Company B**: bob@companyb.com / password123 / company_b
