# SELLORA — Setup & Deployment Guide

**Tagline:** Build. Launch. Sell.

Sellora is a multi-tenant e-commerce SaaS platform consisting of three integrated experiences:
1. **Sellora Marketing Site & Auth/Onboarding** (`#/`, `#/login`, `#/signup`, `#/reset-password`, `#/onboarding`)
2. **Merchant Dashboard** (20 modules, `#/dashboard`, `#/orders`, `#/products`, `#/collections`, `#/inventory`, `#/customers`, `#/builder`, `#/themes`, `#/pages`, `#/navigation`, `#/discounts`, `#/marketing`, `#/analytics`, `#/payments`, `#/shipping`, `#/domains`, `#/staff`, `#/subscription`, `#/settings`, `#/support`)
3. **Customer Storefront** (`#/storefront`) & **Super Admin Console** (`#/super-admin`)

---

## 1. Local Development

```bash
npm install
cp .env.example .env
# Populate GEMINI_API_KEY in your environment / AI Studio Secrets panel
npm run dev
```

The full-stack Express + Vite server listens on **port 3000** (`server.ts`).

---

## 2. Environment Variables (`.env.example`)

Never commit secrets to source control or place private keys in frontend (`VITE_*`) variables.

- `GEMINI_API_KEY` — Server-side Gemini API key used by `/api/ai/*` endpoints (product descriptions, SEO metadata, marketing captions, store setup assistant, and theme suggestions). Configure via **Settings > Secrets** in AI Studio.
- `APP_URL` — Public URL of the deployed application.
- Optional **Supabase** variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) if deploying against Supabase PostgreSQL.
- Optional **Payment Gateway** server credentials (`STRIPE_SECRET_KEY`, `JAZZCASH_MERCHANT_ID`, `JAZZCASH_PASSWORD`, `EASYPAISA_STORE_ID`). Until configured, online gateways stay explicitly in **Sandbox** mode.

---

## 3. Database Options

### A. Firebase Firestore (Active in this workspace)
- Project configuration is stored in `firebase-applet-config.json`.
- Security rules live in `firestore.rules` (default-deny, tenant-isolated by `storeId`, verified email checks, and bootstrapped Super Admin `abid.ullah.khan0804@gmail.com`).
- **Recommendation:** Review and customize `firestore.rules` before broad production rollout, especially if adding multi-staff store member subcollections.

### B. Supabase PostgreSQL Migrations (Included for self-hosting)
- Schema (29 tenant-isolated tables + RLS policies): `supabase/migrations/0001_initial_schema.sql`
- Seed data (roles, 4 subscription plans, 20 themes: 5 free / 15 premium): `supabase/seed.sql`

To apply with Supabase CLI:
```bash
supabase db push
psql "$DATABASE_URL" -f supabase/seed.sql
```

---

## 4. Production Build & Start

```bash
npm run build
npm run start
```

`"start"` runs `node server.ts` serving both `/api/*` backend routes and the built static frontend bundle.

---

## 5. Testing Merchant & Super Admin Flows

1. **Merchant Flow**: Open `#/onboarding`, create a store (e.g., `indus-craft.sellora.shop`), pick a theme, then explore `#/dashboard`, add a product with **AI Write Description** / **AI Generate SEO**, customize sections & brand tokens in `#/builder`, and place a test COD or Sandbox order in `#/storefront` (try coupon `WELCOME10`).
2. **Authentication**: Sign in with Google via `#/login`. To enable direct Email/Password auth in Firebase, enable **Email/Password** in the Firebase Console > Authentication > Sign-in method.
3. **Super Admin Flow**: Navigate to `#/super-admin` (live verified Super Admin access activates when signed in with the bootstrapped verified admin account). Test activating/suspending stores, editing plan pricing, toggling theme Free/Premium tiers, replying to support tickets, creating platform coupons, and reviewing audit logs.

---

## 6. Security & Sandbox Notes

- **No fake payment captures**: COD and Bank Transfer create `Pending` orders; JazzCash, Easypaisa, and Stripe return `Sandbox Pending` references until real merchant credentials are configured server-side.
- **Domain verification**: `POST /api/domains/verify` validates hostnames, rejects IP literals / localhost / invalid domains, and returns CNAME/TXT records with `pending_dns` status.
- **AI Error Transparency**: `/api/ai/*` endpoints never fabricate fallback AI text if `GEMINI_API_KEY` is missing or rate-limited; errors surface cleanly in the UI.
