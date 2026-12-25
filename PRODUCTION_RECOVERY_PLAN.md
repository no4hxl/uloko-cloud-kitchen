# Uloko Production Recovery Plan

## Purpose

This document defines how to recover the storefront, Edge Functions, and Supabase database after a bad deployment or data incident.

## Recommended retention policy

Recommended initial policy: retain customer order information for **365 days** after order creation, then remove or anonymize direct customer identifiers while preserving aggregate operational records where needed.

This period must be approved by the business before automation is enabled. Do not run an automatic deletion job until the retention period, legal requirements, and export process are confirmed.

## Before every production database change

1. Export or confirm a current Supabase backup.
2. Record the migration filename and intended effect.
3. Run the migration in the Supabase SQL Editor.
4. Confirm the result in the launch test tracker.
5. Keep the previous frontend deployment available in Vercel.

## Frontend rollback

1. Open Vercel → **Deployments**.
2. Select the last known-good deployment.
3. Use **Promote to Production**.
4. Verify the storefront, `/admin/login`, and WhatsApp handoff.

Frontend rollback does not reverse database migrations. Database changes must be handled with a forward repair migration or a documented backup restore.

## Edge Function rollback

1. Keep the previous function source or deployment commit identified.
2. Redeploy the previous known-good function version with the Supabase CLI.
3. Confirm function secrets, especially `APP_URL`, remain unchanged.
4. Review Edge Function logs for failed requests.

## Database incident recovery

1. Stop further schema changes.
2. Preserve relevant logs and the incident timestamp.
3. Confirm whether the issue is data corruption, an RLS regression, or an application bug.
4. Prefer a forward SQL repair migration.
5. Restore from backup only when a forward repair is unsafe or impossible.
6. Re-run RLS and order-creation checks before reopening traffic.

## Required launch evidence

- Vercel deployment URL and deployment ID.
- Supabase migration names applied.
- Edge Function deployment names and timestamps.
- Backup timestamp.
- Test tracker results.
- Rollback owner and contact.
