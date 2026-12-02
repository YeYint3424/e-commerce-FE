# Shoply — Storefront (Next.js)

Customer storefront for the Shoply e-commerce system. It talks to the separate
Express API (`e-commerce-website` repo, `backend/`).

## Stack

Next.js 16 (App Router, TypeScript), Tailwind CSS v4, lucide-react, socket.io-client.

## How it connects to the API

- `/api/*` and `/uploads/*` are proxied to `BACKEND_URL` via `rewrites` in `next.config.ts`,
  so the browser only talks to this origin (no CORS, relative image paths keep working).
- Real-time notifications use Socket.IO directly against `NEXT_PUBLIC_SOCKET_URL`.
  The API's `CLIENT_ORIGIN` must include this site's origin (e.g. `http://localhost:3000`).
- Auth is a JWT stored in `localStorage` (`auth.token` / `auth.user`), sent as a Bearer header.
  The cart lives in `localStorage` (`ecom.cart`).

## Setup

```bash
cp .env.example .env.local   # point BACKEND_URL / NEXT_PUBLIC_SOCKET_URL at the API
npm install
npm run dev                  # http://localhost:3000
```

Start the API first (`cd backend && npm run dev` in the API repo).

## Structure

```
src/app/(shop)/                  customer pages (home, products, cart, checkout, orders, profile, auth)
src/app/ecommerce-admin/login    staff/admin sign-in
src/app/ecommerce-admin/(panel)/ admin pages behind the role guard (dashboard, orders, products,
                                 categories, payment options, accounts, sales history, profile)
src/components/                  header, footer, product card, toasts/confirm/prompt dialogs, shared UI
src/components/admin/            admin shell + guard, data table, modal, badges, Chart.js wrapper
src/lib/                         API client (http.ts, api.ts), auth + cart stores, types, formatting
src/lib/admin/                   admin API client, role/page access table, admin types
legacy/                          the previous vanilla JS/HTML frontend, kept for reference only
```

Customers and staff have separate sessions (`auth.*` and `admin.auth.*` in localStorage), so
both can be signed in at once. Which roles can open which admin page lives in
`src/lib/admin/roles.ts`; the API enforces the same rules server-side.

## Status

- Customer site: ported.
- Admin panel: ported. `legacy/` can be deleted once you've checked the new panel against it.
