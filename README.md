# Balaji EV Motors — API & CMS backend

Express + MongoDB (Mongoose) API for the Balaji EV Motors website and its Admin CMS: products and builds, categories, banners, homepage sections, gallery, enquiries, test-ride bookings, pages, blog and settings. JWT auth with roles; uploads go to Cloudinary, or to `/uploads` locally.

The website is the companion repository **Balaji-ev-motors-frontend**.

## Setup

```bash
cp .env.example .env        # then set real values — never commit .env
npm install
npm run seed                # admin user, base content and site structure
node seeds/update-page-content.js
node seeds/tunwal-catalogue.js   # the Tunwal E-Motors range, images, gallery, homepage content
npm run dev                 # http://localhost:5000
```

Requires Node 18+ and MongoDB (`MONGODB_URI`).

### Seeds

| Script | What it does |
|---|---|
| `seeds/seed.js` | Base data: admin user, settings, navigation, pages, sections |
| `seeds/update-page-content.js` | Copy for About, Service & Support and other pages |
| `seeds/tunwal-catalogue.js` | The 9 Tunwal models (prices, builds, specs, images, videos, FAQs), categories, gallery, homepage media. Idempotent — safe to re-run |

Product data lives in `seeds/data/tunwal-catalogue.js`; image credits in `seeds/data/tunwal-images.json`. Sources, conflicts and items awaiting confirmation: [`docs/tunwal-catalogue-research.md`](docs/tunwal-catalogue-research.md).

## Admin

`http://localhost:3000/admin/login` with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`. **Change the seeded password and `JWT_SECRET` before going live** — the values in `.env.example` are public.

## API

- Public: `GET /api/public/...` (home, products, compare, categories, gallery, pages, blogs, settings), `POST /api/public/enquiries`, `POST /api/public/test-rides`
- Admin: `/api/admin/...` (JWT cookie)
