
# Supabase Database Setup & Migration Guide

This guide walks you through setting up your free Supabase PostgreSQL database and running the production migration for Uloko.

---

## 1. Create a Free Supabase Project

1. Visit [supabase.com](https://supabase.com) and log in or create a free account.
2. Click **New Project**.
3. Fill in the project details:
   - **Name:** `uloko-cloud-kitchen`
   - **Database Password:** (Generate and save a strong password securely)
   - **Region:** Choose the region closest to Nigeria (e.g. `EU West / Frankfurt` or `EU Central / London`).
   - **Pricing Plan:** Free tier (₦0).
4. Click **Create new project** and wait 1–2 minutes for the database to provision.

---

## 2. Run the Migration Scripts

1. In your Supabase Project Dashboard, click on the **SQL Editor** tab (icon `>_` on the left sidebar).
2. Click **New query**.
3. Open [supabase/migrations/001_initial_schema.sql](file:///c:/Users/nurud/Desktop/resturant/uloko/supabase/migrations/001_initial_schema.sql) on your computer, copy its entire contents, and paste it into the Supabase SQL Editor.
4. Click **Run** (or press `Ctrl+Enter` / `Cmd+Enter`).
5. Run the remaining production migrations in this order:
   - `migrations/002_single_admin_policies.sql`
   - `order_payment_history.sql`
   - `order_status_transitions.sql`
   - `order_admin_notes.sql`
   - `orders_realtime.sql`
   - `production_security_hardening.sql`
   - `migrations/003_remove_legacy_definitions.sql`
   - `migrations/004_defer_delivery_fee_confirmation.sql`
   - `migrations/005_anonymous_order_rate_limit.sql`
6. You should see `Success. No rows returned` or a message confirming the tables, functions, and seed data were created.

---

## 3. Verify Database Tables

Click on **Table Editor** on the left sidebar. You will see:
- `products` (seeded with 8 dishes with kobo prices and stock availability; no category relation)
- `orders` (with idempotency and non-sequential order number constraints)
- `order_items` (with immutable dish name and price snapshotting)
- `order_status_history` (audit logging)
- `staff_profiles` (linked to Supabase Auth)
- `restaurant_settings` (delivery fee and prep times)

The cleanup migrations remove the legacy `categories` table, `products.category_id`,
`staff_profiles.role`, and `restaurant_settings.pickup_address`. Orders are delivery-only.
Delivery fees are currently recorded as zero and confirmed with the customer on WhatsApp;
address-based pricing will be introduced with the Paystack phase.

Anonymous checkout is protected by a database trigger that limits five order insert
attempts per normalized phone number within ten minutes. Authenticated admin/manual
orders are excluded from this limit.

---

## 4. Connect the Web App

1. In your Supabase Dashboard, click **Project Settings** (gear icon at the bottom left) $\rightarrow$ **API**.
2. Copy your:
   - **Project URL** (`https://<project-id>.supabase.co`)
   - **Project API anon/public key** (`eyJhbGciOi...`)
3. In your local project root, create a `.env` file (or edit `.env.example` into `.env`):
```bash
VITE_SUPABASE_URL=https://<your-project-id>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-publishable-key>
VITE_WHATSAPP_PHONE=2349156446070
VITE_RESTAURANT_NAME=Uloko
VITE_DEFAULT_ESTIMATED_TIME=25-35 mins
```

---

## 5. Security & Architecture Checklist
- **No Service Role Key in Frontend:** Only the public `anon` key is placed in frontend environment variables.
- **Zero Client Price Authority:** Orders submitted by customers execute the `create_order(...)` PostgreSQL RPC, which re-checks availability and calculates line items using authoritative server database values.
- **Idempotency Protection:** Double-clicks on "Place Order" are safely detected and rejected without creating duplicate orders.
