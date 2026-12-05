# SupplyShipper — React + Express + Neon + Render

SupplyShipper is a example shipment and inventory management web application made for class.
URL: https://supplyshipper-site-nvcy.onrender.com/

## Architecture
- **Frontend:** React 19 + TypeScript + Vite, hosted as a static site on Render.
- **Backend:** Node.js + Express REST API, hosted as a Render Web Service.
- **Database:** Dedicated PostgreSQL 17 project in Neon.

## Local setup

Node.js 22.12+ recommended. Install dependencies on a computer with npm access:

```bash
cd frontend
npm install
cp .env.example .env.local  # Windows: copy .env.example .env.local
npm run dev
```

The frontend runs at http://localhost:4173. In a second terminal:

```bash
cd backend
npm install
# Set DATABASE_URL, ADMIN_PASSWORD, JWT_SECRET, FRONTEND_ORIGIN in your secure local environment
npm start
```