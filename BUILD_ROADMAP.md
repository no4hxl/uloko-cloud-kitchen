# Uloko Restaurant System — Build Roadmap

## Purpose

This document turns the two supplied project documents into an actionable, beginner-friendly build plan that can be given to another AI assistant.

It distinguishes between:

- **Project requirements:** what the application should do.
- **Design instructions:** how the application should look and be organised.
- **AI handoff instructions:** how an AI assistant should help build it.
- **Open decisions:** information that must not be invented.

## Source documents reviewed

1. `design.MD` — Uloko cloud-kitchen product specification and visual/UI rules.
2. `RestaurantHub_Project_Handoff_README.md` — broader product brief, proposed stack, business rules, database direction, security requirements, testing strategy, and sprint plan.

## Important product decision to confirm

The documents are not perfectly aligned:

| Topic | `design.MD` | Handoff README |
|---|---|---|
| Business model | Delivery-only cloud kitchen | Existing restaurant |
| Fulfilment | Delivery-focused | Delivery and pickup |
| Ordering | Website ordering | Website plus WhatsApp handoff |
| Operations | Kitchen/dispatch dashboard | Multi-role admin system |
| Status language | New → Cooking → Out for Delivery → Delivered | Pending → Confirmed → Preparing → Ready → Completed/Cancelled |

**Recommended working decision:** use Uloko as the delivery-first brand and build the README’s safer data, security, and order-processing foundation. Start with delivery in the first usable version; keep pickup and WhatsApp as planned MVP capabilities unless the owner explicitly removes them. Before production launch, confirm the real business model, order statuses, delivery zones, and staff responsibilities.

Do not invent the restaurant’s menu, prices, address, phone number, opening hours, staff, or policies. Use clearly marked placeholders until those details are supplied.

## Target MVP

### Customer storefront

- Responsive home/storefront page.
- Menu categories and product cards.
- Product availability and images.
- Search and category filtering where practical.
- Dish customisation only where the real menu requires it.
- Cart with quantity controls, removal, and persisted state.
- Guest checkout; no customer account required.
- Delivery-zone selection, delivery address, and instructions.
- Pickup option if confirmed as part of the final business model.
- Cash payment information.
- Trusted order creation and confirmation page.
- WhatsApp prefilled-message handoff; clearly explain that the customer must press Send.
- About, services, and contact content where needed.

### Kitchen/business manager

- Staff login.
- Role-aware access control.
- KPI summary: active orders, today’s revenue, and average preparation time.
- Order queue and order detail view.
- Valid order-status progression.
- Payment-status recording for cash orders.
- Manual entry for WhatsApp/offline orders, marked with their source.
- Product/category management.
- Quick in-stock/sold-out control.
- Staff management and restaurant settings restricted to authorised roles.
- Audit trail for important order-status changes.

### Explicitly out of scope unless approved later

- Card or bank-transfer payment gateway.
- Customer accounts and order-history portal.
- Automated WhatsApp Business API integration.
- SMS notifications.
- Loyalty programme.
- Advanced inventory management.
- Driver assignment, live tracking, and route optimisation.
- Multiple restaurant branches.
- Complex analytics.

## Recommended technology direction

The handoff README proposes the following stack. Treat it as a recommendation, not an irreversible commitment:

- React + TypeScript + Vite
- Tailwind CSS
- React Router
- React Hook Form + Zod
- React Context and hooks for cart/lightweight client state
- Supabase PostgreSQL, Auth, and Storage
- PostgreSQL Row Level Security (RLS)
- Vitest + React Testing Library
- Playwright
- ESLint + Prettier
- Git + GitHub
- Candidate frontend hosting: Cloudflare Pages

Keep the project at a ₦0-cost target where possible. Verify current free-tier limits before deployment. Never expose a Supabase service-role key in browser code.

## Phase 0 — Decide the product baseline

**Goal:** remove ambiguity without blocking safe development.

### Tasks

1. Confirm whether Uloko is delivery-only or also supports pickup.
2. Confirm the final order-status vocabulary and map customer-facing labels to internal statuses if necessary.
3. Confirm the currency; NGN/kobo is only a working assumption.
4. Confirm delivery zones, fees, minimum order amount, and estimated times.
5. Confirm who can confirm orders, prepare them, mark them ready, dispatch them, and record cash payments.
6. List the real menu, categories, prices, images, and availability rules.
7. Record restaurant contact details, opening hours, policies, and branding assets.

### Deliverables

- One-page product decision record.
- Placeholder content list showing what is still unknown.
- Initial user flows for customer ordering and staff processing.

### Gate

Do not proceed to production data until real business information has been confirmed. Placeholder data is acceptable for development.

## Phase 1 — Technical design package

**Goal:** design the data and security boundaries before writing the full application.

### Tasks

1. Create an ERD for categories, products, staff profiles, orders, order items, order-status history, restaurant settings, business services, and delivery zones.
2. Finalise PostgreSQL columns, types, nullability, constraints, indexes, timestamps, and foreign-key behaviour.
3. Decide how order numbers are generated without exposing sequential database IDs.
4. Define order, payment, fulfilment, and order-source types.
5. Define the trusted order-creation operation: recheck prices and availability, calculate totals, insert order and items transactionally, and prevent duplicate submissions with an idempotency key.
6. Design RLS policies for public menu data and each staff role.
7. Define valid order-status transitions and audit logging.
8. Create mobile-first wireframes for storefront, menu, product detail, cart, checkout, confirmation, orders, and product management.
9. Write the initial test plan.

### Deliverables

- ERD.
- Version-controlled SQL migrations.
- RLS policy plan.
- Trusted-operation/API notes.
- Wireframes.
- Test-case checklist.

### Gate

The browser must never be the authority for prices, totals, permissions, or order validity.

## Phase 2 — Project foundation

**Goal:** create a clean, runnable project.

### Tasks

- Initialise the React/TypeScript/Vite application.
- Configure Tailwind, ESLint, Prettier, and path conventions.
- Add React Router and a basic public/admin route split.
- Create `.env.example`; keep real secrets out of Git.
- Create the feature-oriented structure from the handoff README.
- Add a basic CI check for type checking, linting, formatting, and tests.
- Set up Git and make the first meaningful commit.

### Deliverable

A blank but navigable application that another developer can install and run from the README.

## Phase 3 — Design system and public shell

**Goal:** implement the visual language before building every page.

### Design rules from `design.MD`

- Warm earthy minimalism with generous whitespace.
- Use the supplied palette as CSS variables/tokens.
- Use an editorial serif for headings and a geometric sans-serif for UI/body text.
- Use rounded corners around 12–16px and subtle 1px borders.
- Avoid dense sidebars, promotional popups, and multi-row customer headers.
- Build mobile layouts first, then tablet and desktop enhancements.

### Tasks

- Create colour, typography, spacing, border, and status tokens.
- Create the Uloko logo placeholder/component; replace it with the final SVG when supplied.
- Build shared navigation, buttons, inputs, cards, badges, modals/drawers, loading states, empty states, and error states.
- Build the responsive customer navbar, including zone selector and cart indicator.

## Phase 4 — Public storefront and menu

**Goal:** allow a customer to browse real or seeded menu data.

### Tasks

- Build home, menu, product detail, about, services, and contact routes as required.
- Load only active categories and available products.
- Add search and category filters.
- Build the 3-column desktop / 1-column mobile menu grid.
- Add dish image, title, description, price, availability, and add control.
- Add customisation only after the data model and menu require it.
- Handle loading, empty, unavailable, and error states.

### Verification

- An unavailable product cannot be added.
- Public queries expose only data intended for customers.
- Layout works with long names, missing images, and narrow screens.

## Phase 5 — Cart and fulfilment selection

**Goal:** create a reliable cart before accepting orders.

### Tasks

- Add and remove products.
- Increase/decrease quantities and reject invalid quantities.
- Persist the cart appropriately for the browser session.
- Calculate display subtotals from current cart data.
- Build the slide-out cart drawer.
- Add delivery-zone selection and fee display.
- Add delivery/pickup selection if confirmed.
- Add address and instructions only when delivery is selected.
- Add accessible keyboard and focus behaviour for the drawer.

### Verification

- Cart totals update after every change.
- Refreshing the page does not unexpectedly lose the cart.
- Pickup does not require an address; delivery does.
- Sold-out products cannot be newly added.

## Phase 6 — Checkout and order creation

**Goal:** create valid website orders safely.

### Tasks

- Build guest checkout with name and phone validation.
- Display cash-payment instructions.
- Validate delivery details and fulfilment choice.
- Recheck product prices and availability on the trusted side.
- Calculate subtotal, delivery fee, and total from trusted data.
- Insert the order and order items atomically.
- Store product name and price snapshots on order items.
- Add idempotency/duplicate-submission protection.
- Show a clear confirmation page with the order number and next steps.
- Generate a separate WhatsApp prefilled message from the cart; do not claim that opening the link creates an order.

### Verification

- Browser-supplied totals and prices cannot change the authoritative order.
- Repeated checkout submission does not create duplicate orders.
- Failed orders do not leave partial order records.
- WhatsApp handoff is clearly distinguished from website order placement.

## Phase 7 — Authentication and staff access

**Goal:** secure the operations area.

### Tasks

- Add Supabase staff authentication.
- Create staff profiles linked to Auth users.
- Implement Owner, Manager, Kitchen Staff, Order Staff, and Menu Manager roles only if the final workflow needs all of them.
- Define and enforce least-privilege permissions with RLS and trusted server-side operations.
- Protect admin routes as a usability layer, but never treat route guards as the security boundary.
- Ensure deactivated staff lose access.
- Prevent users from changing their own role or granting privileged roles.

### Verification

- Unauthenticated users cannot access admin data.
- Each role can perform only authorised actions.
- RLS tests cover public access and every staff role.

## Phase 8 — Kitchen/business manager

**Goal:** let staff process orders and keep availability current.

### Tasks

- Build KPI cards for active orders, today’s revenue, and average prep time.
- Build order list/kanban and order detail pages.
- Use the agreed status model; if the UI says “Cooking” or “Out for Delivery,” map those labels deliberately to internal statuses.
- Enforce valid transitions in trusted logic.
- Record status history and the staff member who made the change.
- Add payment-status recording independently from order status.
- Add manual WhatsApp/offline order entry with source recorded.
- Build product/category management.
- Build the quick in-stock/sold-out toggle and ensure it affects the storefront.
- Restrict staff management and settings to authorised roles.

### Verification

- Invalid transitions are rejected.
- Historical order snapshots remain unchanged after product edits.
- Archived products disappear from the public menu without breaking old orders.
- Sensitive customer details are shown only to roles that need them.

## Phase 9 — Quality, accessibility, and deployment

**Goal:** make the system trustworthy enough for a controlled launch.

### Testing

- Unit-test price, quantity, cart, totals, status-transition, and WhatsApp-message logic.
- Component-test visible customer and staff behaviour with React Testing Library.
- End-to-end test menu → cart → checkout → confirmation.
- End-to-end test staff login → order update → stock toggle.
- Test RLS and database constraints locally where practical.

### Hardening checklist

- Keyboard navigation, labels, focus states, semantic HTML, and contrast.
- Responsive checks at mobile, tablet, and desktop widths.
- Loading, empty, success, and error states.
- Image compression and sensible image dimensions.
- Safe error messages that do not leak secrets or private data.
- Backup/export approach and awareness of free-tier limits.
- Production environment variables configured safely.
- Final README with setup, migrations, testing, deployment, and rollback notes.

### Launch gate

Run a controlled test with sample orders before using live business data. Confirm that staff understand the order workflow and cash-recording process.

## Suggested one-week sprint sequence

This follows the handoff README while adding the missing decision and design gates:

1. **Sprint 0:** business decisions, flows, ERD, wireframes, and scope lock.
2. **Sprint 1:** project foundation, tooling, routing, Git, and environment setup.
3. **Sprint 2:** design system, public shell, home, about, services, and contact.
4. **Sprint 3:** database-backed categories, products, menu, filtering, and availability.
5. **Sprint 4:** cart drawer, quantity logic, persistence, delivery zones, and totals.
6. **Sprint 5:** checkout, trusted order creation, confirmation, cash, and WhatsApp handoff.
7. **Sprint 6:** authentication, staff profiles, roles, protected admin routes, and RLS.
8. **Sprint 7:** order operations, status history, manual WhatsApp orders, stock management, and product/category administration.
9. **Sprint 8:** tests, accessibility, security review, performance, deployment, documentation, and controlled launch.

## Definition of done

A feature is done only when:

- Its expected behaviour is understood and documented.
- Loading, empty, success, and error states are handled where relevant.
- Inputs are validated.
- Authorisation and data security have been considered.
- Relevant tests pass.
- The UI works on mobile and desktop.
- The developer understands the code and can explain it.
- The change has a focused Git commit.

## Git and AI collaboration rules

- Keep `main` stable; use focused feature branches when useful.
- Use small commits such as `feat: add menu category filtering`.
- Never commit `.env` files, real credentials, build artefacts, or dependency folders.
- Ask an AI assistant for one milestone or feature at a time.
- For every AI-generated change, require: files changed, how to run it, how to test it, security implications, and the next small task.
- Review and understand generated code before committing it.
- Do not ask the AI to generate the entire application in one response.

## Recommended first build task

Create the technical design package before generating the full codebase:

1. Draft the ERD.
2. Propose the final PostgreSQL schema.
3. Define the role/permission matrix.
4. Explain the RLS strategy.
5. Define the trusted order-creation operation and status transitions.
6. Produce mobile-first wireframes.
7. Turn those decisions into version-controlled SQL migrations.

## Prompt to give another AI assistant

> Read `BUILD_ROADMAP.md` as the current build plan, and read the original project documents only as supporting context. Treat the open decisions as unresolved; do not invent business details. Work incrementally and beginner-friendly. Start with the technical design package: ERD, proposed PostgreSQL schema, role/permission matrix, RLS strategy, trusted order-creation operation, and status transitions. Explain each decision, identify assumptions, and stop after that design milestone for review. Do not generate the entire codebase yet.

