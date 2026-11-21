# RestaurantHub --- Project Handoff for AI-Assisted Development

> **Purpose:** This README is the working project brief and handoff
> context for another AI assistant. It contains the product decisions,
> technical direction, architecture, implementation plan, and
> outstanding questions for RestaurantHub.
>
> **Exclusion:** The separate Software Requirements Specification (SRS)
> is intentionally not included in this file.

------------------------------------------------------------------------

## 1. Project overview

**RestaurantHub** is a full-stack website for an existing restaurant.
Customers should be able to discover the restaurant, browse its menu,
build an order, and place an order either through the website or
WhatsApp. The restaurant's staff should be able to manage menu items and
process website orders through a secure administration area.

The project is also a learning project. The developer is a beginner
progressing toward junior-level software engineering competence. The
implementation should therefore follow professional software engineering
practices while explaining the reasoning behind technical decisions.

### Primary goals

-   Build a functional, responsive restaurant website.
-   Support customer ordering through the website and WhatsApp.
-   Support both delivery and pickup.
-   Give authorised staff a secure admin area for managing orders and
    menu content.
-   Keep the initial build at a **₦0-cost target**, using free tiers and
    local development tools where possible.
-   Produce a maintainable, testable project that can be presented in a
    developer portfolio.
-   Teach the developer the concepts and implementation decisions rather
    than simply generating a large code dump.

A zero-cost target is an objective, not a guarantee. Hosting providers
and free-tier limits can change. The project should avoid paid services
and paid features unless the developer explicitly approves them.

------------------------------------------------------------------------

## 2. Confirmed product decisions

These decisions have already been supplied by the project owner. Do not
ask the owner to repeat them.

  Area                          Decision
  ----------------------------- -------------------------------
  Business                      An existing restaurant
  Ordering channels             Website and WhatsApp
  Fulfilment                    Delivery and pickup
  Payment                       Cash
  Administrators                Multiple staff administrators
  Initial cost target           ₦0
  Additional business details   Not supplied yet

### Important implementation implications

1.  **Website orders:** Persist orders in the database and make them
    visible in the admin dashboard.
2.  **WhatsApp orders:** In the MVP, generate a prefilled WhatsApp
    message from the customer's cart and open WhatsApp using a `wa.me`
    link. The customer must press Send.
3.  **WhatsApp limitation:** A normal `wa.me` link does not
    automatically send a message or insert the order into the website
    database. WhatsApp-originated orders will not automatically appear
    in the admin dashboard. Staff can manually enter those orders in the
    dashboard, with their source recorded as `whatsapp`.
4.  **Payments:** Cash only in the MVP. Keep payment status separate
    from order status.
5.  **Multiple administrators:** Use role-based access control (RBAC).
    Enforce permissions in database policies and trusted server-side
    operations, not only by hiding buttons in the UI.
6.  **Customer accounts:** Do not require customers to register. Use
    guest checkout.
7.  **Initial business model:** One restaurant / one business.
8.  **Currency:** The project owner is in Nigeria, so NGN and kobo are a
    reasonable working assumption. Confirm the restaurant's actual
    currency before hardcoding it. Prefer storing monetary amounts as
    integer minor units (kobo for NGN).

------------------------------------------------------------------------

## 3. Proposed technology stack

The following is the proposed stack, not an irreversible commitment.
Keep the architecture as simple as possible while meeting the product
requirements.

  -----------------------------------------------------------------------
  Concern                 Proposed technology     Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                React                   Component-based user
                                                  interface

  Language                TypeScript              Static typing and safer
                                                  refactoring

  Build tooling           Vite                    Local development and
                                                  production builds

  Styling                 Tailwind CSS            Responsive styling and
                                                  design consistency

  Routing                 React Router            Public and admin page
                                                  navigation

  Forms                   React Hook Form + Zod   Form state, validation,
                                                  and typed schemas

  Client state            React Context and hooks Cart and lightweight
                                                  shared UI state

  Backend / database      Supabase                PostgreSQL database and
                                                  backend services

  Authentication          Supabase Auth           Staff login

  File storage            Supabase Storage        Menu and service images

  Database security       PostgreSQL Row Level    Enforce access rules at
                          Security (RLS)          the data layer

  Unit/component tests    Vitest + React Testing  Test functions and
                          Library                 React components

  End-to-end tests        Playwright              Test complete customer
                                                  and staff workflows

  Version control         Git + GitHub            Source control and
                                                  portfolio

  Frontend hosting        Cloudflare Pages        Static frontend
                          (candidate)             deployment
  -----------------------------------------------------------------------

### Stack and cost cautions

-   Check current free-tier limits before deployment; free plans can
    change.
-   Do not expose a Supabase service-role key in browser code. The
    frontend should use only the public/publishable key, with RLS
    protecting data.
-   Local Supabase development may use the Supabase CLI and Docker.
    Confirm the machine can run Docker before choosing this workflow.
-   Keep secrets in environment variables. Commit an `.env.example`,
    never real credentials.
-   Do not introduce paid APIs or services without explicit approval.

------------------------------------------------------------------------

## 4. Product scope

### MVP features

#### Customer-facing website

-   Home page with restaurant information and calls to action.
-   Menu page with categories and product listings.
-   Product details, prices, availability, and images.
-   Search and category filtering if practical.
-   Shopping cart with quantity adjustment and item removal.
-   Guest checkout.
-   Delivery or pickup selection.
-   Delivery address and instructions when delivery is selected.
-   Cash payment information.
-   Order confirmation page for website orders.
-   WhatsApp order handoff using a prefilled cart message.
-   About, services, and contact pages.
-   Responsive layout for mobile, tablet, and desktop.

#### Admin area

-   Staff authentication.
-   Role-aware admin dashboard.
-   View and manage website orders.
-   Manually record orders received through WhatsApp or other offline
    channels.
-   Update order status.
-   Record cash payment status.
-   Create, edit, activate/deactivate, and archive menu products.
-   Manage categories.
-   Manage staff accounts and roles, restricted to authorised users.
-   Manage restaurant settings and public-facing business information.

### Explicitly out of scope for the MVP

Do not implement these unless the project owner later approves a scope
change:

-   Online card or bank-transfer payment gateway.
-   Customer accounts and customer order-history portal.
-   Automated WhatsApp message ingestion or WhatsApp Business API
    integration.
-   SMS notifications.
-   Loyalty or rewards programme.
-   Advanced inventory management.
-   Driver assignment, live driver tracking, or route optimisation.
-   Multiple restaurant branches.
-   Complex analytics and reporting.

------------------------------------------------------------------------

## 5. Roles and access control

Use role-based access control and the principle of least privilege.

Proposed roles:

  -----------------------------------------------------------------------
  Role                                Intended access
  ----------------------------------- -----------------------------------
  Owner                               Full access, including staff
                                      management, role changes, and
                                      restaurant settings

  Manager                             Operational management of orders
                                      and menu; cannot manage owner
                                      privileges or assign privileged
                                      roles

  Kitchen Staff                       View relevant orders and update
                                      preparation/ready stages

  Order Staff                         View, confirm, cancel, and update
                                      orders; record payment

  Menu Manager                        Create and edit menu products and
                                      categories; archive only where
                                      authorised
  -----------------------------------------------------------------------

The exact permission matrix should be reviewed before implementation.

### Security requirements

-   Authentication is required for admin routes and admin data.
-   Every protected database operation must be authorised by RLS or a
    trusted backend operation.
-   Never rely on frontend route guards or hidden UI controls as the
    security boundary.
-   A user must not be able to grant themselves a higher role.
-   Staff management and role changes should be limited to the Owner
    role.
-   Deactivated staff accounts must lose access.
-   Record important order status changes and who made them.
-   Avoid exposing customer phone numbers and delivery addresses to
    roles that do not need them.

------------------------------------------------------------------------

## 6. Ordering workflow and business rules

### Website order flow

1.  Customer browses the menu.
2.  Customer adds products to the cart.
3.  Customer adjusts quantities or removes items.
4.  Customer proceeds to checkout.
5.  Customer supplies name and phone number.
6.  Customer chooses delivery or pickup.
7.  If delivery is selected, collect the delivery address and any
    relevant instructions.
8.  The application validates the order and rechecks current product
    availability and prices.
9.  A trusted database operation calculates totals and creates the order
    and its items.
10. Customer sees an order confirmation.
11. Staff process the order in the admin dashboard.

### WhatsApp order flow

1.  Customer browses the menu and builds a cart.
2.  Customer chooses the WhatsApp ordering option.
3.  The application builds a readable message containing the selected
    items, quantities, and relevant fulfilment details.
4.  The application opens a WhatsApp `wa.me` link with the message
    prefilled.
5.  The customer reviews and manually sends the message.
6.  Staff receive the message in WhatsApp and manually create/record the
    order in the admin dashboard if it needs to be tracked there.

**Do not claim that the WhatsApp link automatically sends the message or
synchronises the order with the database.** That requires a separate
WhatsApp Business API/webhook integration, which is outside the MVP.

### Order status model

Proposed TypeScript union:

``` ts
type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";
```

Proposed transition flow:

``` text
Pending -> Confirmed -> Preparing -> Ready -> Completed
    |           |           |        |
    +-----------+-----------+--------+-> Cancelled
```

More precisely: - `pending` can move to `confirmed` or `cancelled`. -
`confirmed` can move to `preparing` or `cancelled`. - `preparing` can
move to `ready` or `cancelled`. - `ready` can move to `completed` or
`cancelled`. - `completed` and `cancelled` are terminal states.

Enforce valid transitions in trusted application/database logic, not
only in the UI.

### Payment model

``` ts
type PaymentStatus = "unpaid" | "paid";
type PaymentMethod = "cash";
```

Payment status is independent of order status. For example, an order may
be `completed` while payment recording still needs to be reconciled,
depending on the restaurant's process. Confirm the actual cash
collection workflow with the restaurant.

### Order source

``` ts
type OrderSource = "website" | "whatsapp";
```

If staff manually enter orders from WhatsApp, record the source as
`whatsapp`.

### Data integrity rules

-   Calculate all prices and totals using trusted data, not values
    submitted by the browser.
-   Recheck product availability and current prices during checkout.
-   Create an order and all its order items transactionally, so partial
    orders are not left behind.
-   Use an idempotency key or equivalent duplicate-submission
    protection.
-   Store monetary values as integer minor units, not floating-point
    values.
-   Store an order-item snapshot of the product name and unit price so
    historical orders remain accurate after menu changes.
-   Archive products referenced by previous orders rather than deleting
    them and breaking order history.
-   Validate quantities and reject invalid, zero, negative, or
    unreasonable values.

------------------------------------------------------------------------

## 7. Proposed database design

The following is a preliminary table list. It is a starting point for
the ERD and SQL migrations, not a final schema. Review constraints,
indexes, nullability, foreign keys, and RLS policies before
implementation.

### `categories`

  Column          Purpose
  --------------- ------------------------------------------
  `id`            Primary key
  `name`          Category name
  `slug`          URL-friendly unique identifier
  `description`   Optional category description
  `is_active`     Whether the category is publicly visible
  `created_at`    Creation timestamp

### `products`

  -----------------------------------------------------------------------
  Column                              Purpose
  ----------------------------------- -----------------------------------
  `id`                                Primary key

  `category_id`                       Foreign key to `categories`

  `name`                              Product name

  `slug`                              URL-friendly identifier

  `description`                       Product description

  `price_kobo`                        Price in integer kobo, subject to
                                      currency confirmation

  `image_url`                         Stored image location

  `is_available`                      Whether customers can order the
                                      product

  `created_at`                        Creation timestamp

  `updated_at`                        Last update timestamp
  -----------------------------------------------------------------------

### `admin_profiles`

  Column         Purpose
  -------------- ------------------------------------------------------
  `id`           Same identifier as the linked Supabase Auth user
  `full_name`    Staff display name
  `role`         Assigned staff role
  `is_active`    Whether the staff member may access the admin system
  `created_at`   Creation timestamp

### `orders`

  Column                    Purpose
  ------------------------- ---------------------------------------
  `id`                      Primary key
  `order_number`            Human-readable unique order reference
  `customer_name`           Customer name
  `customer_phone`          Customer contact number
  `fulfilment_type`         Delivery or pickup
  `delivery_address`        Required for delivery; otherwise null
  `delivery_instructions`   Optional instructions
  `order_source`            Website or WhatsApp
  `subtotal_kobo`           Subtotal in minor currency units
  `delivery_fee_kobo`       Delivery fee in minor currency units
  `total_kobo`              Final total in minor currency units
  `payment_method`          Cash in the MVP
  `payment_status`          Unpaid or paid
  `order_status`            Current workflow status
  `created_at`              Creation timestamp
  `updated_at`              Last update timestamp

### `order_items`

  -----------------------------------------------------------------------
  Column                              Purpose
  ----------------------------------- -----------------------------------
  `id`                                Primary key

  `order_id`                          Foreign key to `orders`

  `product_id`                        Reference to product, with deletion
                                      behaviour chosen carefully

  `product_name_snapshot`             Name at the time of ordering

  `unit_price_kobo`                   Unit price at the time of ordering

  `quantity`                          Number ordered

  `line_total_kobo`                   Unit price multiplied by quantity
  -----------------------------------------------------------------------

### `order_status_history`

  Column              Purpose
  ------------------- --------------------------------
  `id`                Primary key
  `order_id`          Related order
  `previous_status`   Status before the change
  `new_status`        Status after the change
  `changed_by`        Staff user who made the change
  `reason`            Optional reason or note
  `created_at`        Change timestamp

### `restaurant_settings`

Potential fields:

-   `id`
-   `restaurant_name`
-   `description`
-   `chef_name`
-   `chef_bio`
-   `phone`
-   `whatsapp_number`
-   `email`
-   `address`
-   `opening_hours`
-   `social_links`

### `business_services`

Potential fields:

-   `id`
-   `name`
-   `description`
-   `image_url`
-   `is_active`
-   `display_order`

### `delivery_zones`

Potential fields:

-   `id`
-   `name`
-   `delivery_fee_kobo`
-   `estimated_delivery_minutes`
-   `is_active`

### Relationships to model in the ERD

-   One category can have many products.
-   One order can have many order items.
-   One product can appear in many order items.
-   One order can have many status-history records.
-   One staff profile corresponds to one Supabase Auth user.
-   Delivery-zone rules may be associated with delivery orders once the
    restaurant's delivery policy is confirmed.

------------------------------------------------------------------------

## 8. Proposed routes

### Public routes

``` text
/
 /menu
 /menu/:slug
 /cart
 /checkout
 /order-confirmation/:id
 /about
 /services
 /contact
```

### Admin routes

``` text
/admin/login
/admin/dashboard
/admin/orders
/admin/orders/:id
/admin/products
/admin/categories
/admin/staff
/admin/settings
```

Admin route access must be checked using the authenticated user's role.
Database security must independently enforce the same access rules.

------------------------------------------------------------------------

## 9. Proposed frontend project structure

A feature-oriented structure is preferred so related code stays
together.

``` text
src/
  app/
    App.tsx
    router.tsx
    providers.tsx

  components/
    ui/
    layout/
    menu/

  features/
    cart/
    products/
    orders/
    authentication/
    administration/

  pages/
    public/
    admin/

  lib/
    supabase.ts
    validations/

  types/
  utils/

  main.tsx
```

Suggested responsibilities:

-   `app/`: application setup, routing, and providers.
-   `components/ui/`: reusable low-level interface components.
-   `components/layout/`: shared page layouts, navigation, and footer.
-   `features/`: domain-specific components, hooks, services, and types.
-   `pages/`: route-level page composition.
-   `lib/`: external client setup and shared infrastructure.
-   `types/`: shared domain types when they are genuinely shared.
-   `utils/`: small pure helper functions.

Avoid creating abstractions prematurely. Refactor when repetition or
complexity makes the abstraction worthwhile.

------------------------------------------------------------------------

## 10. Development methodology and milestones

Use lightweight Agile/Scrum practices with one-week iterations. Each
milestone should produce a working, testable increment. The developer
should understand and review each change before moving on.

  -----------------------------------------------------------------------
  Sprint                  Focus                   Expected outcome
  ----------------------- ----------------------- -----------------------
  Sprint 0                Requirements and design Confirm business
                                                  details, user flows,
                                                  ERD, wireframes, and
                                                  technical decisions

  Sprint 1                Project foundation      React + TypeScript +
                                                  Vite setup, linting,
                                                  formatting, routing,
                                                  Git repository

  Sprint 2                Public website          Shared layout,
                                                  homepage, about,
                                                  services, and contact
                                                  pages

  Sprint 3                Menu                    Categories, products,
                                                  menu display, product
                                                  details, and
                                                  availability

  Sprint 4                Cart                    Add/remove/update
                                                  items, cart
                                                  persistence, totals

  Sprint 5                Checkout                Guest checkout,
                                                  fulfilment selection,
                                                  server/database order
                                                  creation, confirmation

  Sprint 6                Authentication and      Supabase Auth, staff
                          staff                   profiles, role model,
                                                  protected admin access

  Sprint 7                Admin and order         Dashboard, order
                          operations              list/detail, status
                                                  changes,
                                                  product/category
                                                  management

  Sprint 8                Hardening and           Automated tests,
                          deployment              security review,
                                                  accessibility,
                                                  performance,
                                                  deployment,
                                                  documentation
  -----------------------------------------------------------------------

### Definition of done for each feature

A feature is not complete merely because it renders.

-   Requirements and expected behaviour are understood.
-   Loading, empty, success, and error states are handled where
    applicable.
-   Input is validated.
-   Authorisation and data security are considered.
-   Relevant tests are written and pass.
-   The UI is usable on mobile and desktop.
-   The code is reviewed and understood by the developer.
-   Changes are committed to Git with a meaningful commit message.

### Suggested Git workflow

-   Use a `main` branch for stable work.
-   Create focused feature branches where useful, such as
    `feature/menu-page` or `feature/cart`.
-   Make small commits that represent coherent changes.
-   Do not commit secrets, build artefacts, or dependency folders.
-   Use descriptive commit messages, for example:
    `feat: add menu category filtering`.
-   Keep the README and setup instructions updated as the project
    evolves.

------------------------------------------------------------------------

## 11. Testing and quality strategy

### Tools

-   **Vitest:** unit tests for utility functions and domain logic.
-   **React Testing Library:** component tests that focus on
    user-visible behaviour.
-   **Playwright:** end-to-end tests for customer and admin journeys.
-   **Supabase local development:** test database schema and RLS
    policies locally where practical.
-   **ESLint:** catch common code-quality and correctness issues.
-   **Prettier:** consistent formatting.

### Important test scenarios

#### Customer flow

-   Menu products and categories load.
-   Unavailable products cannot be ordered.
-   Cart quantity changes update totals correctly.
-   Removing an item updates the cart.
-   Invalid checkout input is rejected.
-   Delivery requires an address.
-   Pickup does not require a delivery address.
-   The order total is recalculated from trusted product prices.
-   Repeated submission does not create duplicate orders.
-   Successful website orders are saved and confirmed.
-   WhatsApp message content accurately reflects the cart and fulfilment
    choice.
-   WhatsApp handoff is clearly described as requiring the customer to
    send the message.

#### Admin flow

-   Unauthenticated users cannot access admin data.
-   Each role can perform only authorised actions.
-   Staff cannot promote themselves or other users to privileged roles.
-   Inactive staff cannot access the admin area.
-   Valid order status transitions succeed.
-   Invalid status transitions are rejected.
-   Payment status changes are recorded correctly.
-   Product changes do not rewrite historical order-item snapshots.
-   Archived products do not appear as orderable menu items.

#### Database and security

-   RLS policies are tested for each role.
-   Public users can read only the public menu/settings data they need.
-   Public users cannot read all customer orders or staff profiles.
-   Order creation cannot trust browser-supplied totals or prices.
-   Order creation is atomic.
-   Foreign-key and check constraints protect data integrity.

------------------------------------------------------------------------

## 12. Non-functional quality targets

These are initial engineering targets to validate, not guarantees.

-   **Performance:** aim for Largest Contentful Paint (LCP) of 2.5
    seconds or less at the 75th percentile when real-user field data is
    available.
-   **Responsive design:** support common mobile, tablet, and desktop
    widths.
-   **Accessibility:** work toward WCAG 2.2 AA, including keyboard
    access, labels, contrast, focus states, and semantic HTML.
-   **Security:** apply least privilege, RLS, secure secret handling,
    input validation, and safe error handling.
-   **Maintainability:** use clear naming, small components,
    feature-oriented organisation, and documented domain rules.
-   **Data integrity:** use database constraints, transactions, and
    historical snapshots where appropriate.
-   **Auditability:** record important order status changes and the
    staff member responsible.
-   **Reliability:** understand free-tier limits and establish a
    practical backup/export approach before relying on the system for
    live business operations.

------------------------------------------------------------------------

## 13. Key project risks and mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Restaurant menu or prices are       Obtain and confirm the real menu
  inaccurate                          before loading production data

  Unauthorised staff access           Enforce RBAC with database RLS and
                                      trusted operations

  Duplicate orders from repeated      Add idempotency protection and
  clicks or retries                   disable duplicate submissions in
                                      the UI

  Product price or availability       Revalidate from the database at
  changes during checkout             order creation

  Customer opens WhatsApp but does    Explain the handoff clearly; do not
  not send the message                treat opening WhatsApp as a placed
                                      order

  WhatsApp orders are absent from the Provide a manual order-entry
  dashboard                           workflow for staff

  Large or unoptimised menu images    Resize/compress images and use
                                      appropriate image formats

  Free-tier quotas are exceeded       Monitor usage and keep a deployment
                                      fallback plan

  Data loss or accidental edits       Establish backups/exports and audit
                                      important operations

  Staff are assigned excessive        Use least privilege and restrict
  permissions                         role administration

  Business details are missing        Use clearly marked placeholders
                                      during development; do not invent
                                      real business information
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 14. Business information still required

The following information has not yet been supplied. Use placeholders
during development and ask for details only when they become necessary.

-   Restaurant name and branding.
-   Logo, brand colours, and preferred visual direction.
-   Actual menu, descriptions, categories, and prices.
-   Currency confirmation.
-   Restaurant address and service location.
-   Phone number and WhatsApp number.
-   Email and social media links, if any.
-   Opening hours and rules for orders outside opening hours.
-   Delivery areas, fees, and any minimum order amount.
-   Pickup instructions.
-   Expected preparation times.
-   Chef name and biography, if these should appear publicly.
-   Business services to feature on the website.
-   Staff list and which staff member should receive each role.
-   Who confirms orders, who prepares them, who marks them ready, and
    who records cash payments.
-   Cancellation and refund policy, even though online payments are out
    of scope.

Do not fabricate these details. Make them configurable where practical.

------------------------------------------------------------------------

## 15. Next technical design deliverables

Before building the full application, complete these design tasks in
order:

1.  **Confirm the restaurant identity and business rules.** Keep unknown
    details as placeholders rather than blocking all development.
2.  **Create an entity-relationship diagram (ERD).** Show tables,
    primary keys, foreign keys, and cardinality.
3.  **Finalise the PostgreSQL schema.** Define types, nullability,
    constraints, indexes, foreign-key deletion behaviour, and
    timestamps.
4.  **Write SQL migrations.** Keep schema changes version-controlled and
    repeatable.
5.  **Design RLS policies.** Define public, customer/guest, and each
    staff role's access.
6.  **Specify trusted database operations.** In particular,
    transactional order creation, price calculation, idempotency, order
    status transitions, and staff role administration.
7.  **Define frontend wireframes.** Start with mobile layouts for home,
    menu, product detail, cart, checkout, confirmation, admin orders,
    and product management.
8.  **Define shared UI components and design tokens.** Establish
    spacing, typography, colour, buttons, form fields, cards, and
    navigation.
9.  **Write a test plan.** Map important user stories and security rules
    to automated tests.
10. **Implement incrementally.** Build one feature, test it, explain it,
    and commit it before starting the next.

### Important database/API design notes

-   Prefer a database function or trusted server-side operation for
    order creation so the client cannot set authoritative prices or
    totals.
-   Use a transaction to insert the order and all order items together.
-   Consider an idempotency token unique per checkout attempt.
-   Use database constraints for positive quantities, non-negative
    prices, valid fulfilment types, and valid statuses.
-   Use indexes for common queries such as order status/date, order
    number, product slug, category, and foreign keys.
-   Be deliberate about RLS recursion and role lookup. Avoid policies
    that accidentally depend on querying the same protected table in a
    way that causes recursion.
-   Treat staff role changes as privileged operations. Do not allow
    users to update their own role field.
-   Ensure the public menu query exposes only active categories and
    available products.
-   Decide how order numbers are generated so they are unique and do not
    expose sequential internal database IDs.

------------------------------------------------------------------------

## 16. Instructions for the next AI assistant

Use this README as the current project handoff context.

1.  Do not ask the project owner to repeat decisions listed in Section
    2.
2.  Do not recreate or include the separate SRS unless the owner
    explicitly asks for it.
3.  Treat the technology stack as proposed and explain any recommended
    change before making it.
4.  Keep the ₦0-cost target in mind. Verify current pricing/free-tier
    limits before recommending a service that may incur costs.
5.  Do not invent the restaurant's name, menu, prices, address, phone
    number, opening hours, staff, or policies.
6.  Explain technical concepts in beginner-friendly language, including
    why a decision is being made and what alternatives exist.
7.  Work incrementally. Avoid dumping an entire application in one
    response.
8.  Provide commands with the correct working directory and explain what
    each command does.
9.  When providing code, explain where each file belongs and how the
    pieces connect.
10. Include validation, error handling, security, accessibility, and
    tests as part of implementation---not as last-minute extras.
11. Do not put Supabase service-role secrets in frontend code.
12. Treat RLS and trusted database operations as essential security
    boundaries.
13. Distinguish clearly between website orders and WhatsApp handoffs. A
    prefilled WhatsApp link does not prove that an order was sent or
    automatically create a database record.
14. Ask only the most useful clarification when a missing business
    detail blocks the next concrete task. Otherwise, proceed with safe
    placeholders.
15. At each milestone, summarise what was built, how to run it, how to
    test it, and what should be committed to Git.

### Recommended immediate next task

Start with the technical design package: create the ERD, propose the
final PostgreSQL schema, and explain the RLS strategy. Do this in a
staged, beginner-friendly way. Do not start generating the entire
codebase yet.

------------------------------------------------------------------------

## 17. Working principles

-   Build for correctness before complexity.
-   Prefer simple, explicit solutions over unnecessary abstractions.
-   Keep business rules out of presentation components.
-   Validate data at the boundary and enforce critical invariants in the
    database.
-   Treat the browser as an untrusted client.
-   Make loading, empty, error, and success states visible.
-   Preserve historical order data.
-   Test permissions as carefully as features.
-   Keep the project understandable to the developer who will maintain
    it.
