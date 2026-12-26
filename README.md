# Uloko Cloud Kitchen

A full-stack storefront and kitchen operations web application for **Uloko**, a Nigerian cloud kitchen. Customers can browse the live menu, build a bag, and submit delivery orders with WhatsApp confirmation, while kitchen staff manage incoming orders and menu availability in real time.

---

## Features

### Customer Storefront (`/`)
- **Live Menu:** Fetches active dishes from Supabase PostgreSQL (`products`), showing real-time stock status (`Sold Out Today` / `Unavailable` overlays) and prices formatted in Naira (`₦`, stored as integer kobo).
- **Persistent Bag & Checkout (`CartDrawer`):** Saves cart items in `localStorage`, validates customer delivery details, creates orders via the `create_order_with_delivery_payment` RPC with idempotency protection, and opens a pre-filled WhatsApp message for bank-transfer and delivery-fee confirmation.
- **Order Confirmation (`/order-confirmed`):** Displays the generated order reference (`ULK-...`), delivery summary, and a direct WhatsApp support link.
- **Light & Dark Mode:** Two-state `ThemeToggle` backed by `<meta name="color-scheme">` and `localStorage`, defaulting to the user's OS preference.

### Staff Kitchen & Menu Dashboard (`/admin/login`, `/admin/dashboard`)
- **Authenticated Admin Access:** Protected by Supabase Auth and verified against active rows in `staff_profiles` (`ProtectedRoute`). Includes password setup, forgot-password reset, and admin invitations via the `invite-admin` Supabase Edge Function.
- **Live Order Queue:** Subscribes to Supabase Realtime (`orders` table) for instant updates, with status filtering (`pending`, `delivered`, `cancelled`, `all`), search, date-range filtering, pagination, and internal admin notes.
- **Order & Payment Actions:** Transitions order statuses via `update_order_status_secure` RPC and records partial or full payments via `mark_order_payment` RPC.
- **Menu Management:** Create, edit, soft-archive, and restore dishes, toggle live stock availability, and upload meal photos (JPG, PNG, WebP up to 5 MB) to the `meal-images` Supabase Storage bucket.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, React Router 6
- **Styling:** Tailwind CSS 3 (`Fraunces` & `Plus Jakarta Sans` fonts, CSS-variable light/dark tokens)
- **Icons:** Lucide React
- **Backend & Database:** Supabase (PostgreSQL, Row Level Security, RPCs, Auth, Realtime, Storage, Deno Edge Functions)
- **Hosting:** Vercel (with SPA fallback rewrites in `vercel.json`)

---

## Project Structure

```text
uloko/
├── public/
│   └── uloko-logo.png
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   └── ManualOrderModal.tsx      # Log offline WhatsApp/phone orders
│   │   ├── auth/
│   │   │   └── ProtectedRoute.tsx        # Guard for /admin/* routes
│   │   ├── cart/
│   │   │   ├── CartDrawer.tsx            # Slide-out bag & WhatsApp checkout
│   │   │   └── FloatingCartButton.tsx    # Persistent bottom-right bag trigger
│   │   ├── common/
│   │   │   ├── ErrorBoundary.tsx         # Global React error fallback
│   │   │   ├── ThemeToggle.tsx           # Light/dark color-scheme toggle
│   │   │   └── UlokoLogo.tsx             # Brand logo component
│   │   └── layout/
│   │       └── Navbar.tsx                # Sticky header & prep-time badge
│   ├── context/
│   │   ├── AuthContext.tsx               # Staff session & auth state
│   │   └── CartContext.tsx               # Cart items, totals & delivery fee
│   ├── lib/
│   │   └── supabase.ts                   # Supabase client singleton
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── AdminLoginPage.tsx        # Staff sign-in, setup & reset
│   │   │   └── KitchenDashboardPage.tsx  # Orders queue & menu CRUD dashboard
│   │   └── customer/
│   │       ├── HomePage.tsx              # Public storefront & menu grid
│   │       └── OrderConfirmationPage.tsx # Post-order reference & summary
│   ├── services/
│   │   ├── authService.ts                # Auth, staff profile & invite-admin
│   │   ├── menuService.ts                # Products CRUD & image uploads
│   │   ├── orderService.ts               # Order RPCs, queries & Realtime
│   │   └── settingsService.ts            # Runtime restaurant_settings lookup
│   ├── types/
│   │   └── index.ts                      # Shared domain TypeScript types
│   ├── utils/
│   │   ├── formatters.ts                 # Kobo-to-Naira & time formatters
│   │   └── sound.ts                      # Web Audio API kitchen bell chime
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── supabase/
│   ├── functions/
│   │   └── invite-admin/
│   │       └── index.ts                  # Edge Function for inviting admins
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_single_admin_policies.sql
│   │   ├── 003_remove_legacy_definitions.sql
│   │   ├── 004_defer_delivery_fee_confirmation.sql
│   │   └── 005_anonymous_order_rate_limit.sql
│   ├── meal-images-storage.sql
│   ├── orders_realtime.sql
│   ├── production_security_hardening.sql
│   └── README.md                         # Detailed Supabase setup guide
├── .env.example
├── package.json
├── tailwind.config.js
└── vercel.json
```

---

## Getting Started (Local Development)

### 1. Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- A free [Supabase](https://supabase.com) project

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase Project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase public/publishable anon key (never use `service_role`) |
| `VITE_WHATSAPP_PHONE` | WhatsApp order dispatch number in international format without `+` (e.g. `2349156446070`) |
| `VITE_RESTAURANT_NAME` | Storefront display name (`Uloko`) |
| `VITE_DEFAULT_ESTIMATED_TIME` | Default prep/delivery window (`25-35 mins`) |

### 4. Run Locally
```bash
npm run dev
```

### 5. Build & Preview Production Bundle
```bash
npm run build
npm run preview
```

---

## Database & Edge Function Setup

See [supabase/README.md](./supabase/README.md) for the full step-by-step SQL Editor guide. At a high level:

1. Run the SQL migrations and hardening scripts in order (`001_initial_schema.sql` through `005_anonymous_order_rate_limit.sql`, plus `meal-images-storage.sql`, `orders_realtime.sql`, and `production_security_hardening.sql`).
2. Deploy the `invite-admin` Edge Function (`supabase/functions/invite-admin/index.ts`) and set its `APP_URL` secret to your deployed site URL so invitation redirects and CORS work in production.

---

## Security & Architecture Highlights

- **Server-Side Price Authority:** Checkout calls PostgreSQL RPCs (`create_order_with_delivery_payment`) that look up live dish prices and availability from `products` rather than trusting client-submitted totals.
- **Idempotent Order Submission:** Each checkout attempt sends a UUID `idempotencyKey` to prevent duplicate orders on retries or double-clicks.
- **Rate-Limited Guest Checkout:** `005_anonymous_order_rate_limit.sql` limits anonymous order inserts to 5 attempts per normalized phone number per 10 minutes using a one-way SHA-256 hash.
- **Single-Admin RLS Model:** Admin operations require a verified Supabase Auth session linked to an active `staff_profiles` record (`is_active_staff()`).

---

## Deploying to Vercel

1. Import this repository in [Vercel](https://vercel.com/new).
2. Confirm the build settings (auto-detected):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add the 5 `VITE_*` variables from `.env.example` under **Project Settings → Environment Variables**.
4. Deploy. `vercel.json` handles client-side routing by rewriting all paths to `/index.html`.
