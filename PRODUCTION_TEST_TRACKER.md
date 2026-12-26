# Uloko Production Test Tracker

This file records tests that must be run against the deployed Vercel app and Supabase project. Items remain unchecked until they are manually tested and confirmed.

## Deployment and configuration

- [x] Apply `004_defer_delivery_fee_confirmation.sql`.
- [x] Apply `005_anonymous_order_rate_limit.sql`.
- [ ] Vercel storefront loads on a mobile device.
- [ ] `/admin/login` loads directly on Vercel.
- [ ] Vercel preview/production environment variables are correct.
- [ ] Supabase Auth Site URL and redirect URLs point to Vercel.
- [ ] `APP_URL` is configured for every deployed Edge Function.
- [ ] No service-role, secret, SMTP, or Paystack key is present in frontend variables.

## Authentication and admin access

- [ ] Existing admin can sign in and sign out.
- [ ] New invitation link opens the Vercel password setup page.
- [ ] Password reset link opens the Vercel reset page.
- [ ] Unverified users cannot sign in.
- [ ] Admin Users section lists pending and active admins.
- [ ] An admin can deactivate another admin.
- [ ] A deactivated admin cannot sign in or access protected data.
- [ ] An admin can reactivate another admin.
- [ ] The last active admin cannot be deactivated.
- [ ] An admin cannot deactivate their own account.

## Customer order journey

- [ ] Menu loads on mobile.
- [ ] Customer can add, remove, and change meal quantities.
- [ ] Cart clearly states that payment confirms the order.
- [ ] Cart clearly states that payment on delivery is not accepted.
- [ ] Delivery fee is shown as confirmed on WhatsApp.
- [ ] WhatsApp message contains the correct order details and phone number.
- [ ] Order appears once in the admin queue.
- [ ] Admin can confirm payment and update delivery status.
- [ ] Internal admin notes remain hidden from customers.

## Abuse, retries, and failure handling

- [ ] Duplicate submission with the same idempotency key does not create a second order.
- [ ] Anonymous order rate limit blocks excessive attempts for one phone number.
- [ ] Authenticated admin/manual orders are not blocked by the anonymous limiter.
- [ ] A failed network request shows a useful error and can be retried safely.
- [ ] Refreshing after an order does not create a duplicate.

## Menu image handling

- [ ] Active admin can upload JPG, PNG, or WebP.
- [ ] Uploaded images are compressed before upload.
- [ ] Oversized or invalid image bytes are rejected by the Edge Function.
- [ ] Unauthenticated users cannot upload images.
- [ ] Replacing an image removes the old storage object.

## Security and recovery

- [ ] Anonymous users can view only public menu data.
- [ ] Anonymous users cannot read orders, staff profiles, or settings management data.
- [ ] Active admins can access required operational data.
- [ ] Deactivated admins lose protected access.
- [ ] Supabase database backup is confirmed.
- [ ] Rollback steps are documented and understood.
- [ ] Edge Function and Auth logs are reviewed after a test run.

## Post-launch customer accounts

- [ ] Customer can sign up with email and password.
- [ ] Customer can sign in with Google.
- [ ] Customer can update saved name, phone, and address.
- [ ] Signed-in customer order is linked to their account.
- [ ] Customer can view only their own order history.
- [ ] Guest checkout still works without an account.
- [ ] Guest order lookup does not expose another customer's order.
- [ ] Editing a customer profile does not change historical order snapshots.

## Automated checks completed by Codex

- [x] TypeScript check passed with `npx.cmd tsc --noEmit` after the image upload changes.
- [ ] Production Vite build passes in the deployment environment.
