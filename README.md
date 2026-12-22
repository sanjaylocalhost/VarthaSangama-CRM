# ವಾರ್ತಾ ಸಂಗಮ — Website & CRM

A minimal, upgrade-ready starter built for **ವಾರ್ತಾ ಸಂಗಮ**:

- **`/backend`** — Node.js + Express + MongoDB (Mongoose) with JWT + bcrypt authentication (`POST /api/auth/login`, `GET /api/auth/me`, `GET /api/health`), `helmet`, CORS, and rate limiting.
- **`/admin`** — React (Vite) + Tailwind CSS CRM panel with **Login** and a protected minimal dashboard shell (dark mode toggle, API status check, logout).
- **`/frontend`** — Astro + Tailwind CSS public Kannada news website (`lang="kn"`) with the editorial design system (primary red `#D32F2F`, Noto Sans/Serif Kannada, breaking news bar, dark mode toggle, sample news cards, and CRM Login link).

## Quick Start

### 1. Backend (`/backend`)
```bash
cd backend
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
# Set MONGODB_URI and JWT_SECRET in .env
npm install
npm run seed           # Creates the initial admin user
npm run dev            # Runs on http://localhost:5000
```

Default seed credentials (override in `backend/.env`):
- **Email:** `admin@kannadanews.local`
- **Password:** `ChangeMe123!`

### 2. Admin / CRM Panel (`/admin`)
```bash
cd admin
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev            # Runs on http://localhost:5173
```

### 3. Public Website (`/frontend`)
```bash
cd frontend
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev            # Runs on http://localhost:4321
```

## Planned Upgrades
When you are ready to expand this starter:
1. Backend: Add `Category`, `Post`, `Video`, and `Contact` Mongoose models, CRUD APIs, image upload (`multer`/Cloudinary), and sitemap endpoints.
2. Admin CRM: Add Posts management (TipTap Kannada editor + SEO preview), Categories, Videos (YouTube auto-thumbnail), and Contact messages inbox.
3. Frontend: Switch Astro to SSR mode and connect dynamic pages (`/category/[slug]`, `/news/[slug]`, `/videos`, `/search`, `/contact`, SEO JSON-LD, sitemap/RSS).
