# Uloko Production Readiness Plan

## Approved production decisions

- Customer checkout remains guest-friendly; customers do not need an account to browse, add meals, or place a WhatsApp order.
- Anonymous order creation will use server-side rate limiting, validation, and idempotency protection. Requiring accounts is not being used as an abuse-control substitute.
- Delivery fees are currently confirmed by the kitchen on WhatsApp. The cart must not present a guessed delivery charge as final pricing.
- The future Paystack phase will add address-based delivery pricing and server-side payment verification.
- Admin users will be managed through protected server-side admin-user operations, with invitation, activation, and deactivation status visible in the admin panel.

The current implementation milestone is the mobile-deployable guest ordering flow. The items below remain the hardening and launch backlog.

## Post-launch customer accounts roadmap

Customer accounts are optional. Guest checkout remains available throughout this feature track.

1. Add `customer_profiles` linked to `auth.users`.
2. Add nullable `orders.customer_id`, populated from `auth.uid()` inside the trusted order-creation RPC.
3. Add customer email/password signup and sign-in.
4. Configure Google OAuth and production redirect URLs.
5. Add a `/account` page for saved contact details and order history.
6. Add secure guest-order lookup using order reference plus verification, without exposing orders by ID alone.
7. Add RLS tests proving customers can read only their own linked orders while active admins can read all orders.

Historical orders and guest orders must remain valid. Customer profile edits must not change the address or phone snapshot stored on an existing order.

This checklist is the source of truth for production hardening. Complete one item at a time, test it, then mark it `[x]`. The current access model is simple: every active admin has the same access. Role-based permissions are deferred until the business grows.

## Phase 1 — Admin authentication

- [x] Remove public admin signup from the login screen.
- [x] Make Supabase Auth sessions, not local storage, the source of truth for admin access.
- [x] Deny access when an authenticated user has no active `staff_profiles` record.
- [x] Remove automatic owner/admin profile creation during login.
- [x] Add secure admin invitations through a Supabase Edge Function.
- [ ] Add password reset and email verification handling.
- [ ] Decide and implement who is allowed to send admin invitations.

## Phase 2 — Single-access admin model

- [ ] Simplify database policies to one active-admin permission model.
- [ ] Remove self-service staff profile creation from public/authenticated clients.
- [ ] Confirm all active admins can manage menus, orders, payments, settings, and images.
- [ ] Keep role fields only as future-compatible data, not as current permissions.

## Phase 3 — Order and payment integrity

- [ ] Pass `order_source` directly into the secure order-creation function.
- [ ] Confirm WhatsApp orders are stored as `whatsapp` orders.
- [ ] Add accurate partial-payment states.
- [ ] Store payment confirmation admin, time, and optional transfer reference.
- [ ] Validate status transitions and payment actions server-side.

## Phase 4 — Admin operations

- [ ] Add realtime incoming-order updates.
- [ ] Add order pagination for older orders.
- [ ] Add server-side order search and date filtering.
- [ ] Add a complete order history view.
- [ ] Add clear payment and delivery status indicators.
- [ ] Add a protected invited-admin list with pending, active, and deactivated states.
- [x] Document rollback and the proposed data-retention policy.

## Phase 5 — Storage, testing, and launch

- [ ] Restrict meal-image storage to active admins.
- [ ] Add image replacement cleanup and upload hardening.
- [ ] Add automated tests for authentication and order creation.
- [ ] Test Supabase RLS with logged-out, active-admin, and deactivated-admin users.
- [ ] Test WhatsApp orders, partial payments, and admin status changes end to end.
- [x] Document delivery-fee confirmation on WhatsApp as the interim pricing model.
- [ ] Add production build and deployment checks.
- [ ] Create a launch checklist and rollback procedure.

## Handoff notes

- Current work item: remove public admin signup.
- Do not start the next unchecked item until the current item is tested and confirmed.
- Record test results and any required Supabase SQL directly below the relevant item.

### Completed: Remove public admin signup

- Removed the Create Admin mode and registration form from the admin login page.
- Verified with `npx tsc --noEmit`.
- Verified no registration controls remain in `AdminLoginPage.tsx`.

### Completed: Supabase session source of truth

- Supabase-configured sessions now start without a cached local admin profile.
- The app requires a current Supabase session and an active staff profile.
- Session loss and logout clear the local cached profile and admin access.
- Verified with `npx tsc --noEmit` and `git diff --check`.

### Completed: Require an approved staff profile

- Authenticated users without a `staff_profiles` record are signed out and denied.
- Automatic owner profile creation during login was removed.
- Verified with `npx tsc --noEmit` and `git diff --check`.

### In progress: Secure admin invitations

- Added the `invite-admin` Supabase Edge Function source.
- Added an active-admin-only invitation form to the dashboard.
- Added frontend invocation through `supabase.functions.invoke`.
- Added an invitation-sent confirmation dialog.
- Added the invited-user password setup screen at `/admin/login?setup=1`.
- Updated the invitation redirect to open password setup mode.
- Frontend validation passes with `npx tsc --noEmit`.
- Completed after deploying, testing the invitation email, setting a password, and confirming dashboard access.

### In progress: Password reset and email verification

- Added a **Forgot password?** flow that sends a Supabase reset email.
- Added a reset-password screen at `/admin/login?reset=1`.
- Added password confirmation validation.
- Unverified Supabase users are rejected at sign-in.
- Frontend validation passes with `npx tsc --noEmit`.
- Still required: test the reset email and confirm an unverified account cannot sign in.
