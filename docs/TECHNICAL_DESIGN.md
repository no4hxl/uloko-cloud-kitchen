# Uloko Cloud Kitchen — Technical Design Package & Product Baseline

> **Status:** Draft for Review (Phase 0 & Phase 1)  
> **Target Cost:** ₦0-cost architecture (Supabase Free Tier + Vite / Cloudflare Pages)

---

## 1. Product Baseline & Core Operational Decisions (Phase 0)

To eliminate ambiguity before building, the following baseline decisions align the requirements from `design.MD` and `RestaurantHub_Project_Handoff_README.md`:

| Area | Decision / Rule | Justification |
| :--- | :--- | :--- |
| **Business Model** | Delivery-first Cloud Kitchen | UI focuses primarily on fast delivery dispatch. Schema retains `fulfilment_type` (`delivery` / `pickup`) so pickup can be enabled without breaking changes. |
| **Currency Storage** | Nigerian Naira (NGN) stored as **integer minor units (kobo)** | Storing amounts as integers (e.g., ₦4,500 = `450000` kobo) eliminates floating-point rounding errors in financial transactions. Display formats with `₦` and decimal commas. |
| **Ordering Channels** | **1. Direct Website Order** (Cash on Delivery)<br>**2. WhatsApp Handoff** (`wa.me` prefilled cart) | Website orders save to database with status `new`. WhatsApp links open WhatsApp with an itemized message; staff can record these manually in the dashboard with source `whatsapp`. |
| **Customer Auth** | **Guest Checkout** | Frictionless experience; no mandatory signup or password needed to place a food order. Orders capture `customer_name`, `customer_phone`, and `delivery_address`. |
| **Order Numbering** | `ULK-YYYYMMDD-XXXX` (e.g., `ULK-20261121-8942`) | Human-readable, non-sequential, opaque, preventing competitors or scrapers from enumerating order volume. |
| **Payment Status** | Decoupled from Order Status | Cash on delivery orders start as `payment_status: 'pending'` and transition to `'collected'` upon rider cash handoff, independent of whether the food is cooking or delivered. |

---

## 2. Order Status State Machine

The operational lifecycle for orders maps customer-friendly labels to strict internal database states:

```mermaid
stateDiagram-v2
    [*] --> new: Website Order Created / Offline Logged
    new --> cooking: Kitchen Confirms & Starts Prep
    new --> cancelled: Cancelled (Out of stock / Invalid details)
    cooking --> ready_for_dispatch: Food Packed & Placed in Dispatch Station
    ready_for_dispatch --> out_for_delivery: Assigned to Rider / En Route
    ready_for_dispatch --> cancelled: Kitchen Failure / Order Abandoned
    out_for_delivery --> delivered: Cash Handed Over & Order Received
    out_for_delivery --> cancelled: Delivery Failed / Rejected
    delivered --> [*]
    cancelled --> [*]
```

### Status Translation Matrix
| Internal State (`status`) | Customer UI Label | Kitchen UI Action Button |
| :--- | :--- | :--- |
| `new` | Order Received | **"Start Cooking"** (Moves to `cooking`) |
| `cooking` | In the Kitchen (Cooking) | **"Pack & Ready"** (Moves to `ready_for_dispatch`) |
| `ready_for_dispatch` | Ready for Dispatch | **"Dispatch with Rider"** (Moves to `out_for_delivery`) |
| `out_for_delivery` | On the Way | **"Confirm Delivered"** (Moves to `delivered`) |
| `delivered` | Delivered | *Completed state* |
| `cancelled` | Cancelled | *Archived state* |

---

## 3. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    DELIVERY_ZONES ||--o{ ORDERS : "calculates fee for"
    CATEGORIES ||--o{ PRODUCTS : "groups"
    PRODUCTS ||--o{ ORDER_ITEMS : "snapshotted into"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ ORDER_STATUS_HISTORY : "tracks transitions"
    STAFF_PROFILES ||--o{ ORDER_STATUS_HISTORY : "recorded by"
    STAFF_PROFILES ||--o{ ORDERS : "manually entered by"

    DELIVERY_ZONES {
        uuid id PK
        text name "e.g. Wuse II, Maitama"
        integer fee_kobo "Flat delivery fee"
        integer estimated_min_minutes
        integer estimated_max_minutes
        boolean is_active
        integer sort_order
    }

    CATEGORIES {
        uuid id PK
        text name "e.g. Signature Rice, Grills"
        text slug UK
        text description
        integer sort_order
        boolean is_active
    }

    PRODUCTS {
        uuid id PK
        uuid category_id FK
        text name
        text slug UK
        text description
        integer price_kobo "Base price in kobo"
        text image_url
        boolean is_available "Quick stock toggle"
        boolean is_archived "Soft delete"
        integer sort_order
    }

    ORDERS {
        uuid id PK
        text order_number UK "ULK-YYYYMMDD-XXXX"
        text idempotency_key UK
        text customer_name
        text customer_phone
        text delivery_address
        uuid delivery_zone_id FK
        text delivery_notes
        text fulfilment_type "delivery | pickup"
        text order_source "website | whatsapp | phone"
        text status "new, cooking, out_for_delivery, delivered, cancelled"
        text payment_status "pending, collected, refunded, failed"
        text payment_method "cash"
        integer subtotal_kobo
        integer delivery_fee_kobo
        integer total_kobo
        uuid created_by_staff_id FK "Nullable (for offline manual orders)"
        timestamptz created_at
        timestamptz updated_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK "Nullable in case product deleted"
        text product_name_snapshot "Immutable product name"
        integer unit_price_kobo "Immutable unit price"
        integer quantity
        integer subtotal_kobo
    }

    ORDER_STATUS_HISTORY {
        uuid id PK
        uuid order_id FK
        text from_status
        text to_status
        text notes
        uuid changed_by_staff_id FK
        timestamptz created_at
    }

    STAFF_PROFILES {
        uuid id PK "Matches auth.users.id"
        text email
        text full_name
        text role "owner, manager, kitchen_staff, order_staff"
        boolean is_active
        timestamptz created_at
    }

    RESTAURANT_SETTINGS {
        text key PK
        jsonb value
        timestamptz updated_at
    }
```

---

## 4. PostgreSQL Schema & Data Integrity Rules

### 1. Pricing & Calculations Integrity
* **No Client Calculations Trusted:** When placing an order, the browser submits only `product_id` and `quantity`. A trusted PostgreSQL function or backend RPC fetches current `price_kobo` from `products`, verifies `is_available = true` and `is_archived = false`, calculates the true line totals, computes the delivery fee from `delivery_zones`, and inserts the records transactionally.
* **Immutable Snapshotting:** `ORDER_ITEMS` stores `product_name_snapshot` and `unit_price_kobo`. If a dish's menu price changes next month, historical order records and sales reports remain unaltered.

### 2. Idempotency Protection
* Every checkout attempt creates a unique client-side `idempotency_key` (UUID v4) stored in the order creation payload. If network jitter causes the user to click "Place Order" twice, the database constraint `UNIQUE(idempotency_key)` rejects duplicate processing.

---

## 5. Role-Based Access Control (RBAC) & Row Level Security (RLS)

All database operations are secured via PostgreSQL Row Level Security (RLS) linked to `auth.users` and `public.staff_profiles`.

### Permission Matrix
| Resource / Action | Public / Guest | Kitchen Staff | Order Staff | Manager / Owner |
| :--- | :---: | :---: | :---: | :---: |
| **Read Active Menu & Categories** | Yes | Yes | Yes | Yes |
| **Create / Edit Menu Items** | No | Toggle Stock only | No | Full Create / Edit / Archive |
| **Submit Online Order** | Yes (via RPC) | Yes | Yes | Yes |
| **View Live Orders** | No | Yes | Yes | Yes |
| **Update Order Status** | No | `cooking` / `ready` | Full dispatch progression | Full progression + Cancellation |
| **Record Cash Payment** | No | No | Yes (`collected`) | Yes |
| **Manage Staff & Roles** | No | No | No | Owner Only |

---

## 6. Mobile-First Wireframes & Layout Structure

### Storefront Layout (Earthy Organic Minimalism)
```
+--------------------------------------------------------------+
| [=] ULOKO [Stalk Mark]     [Zone: Wuse II v] [25-35m]   (Cart 2)|
+--------------------------------------------------------------+
|                                                              |
|  Freshly Crafted. Dispatched Warm.                           |
|  Slow-simmered jollof and artisanal wood-fired grills.       |
|  [ Search dishes or ingredients...                      ]   |
|                                                              |
+--------------------------------------------------------------+
| ( All ) [ Signature Rice ] [ Grills & Meat ] [ Soups ] [Drink]|
+--------------------------------------------------------------+
|                                                              |
|  +-----------------------+      +-----------------------+     |
|  | [ Image: 4:3 ]        |      | [ Image: 4:3 ]        |     |
|  | Smoked Goat Jollof    |      | Native Fried Rice     |     |
|  | Long grain, charred.. |      | Dried prawns, scent.. |     |
|  | ₦4,800     [- 1 +]    |      | ₦4,200       [+ Add]  |     |
|  +-----------------------+      +-----------------------+     |
+--------------------------------------------------------------+
```

### Slide-Out Cart Drawer (400px Right Overlay)
```
+----------------------------------------------------+
| Your Order (2 items)                           [X] |
+----------------------------------------------------+
| 1x Smoked Goat Jollof                      ₦4,800  |
|    [- 1 +]                                         |
| 1x Chilled Hibiscus Zobo (500ml)           ₦1,200  |
|    [- 1 +]                                         |
+----------------------------------------------------+
| Delivery Zone: [ Wuse II (₦1,000)                v]|
| Delivery Address: [ 14 Adetokunbo Ademola Cres   ] |
| Delivery Note: [ Gate buzzer 04, call upon arrival]|
+----------------------------------------------------+
| Subtotal:                                  ₦6,000  |
| Delivery Fee:                              ₦1,000  |
| Total:                                     ₦7,000  |
| Payment Method:                   Cash on Delivery |
+----------------------------------------------------+
| [  PLACE DELIVERY ORDER (₦7,000)                ]  |
| [  Order via WhatsApp Handoff                   ]  |
+----------------------------------------------------+
```

### Kitchen & Dispatch Manager View
```
+--------------------------------------------------------------+
| ULOKO OPS   [Active: 5]  [Today: ₦142,500]  [Avg Prep: 22m]   |
+--------------------------------------------------------------+
| [New (2)]          | [Cooking (2)]       | [Out for Deliv (1)]|
+--------------------+---------------------+--------------------+
| #ULK-8942   12m ago| #ULK-8939    24m ago| #ULK-8935    40m   |
| Maitama (₦7,000)   | Wuse II (₦12,400)   | Gwarinpa (₦5,200)  |
| - 1x Goat Jollof   | - 2x Native Rice    | - 1x Suya Platter  |
| - 1x Zobo          | - 1x Grilled Fish   | Rider: Ibrahim     |
| [Start Cooking ->] | [Pack & Ready ->]   | [Confirm Delivered]|
+--------------------------------------------------------------+
```
