# Balaji EV Motors — API & CMS backend

Express + MongoDB (Mongoose) API for the Balaji EV Motors website and its Admin CMS: products and builds, categories, banners, homepage sections, gallery, enquiries, test-ride bookings, pages, blog and settings. JWT auth with roles. Uploaded files are stored on this server's disk (no third-party media host).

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

Requires Node 18+ and MongoDB (`MONGODB_URI` — the live site uses MongoDB Atlas).

## Uploads

Files uploaded in Admin are saved to `UPLOAD_DIR` (default `uploads/`) in `<year>/<month>/` folders and served at `/uploads/...`; the website proxies that path, so the database stores site-relative URLs. On the server:

- set `UPLOAD_DIR` to a folder outside the app (e.g. `/var/www/balaji-uploads`) so deploys don't delete it;
- back that folder up together with the database;
- every upload is also copied to MongoDB (GridFS bucket `uploads`) and restored to the disk when missing, so photos survive hosts that wipe the disk (e.g. Render's free plan). Watch the database size: Atlas' free tier holds 512 MB;
- if Nginx sits in front, allow uploads with `client_max_body_size 25m;`.

### Seeds

| Script | What it does |
|---|---|
| `seeds/seed.js` | Base data: admin user, settings, navigation, pages, sections |
| `seeds/update-page-content.js` | Copy for About, Service & Support and other pages |
| `seeds/tunwal-catalogue.js` | The 9 Tunwal models (prices, builds, specs, images, videos, FAQs), categories, gallery, homepage media. Idempotent — safe to re-run |

Product data lives in `seeds/data/tunwal-catalogue.js`; image credits in `seeds/data/tunwal-images.json`. Sources, conflicts and items awaiting confirmation: [`docs/tunwal-catalogue-research.md`](docs/tunwal-catalogue-research.md).

## Admin

`http://localhost:3000/admin/login` with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`. Use a strong admin password and a random `JWT_SECRET` on every server.

## API

- Public: `GET /api/public/...` (home, products, compare, categories, gallery, pages, blogs, settings), `POST /api/public/enquiries`, `POST /api/public/test-rides`
- Admin: `/api/admin/...` (JWT cookie)
