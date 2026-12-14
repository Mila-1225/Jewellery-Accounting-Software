# Shree Jewellers - Jewellery Management System

A full-stack Jewellery Management Web App combining POS billing, inventory, accounting, and live gold/silver rate management.

## Tech Stack
- **Frontend:** React (Vite) + TailwindCSS + Recharts
- **Backend:** Node.js + Express + TypeScript
- **Database:** PostgreSQL + Prisma ORM
- **Auth:** JWT with role-based access (Admin, Manager, Cashier, Accountant)
- **Cache:** Redis (for rate caching)
- **Deployment:** Docker Compose

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker & Docker Compose (optional)

### Option 1: Docker Compose (Recommended)
```bash
docker-compose up -d
```
This starts PostgreSQL, Redis, backend, and frontend.

### Option 2: Local Development

1. **Start databases:**
```bash
docker-compose up -d postgres redis
```

2. **Setup Backend:**
```bash
cd backend
cp .env.example .env  # Edit with your database credentials
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

3. **Setup Frontend:**
```bash
cd frontend
npm install
npm run dev
```

4. Open http://localhost:5173

### Default Login Credentials
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@shreejewellers.com | admin123 |
| Manager | manager@shreejewellers.com | manager123 |
| Cashier | cashier@shreejewellers.com | cashier123 |
| Accountant | accountant@shreejewellers.com | cashier123 |

## Project Structure
```
jwellry/
├── backend/                # Express API server
│   ├── src/
│   │   ├── config/         # DB, Redis, env config
│   │   ├── middleware/     # Auth, error handler
│   │   ├── modules/        # Feature modules
│   │   │   ├── auth/       # Login, JWT
│   │   │   ├── users/      # User CRUD
│   │   │   ├── branches/   # Branch management
│   │   │   ├── rates/      # Gold/Silver rate fixing
│   │   │   ├── inventory/  # Stock management
│   │   │   ├── billing/    # POS & invoicing
│   │   │   ├── accounting/ # Ledger, GST, expenses
│   │   │   ├── customers/  # CRM & schemes
│   │   │   ├── reports/    # Dashboard & reports
│   │   │   └── admin/      # Settings, backup
│   │   └── utils/
│   └── prisma/
│       ├── schema.prisma   # Database schema
│       └── seed.ts         # Sample data
├── frontend/               # React SPA
│   ├── src/
│   │   ├── api/            # Axios API client
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # Auth context
│   │   ├── pages/          # Page components
│   │   └── types/          # TypeScript types
│   └── index.html
├── prisma/                 # Shared schema
├── docker-compose.yml
└── README.md
```

## Features

### 1. Rate Management
- Fix daily gold (24K, 22K, 18K, 14K) and silver rates
- Auto-calculate purity rates from base 24K rate
- Rate history with audit trail
- Bulk rate updates

### 2. Inventory Management
- Item master with codes, HUID, barcode
- Stock tracking (piece-counted and by-weight)
- Real-time valuation based on current rates
- Category management
- Low stock alerts

### 3. Billing / POS
- Live rate-based invoice creation
- Gold/silver exchange (buyback) calculation
- GST (CGST/SGST) auto-calculation
- Multiple payment modes
- Invoice PDF generation
- Stock auto-deduction

### 4. Accounting
- Customer/supplier ledger
- Day book, cash book
- GST summary (GSTR-1 style)
- Expense tracking
- Profit & Loss statement

### 5. Customer Management
- Customer profiles with KYC
- Purchase history
- Gold savings schemes with installment tracking

### 6. Reports & Dashboard
- Real-time dashboard with charts
- Sales register
- Stock aging report
- Rate trend graphs
- Exportable to Excel/PDF

### 7. Admin
- Multi-branch support
- Role-based permissions
- Company profile settings
- Full database backup/export

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| GET | /api/rates/today | Today's rates |
| POST | /api/rates | Fix rate |
| GET | /api/inventory | List items |
| POST | /api/inventory | Create item |
| GET | /api/inventory/valuation/total | Stock valuation |
| POST | /api/billing | Create invoice |
| GET | /api/billing | List invoices |
| GET | /api/customers | List customers |
| GET | /api/accounting/day-book | Day book |
| GET | /api/accounting/gst-summary | GST summary |
| GET | /api/reports/dashboard | Dashboard data |

## Environment Variables

```env
DATABASE_URL=postgresql://jwellry:jwellry_secret@localhost:5432/jwellry_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

## License
Private - Shree Jewellers
