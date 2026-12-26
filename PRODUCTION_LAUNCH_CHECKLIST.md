# Uloko Production Launch Checklist

This tracks the remaining work required before launch. Check an item only after it is implemented and tested. The current access model is simple: every active admin has the same access. Role-based permissions are deferred.

Related plan: [PRODUCTION_READINESS_PLAN.md](PRODUCTION_READINESS_PLAN.md)

Business decision: production SMTP and Paystack are intentionally deferred until more people are using the system. Those items remain visible for the later launch phase.

Current customer-pricing decision: delivery fees are confirmed on WhatsApp after the customer submits their address. The cart shows this explicitly and does not present the temporary fee as final. Address-based delivery pricing will be added with Paystack.

Current payment policy: payment confirms the order through WhatsApp; payment on delivery is not accepted. Paystack will replace the interim WhatsApp transfer flow in a later phase.

Customer accounts are a post-launch enhancement. They will be optional; guest checkout will remain available.

Migration status: `004_defer_delivery_fee_confirmation.sql` and `005_anonymous_order_rate_limit.sql` have been applied.

## 1. Admin authentication

- [x] Remove public admin signup from the login screen.
- [x] Require a verified Supabase Auth session instead of trusting local storage.
- [x] Reject Auth users without an active staff_profiles record.
- [x] Remove automatic owner/admin profile creation during login.
- [x] Deploy and test the active-admin invitation flow.
- [x] Add invited-user password setup.
- [ ] Test password reset end to end after email delivery is configured.
- [ ] Configure a production SMTP provider.
- [ ] Set the SMTP sender name and sender email.
- [ ] Verify the sending domain with the SMTP provider.
- [ ] Add production redirect URLs in Supabase Auth URL Configuration.
- [ ] Confirm email verification is enabled for production.
- [ ] Customize invitation, confirmation, and password-reset templates.
- [ ] Show a clear error for expired or already-used auth links.
- [ ] Add an admin account deactivation workflow.

### Production SMTP fix

The built-in Supabase email provider is for testing and has a low project-wide rate limit. Before launch:

1. Choose a provider such as Resend, SendGrid, or AWS SES.
2. Verify Uloko's sending domain with that provider.
3. Create SMTP credentials.
4. In Supabase, open Authentication > Email/SMTP Settings.
5. Enter the SMTP host, port, username, password, sender email, and sender name.
6. Save the settings.
7. Test one invitation email and one password-reset email.
8. Confirm both links return to the production admin login URL.

Never put SMTP credentials in the frontend .env file.

## 2. Admin access model

- [x] Remove the public self-profile insert policy from the database.
- [x] Confirm every active admin has the same menu, order, payment, settings, and image permissions.
- [x] Confirm inactive admins cannot read or change protected data.
- [ ] Restrict invitation sending to the intended admin policy.
- [x] Restrict the image storage bucket to active admins.
- [x] Restrict invitation Edge Function CORS to APP_URL instead of *.
- [ ] Remove or isolate the unused public registerStaff code path.
- [ ] Verify RLS policies after the categories table removal.

### Codebase findings to resolve before launch

- [ ] Remove legacy role definitions from database/types once the single-access admin flow is confirmed.
- [ ] Remove legacy pickup/category definitions from original schema and deployment documentation, or mark those files as historical migrations.
- [x] Move WhatsApp order_source and payment_method assignment into the secure order-creation RPC. The current browser-side update could fail under RLS and leave an order labelled as a website order.
- [ ] Make the secure RPC use the current restaurant_settings.delivery_fee_kobo and validate the payment split server-side.
- [ ] Replace placeholder WhatsApp fallbacks with a configuration error so a bad deployment cannot send customers to a fake number.
- [ ] Use one production configuration source for the frontend URL, WhatsApp number, Supabase URL/key, and restaurant settings.

## 3. Order creation integrity

- [x] Pass order_source directly into the secure order-creation function.
- [x] Confirm WhatsApp orders store order_source = whatsapp.
- [x] Confirm WhatsApp orders store payment_method = bank_transfer.
- [ ] Add server-side validation for the delivery-fee payment choice.
- [ ] Add payment states for pending, partially paid, collected, failed, and refunded.
- [ ] Store amount paid and amount remaining.
- [ ] Store the admin, time, and note when a transfer is confirmed.
- [ ] Add payment changes to order audit history and run the Supabase migration.
- [ ] Validate allowed order-status transitions on the server.
- [ ] Prevent duplicate WhatsApp orders caused by retries or double-clicks and test the idempotency retry path.
- [x] Add database-backed rate limiting to anonymous order creation.
- [x] Keep guest checkout; do not require customer accounts as a replacement for rate limiting.
- [ ] Decide how long customer information and order history should be retained.

## 4. Admin order operations

- [x] Show orders in the admin dashboard.
- [x] Search by reference, name, phone, email, and address.
- [x] Confirm before marking an order delivered.
- [x] Mark transfer received separately from delivery status.
- [ ] Add realtime incoming-order updates and enable the orders table in Supabase Realtime.
- [ ] Add server-side pagination for older orders.
- [ ] Add date-range filtering.
- [ ] Add a complete order history/details view.
- [x] Show payment breakdown when delivery fee is paid on delivery.
- [ ] Add an internal admin note field and run the Supabase migration.
- [ ] Add a protected invited-admin list with invitation, active, and deactivated states.

## 5. Paystack preparation

- [ ] Create a Paystack business account.
- [ ] Keep Paystack test keys only in secure backend/Edge Function secrets.
- [ ] Never expose the Paystack secret key in Vite variables.
- [ ] Create a pending order before payment initialization.
- [ ] Initialize transactions server-side.
- [ ] Verify payments server-side.
- [ ] Add Paystack webhook handling.
- [ ] Handle successful, failed, abandoned, and reversed payments.
- [ ] Test in Paystack test mode before enabling the button.

## 6. Meal image storage

- [x] Add meal image upload from the admin dashboard.
- [x] Store images in Supabase Storage.
- [x] Restrict upload/update/delete to active admins.
- [x] Add server-side image validation through the `upload-meal-image` Edge Function.
- [x] Add browser-side WebP compression and resizing before upload.
- [x] Clean up old images when a meal photo is replaced.
- [ ] Add a storage usage and backup plan.

## 7. Configuration and deployment

- [ ] Replace placeholder fallbacks with clear configuration errors.
- [ ] Confirm the production WhatsApp number is configured.
- [ ] Confirm APP_URL is an Edge Function secret.
- [ ] Confirm production Auth redirect URLs.
- [ ] Confirm production SMTP settings.
- [ ] Confirm no service-role, SMTP, or Paystack secret is in frontend variables.
- [ ] Run the production build successfully.
- [ ] Document frontend and Edge Function deployment.
- [x] Document rollback in `PRODUCTION_RECOVERY_PLAN.md`.
- [ ] Configure domain, HTTPS, and DNS.
- [ ] Confirm backups and database recovery with the Supabase project owner.

## 8. Testing and monitoring

- [ ] Add unit tests for totals, delivery fees, payment splits, and order validation.
- [ ] Test login, logout, invitations, reset links, and deactivated users.
- [ ] Test RLS for anonymous users and active admins.
- [ ] Test menu -> cart -> WhatsApp order -> admin queue -> payment confirmation -> delivered.
- [ ] Test duplicate clicks and network failures during order creation.
- [x] Add an error boundary for unexpected frontend crashes.
- [ ] Add structured Edge Function and order-creation logging.
- [ ] Configure Supabase Auth and Edge Function monitoring.
- [ ] Create a launch smoke-test checklist.

## 9. Post-launch customer accounts

- [ ] Add `customer_profiles` linked to Supabase Auth users.
- [ ] Add nullable `orders.customer_id` and populate it server-side.
- [ ] Add customer email/password signup and sign-in.
- [ ] Configure Google OAuth and production redirect URLs.
- [ ] Add a customer `/account` page for saved details and order history.
- [ ] Keep guest checkout working without authentication.
- [ ] Add secure guest-order lookup.
- [ ] Add customer-only RLS policies for linked orders and profiles.
- [ ] Test that customers cannot read another customer's orders.
- [ ] Preserve historical order contact/address snapshots after profile edits.

## Current blocker

Password reset is implemented, but testing is blocked by Supabase's built-in email rate limit. Configure custom SMTP before marking that item complete.
