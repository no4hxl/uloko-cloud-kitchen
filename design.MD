# PROJECT SPECIFICATION: ULOKO (Cloud Kitchen & Food Ordering Platform)

## 1. SYSTEM OVERVIEW
Build a responsive web application for **Uloko**, a delivery-only food ordering service and cloud kitchen management system (no physical dine-in restaurant). The app requires two distinct views accessible via a clean mode switcher or role-based route:
1. **Customer Storefront:** Simplified food ordering experience with delivery zone selection, category filtering, dish customization, and a slide-out cart drawer.
2. **Kitchen & Business Manager:** Lightweight operations dashboard for tracking live incoming orders, updating dispatch statuses, and toggling menu stock availability.

## 2. VISUAL DESIGN SYSTEM ("Earthy Organic Minimalism")
- **Aesthetic:** Warm, uncluttered, high-contrast, editorial minimalism with generous whitespace, rounded corners (`12px`–`16px`), and subtle `1px` borders instead of heavy drop shadows.
- **Color Palette (Strict Hex Codes):**
  - `--bg-primary`: `#DED9C8` (Warm Stone Cream — main page background)
  - `--bg-surface`: `#F5F3EC` (Crisp Alabaster — cards, modals, cart drawer)
  - `--bg-elevated`: `#EBE7DA` (Soft Oat — category pills, secondary containers, hover states)
  - `--text-primary`: `#102412` (Deep Forest Pine — headings, primary buttons, body copy)
  - `--text-secondary`: `#4A5746` (Muted Moss — descriptions, metadata, labels)
  - `--accent-primary`: `#586B3B` (Earthy Olive Leaf — active badges, secondary icons, highlights)
  - `--border-subtle`: `#C5C0AC` (Warm Sage Taupe — 1px structural dividers and card outlines)
  - `--status-success`: `#2E6F40` (Delivered / In-Stock)
  - `--status-warning`: `#B87333` (Cooking / Prep in progress)
- **Typography:**
  - **Headings:** High-contrast Editorial Serif (e.g., `Playfair Display` or `Fraunces`), bold/semibold, tight letter-spacing.
  - **UI, Body & Prices:** Clean Geometric Sans-Serif (e.g., `Plus Jakarta Sans` or `Inter`), with `tabular-nums` enabled for prices, timers, and order counts.
- **Brand Mark:** Minimalist vertical botanical grain stalk framed inside concentric U-shaped arches in `#102412` and `#586B3B`.

## 3. UI ARCHITECTURE & LAYOUT RULES
- **Keep it Simple:** Avoid multi-row headers, promotional popups, or dense sidebars on the customer page.
- **Customer View Structure:**
  1. **Sticky Top Navbar (`64px` height):** Left: Uloko SVG Logo + Brand Name. Center: Delivery Zone dropdown selector (e.g., Wuse II, Maitama, Gwarinpa, Kubwa) + Live Prep Time badge (`25–35 mins`). Right: View Switcher (`Storefront` | `Kitchen Manager`) + Cart Button with live item badge.
  2. **Compact Hero Section:** Single-column or 60/40 split banner on `#EBE7DA` with a bold serif headline, short subtitle emphasizing fresh cloud-kitchen dispatch, and a quick search bar.
  3. **Sticky Category Filter Bar:** Horizontal scrollable pill tabs (`All Dishes`, `Signature Rice`, `Grills & Proteins`, `Soups & Swallows`, `Sides & Drinks`).
  4. **Menu Grid:** Clean 3-column desktop / 1-column mobile grid of dish cards (`#F5F3EC` background, `1px solid #C5C0AC`). Each card displays: Dish photo (`4:3` aspect ratio), Dish Title, 1-line ingredient summary, Price (`₦`), and an interactive `+ Add` button that transforms into a `- 1 +` quantity stepper once added.
  5. **Slide-Out Cart Drawer:** Fixed right overlay (`400px` width) showing selected items, quantity steppers, delivery address input, delivery fee calculation, subtotal, and a full-width `#102412` "Place Delivery Order" CTA button.
- **Kitchen Manager View Structure:**
  1. **Top KPI Strip (3 Cards):** `Active Orders`, `Today's Revenue (₦)`, and `Avg Prep Time`.
  2. **Live Order Dispatch Queue:** Clean list/kanban of incoming orders showing Order ID, Customer Zone, Itemized list, Timestamp, and a single-click status progression button (`New` -> `Cooking` -> `Out for Delivery` -> `Delivered`).
  3. **Quick Stock Toggle Panel:** Simple list of menu items with an `In Stock` / `Sold Out` switch that immediately updates the customer storefront state.