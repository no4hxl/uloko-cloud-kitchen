-- ==============================================================================
-- ULOKO CLOUD KITCHEN — PRODUCTION DATABASE SCHEMA MIGRATION
-- Migration: 001_initial_schema.sql
-- Compatible: Supabase PostgreSQL (Free Tier Target: ₦0)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. ENUM & CONSTRAINT TYPES (Via CHECK constraints for clean Supabase portability)
-- Order Status: 'new', 'cooking', 'ready_for_dispatch', 'out_for_delivery', 'delivered', 'cancelled'
-- Payment Status: 'pending', 'collected', 'refunded', 'failed'
-- Fulfilment Type: 'delivery', 'pickup'
-- Order Source: 'website', 'whatsapp', 'phone'
-- Staff Roles: 'owner', 'manager', 'kitchen_staff', 'order_staff'

-- ------------------------------------------------------------------------------
-- 3. CATEGORIES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 4. PRODUCTS TABLE (Dishes)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    price_kobo INT NOT NULL CHECK (price_kobo >= 0),
    image_url TEXT NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT true,  -- Instant stock toggle
    is_archived BOOLEAN NOT NULL DEFAULT false,  -- Soft delete preservation
    tags TEXT[] DEFAULT '{}',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active_available ON public.products(is_available, is_archived);

-- ------------------------------------------------------------------------------
-- 5. STAFF PROFILES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'kitchen_staff' CHECK (role IN ('owner', 'manager', 'kitchen_staff', 'order_staff')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------------------
-- 6. ORDERS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT NOT NULL UNIQUE,          -- Format: ULK-YYYYMMDD-XXXX
    idempotency_key TEXT NOT NULL UNIQUE,      -- Prevents double order placement
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_notes TEXT,
    fulfilment_type TEXT NOT NULL DEFAULT 'delivery' CHECK (fulfilment_type IN ('delivery', 'pickup')),
    order_source TEXT NOT NULL DEFAULT 'website' CHECK (order_source IN ('website', 'whatsapp', 'phone')),
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'cooking', 'ready_for_dispatch', 'out_for_delivery', 'delivered', 'cancelled')),
    payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'collected', 'refunded', 'failed')),
    payment_method TEXT NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash')),
    subtotal_kobo INT NOT NULL CHECK (subtotal_kobo >= 0),
    delivery_fee_kobo INT NOT NULL DEFAULT 0 CHECK (delivery_fee_kobo >= 0),
    total_kobo INT NOT NULL CHECK (total_kobo >= 0),
    created_by_staff_id UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);

-- ------------------------------------------------------------------------------
-- 7. ORDER ITEMS TABLE (Immutable price & dish name snapshots)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
    product_name_snapshot TEXT NOT NULL,
    unit_price_kobo INT NOT NULL CHECK (unit_price_kobo >= 0),
    quantity INT NOT NULL CHECK (quantity > 0),
    subtotal_kobo INT NOT NULL CHECK (subtotal_kobo >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- ------------------------------------------------------------------------------
-- 8. ORDER STATUS HISTORY TABLE (Audit Trail)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    from_status TEXT,
    to_status TEXT NOT NULL,
    notes TEXT,
    changed_by_staff_id UUID REFERENCES public.staff_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history(order_id);

-- ------------------------------------------------------------------------------
-- 9. RESTAURANT SETTINGS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.restaurant_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_settings ENABLE ROW LEVEL SECURITY;

-- Security helper: Check if requesting user is active staff
CREATE OR REPLACE FUNCTION public.is_active_staff(required_role TEXT DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.staff_profiles
        WHERE id = auth.uid()
          AND is_active = true
          AND (required_role IS NULL OR role = required_role OR role = 'owner')
    );
$$;

-- Categories RLS
CREATE POLICY "Public can view active categories"
    ON public.categories FOR SELECT
    USING (is_active = true);

CREATE POLICY "Staff can manage categories"
    ON public.categories FOR ALL
    USING (public.is_active_staff('manager'));

-- Products RLS
CREATE POLICY "Public can view active unarchived dishes"
    ON public.products FOR SELECT
    USING (is_archived = false);

CREATE POLICY "Staff can view all dishes"
    ON public.products FOR SELECT
    USING (public.is_active_staff());

CREATE POLICY "Kitchen staff can update stock availability"
    ON public.products FOR UPDATE
    USING (public.is_active_staff())
    WITH CHECK (public.is_active_staff());

CREATE POLICY "Managers and owners can insert/delete dishes"
    ON public.products FOR ALL
    USING (public.is_active_staff('manager'));

-- Staff Profiles RLS
CREATE POLICY "Staff can view their own profile"
    ON public.staff_profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Owners can view and manage all staff profiles"
    ON public.staff_profiles FOR ALL
    USING (public.is_active_staff('owner'));

-- Orders & Items RLS
CREATE POLICY "Staff can view all orders"
    ON public.orders FOR SELECT
    USING (public.is_active_staff());

CREATE POLICY "Staff can update orders"
    ON public.orders FOR UPDATE
    USING (public.is_active_staff());

CREATE POLICY "Staff can view order items"
    ON public.order_items FOR SELECT
    USING (public.is_active_staff());

-- Status History RLS
CREATE POLICY "Staff can view order status history"
    ON public.order_status_history FOR SELECT
    USING (public.is_active_staff());

CREATE POLICY "Staff can record order status changes"
    ON public.order_status_history FOR INSERT
    WITH CHECK (public.is_active_staff());

-- Restaurant Settings RLS
CREATE POLICY "Public can view public settings"
    ON public.restaurant_settings FOR SELECT
    USING (true);

CREATE POLICY "Owners can manage settings"
    ON public.restaurant_settings FOR ALL
    USING (public.is_active_staff('owner'));

-- ==============================================================================
-- 11. TRUSTED SERVER-SIDE ORDER CREATION RPC (create_order)
-- ==============================================================================
-- Eliminates client price tampering. Validates stock and pricing transactionally.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.create_order(
    p_idempotency_key TEXT,
    p_customer_name TEXT,
    p_customer_phone TEXT,
    p_fulfilment_type TEXT,
    p_delivery_address TEXT,
    p_delivery_notes TEXT DEFAULT NULL,
    p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_existing_order public.orders%ROWTYPE;
    v_order_id UUID;
    v_order_number TEXT;
    v_subtotal_kobo INT := 0;
    v_delivery_fee_kobo INT := 0;
    v_total_kobo INT := 0;
    v_item JSONB;
    v_product_id UUID;
    v_quantity INT;
    v_product public.products%ROWTYPE;
    v_line_subtotal INT;
    v_random_suffix INT;
    v_date_str TEXT;
BEGIN
    -- 1. Idempotency Check: If already placed, return existing order safely
    SELECT * INTO v_existing_order
    FROM public.orders
    WHERE idempotency_key = p_idempotency_key;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'success', true,
            'is_duplicate', true,
            'order_id', v_existing_order.id,
            'order_number', v_existing_order.order_number,
            'total_kobo', v_existing_order.total_kobo
        );
    END IF;

    -- 2. Validate input parameters
    IF p_customer_name IS NULL OR length(trim(p_customer_name)) < 2 THEN
        RAISE EXCEPTION 'Customer name must be at least 2 characters.';
    END IF;

    IF p_customer_phone IS NULL OR length(trim(p_customer_phone)) < 10 THEN
        RAISE EXCEPTION 'A valid phone number is required.';
    END IF;

    IF p_fulfilment_type NOT IN ('delivery', 'pickup') THEN
        RAISE EXCEPTION 'Invalid fulfilment type. Must be delivery or pickup.';
    END IF;

    IF p_fulfilment_type = 'delivery' AND (p_delivery_address IS NULL OR length(trim(p_delivery_address)) < 5) THEN
        RAISE EXCEPTION 'Delivery address is required for doorstep delivery.';
    END IF;

    IF jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Order bag is empty.';
    END IF;

    -- 3. Calculate delivery fee: ₦1,000 (100000 kobo) for delivery, 0 for pickup
    IF p_fulfilment_type = 'delivery' THEN
        v_delivery_fee_kobo := 100000;
    ELSE
        v_delivery_fee_kobo := 0;
    END IF;

    -- 4. Generate unique opaque order number: ULK-YYYYMMDD-XXXX
    v_date_str := to_char(now(), 'YYYYMMDD');
    v_random_suffix := floor(1000 + random() * 9000)::INT;
    v_order_number := 'ULK-' || v_date_str || '-' || v_random_suffix::TEXT;

    -- 5. Calculate Subtotal from authoritative products table
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item->>'productId')::UUID;
        v_quantity := (v_item->>'quantity')::INT;

        IF v_quantity <= 0 THEN
            RAISE EXCEPTION 'Item quantity must be greater than zero.';
        END IF;

        -- Fetch authoritative product record
        SELECT * INTO v_product
        FROM public.products
        WHERE id = v_product_id AND is_archived = false;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Dish with ID % does not exist or has been removed.', v_product_id;
        END IF;

        IF NOT v_product.is_available THEN
            RAISE EXCEPTION 'Dish "%" is currently sold out.', v_product.name;
        END IF;

        v_line_subtotal := v_product.price_kobo * v_quantity;
        v_subtotal_kobo := v_subtotal_kobo + v_line_subtotal;
    END LOOP;

    v_total_kobo := v_subtotal_kobo + v_delivery_fee_kobo;

    -- 6. Insert Order Record
    INSERT INTO public.orders (
        order_number,
        idempotency_key,
        customer_name,
        customer_phone,
        delivery_address,
        delivery_notes,
        fulfilment_type,
        order_source,
        status,
        payment_status,
        payment_method,
        subtotal_kobo,
        delivery_fee_kobo,
        total_kobo
    ) VALUES (
        v_order_number,
        p_idempotency_key,
        trim(p_customer_name),
        trim(p_customer_phone),
        CASE WHEN p_fulfilment_type = 'delivery' THEN trim(p_delivery_address) ELSE 'Uloko Kitchen Hub (Pickup)' END,
        trim(p_delivery_notes),
        p_fulfilment_type,
        'website',
        'new',
        'pending',
        'cash',
        v_subtotal_kobo,
        v_delivery_fee_kobo,
        v_total_kobo
    )
    RETURNING id INTO v_order_id;

    -- 7. Insert Immutable Snapshotted Order Items
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item->>'productId')::UUID;
        v_quantity := (v_item->>'quantity')::INT;

        SELECT * INTO v_product FROM public.products WHERE id = v_product_id;

        INSERT INTO public.order_items (
            order_id,
            product_id,
            product_name_snapshot,
            unit_price_kobo,
            quantity,
            subtotal_kobo
        ) VALUES (
            v_order_id,
            v_product.id,
            v_product.name,
            v_product.price_kobo,
            v_quantity,
            v_product.price_kobo * v_quantity
        );
    END LOOP;

    -- 8. Record Initial Order Status History
    INSERT INTO public.order_status_history (
        order_id,
        from_status,
        to_status,
        notes
    ) VALUES (
        v_order_id,
        NULL,
        'new',
        'Order submitted by customer via website guest checkout'
    );

    RETURN jsonb_build_object(
        'success', true,
        'is_duplicate', false,
        'order_id', v_order_id,
        'order_number', v_order_number,
        'total_kobo', v_total_kobo
    );
END;
$$;

-- Grant execution of create_order to public anon role
GRANT EXECUTE ON FUNCTION public.create_order TO anon, authenticated;

-- ==============================================================================
-- 12. SEED INITIAL MENU DATA
-- ==============================================================================

DO $$
DECLARE
    cat_rice_id UUID := '11111111-1111-1111-1111-111111111101';
    cat_grills_id UUID := '11111111-1111-1111-1111-111111111102';
    cat_soups_id UUID := '11111111-1111-1111-1111-111111111103';
    cat_sides_id UUID := '11111111-1111-1111-1111-111111111104';
BEGIN
    -- Seed Categories
    INSERT INTO public.categories (id, name, slug, description, sort_order)
    VALUES
        (cat_rice_id, 'Signature Rice', 'signature-rice', 'Slow-cooked wood-fired rice and authentic native grains', 1),
        (cat_grills_id, 'Grills & Proteins', 'grills-proteins', 'Wood-charred suya meats, ram ribs and spiced whole fish', 2),
        (cat_soups_id, 'Soups & Swallows', 'soups-swallows', 'Rich traditional cocoyam and melon broths with pounded yam', 3),
        (cat_sides_id, 'Sides & Drinks', 'sides-drinks', 'Cold-pressed hibiscus brews and sweet fried plantain sides', 4)
    ON CONFLICT (slug) DO NOTHING;

    -- Seed Dishes
    INSERT INTO public.products (category_id, name, slug, description, price_kobo, image_url, is_available, tags, sort_order)
    VALUES
        (cat_rice_id, 'Firewood Smoked Goat Jollof', 'firewood-smoked-goat-jollof', 'Long-grain rice slow-cooked in rich charred red bell pepper reduction, scented with thyme, served with tender slow-roasted goat chunks.', 520000, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', true, ARRAY['Best Seller', 'Spicy'], 1),
        (cat_rice_id, 'Artisanal Native Village Rice', 'artisanal-native-village-rice', 'Traditional ofada brown rice tossed in bleached palm oil base, smoked dried prawns, shredded ponmo, and fresh scent leaf.', 480000, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80', true, ARRAY['Signature'], 2),
        (cat_grills_id, 'Wood-Fired Suya Spiced Ram Ribs', 'wood-fired-suya-ram-ribs', 'Marinated 12 hours in roasted kuli-kuli yaji pepper blend, charred over open wood embers with sweet red onions and cabbage ribbons.', 650000, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', true, ARRAY['Chef Pick'], 3),
        (cat_grills_id, 'Charred Catfish with Peppery Herbs', 'charred-catfish-peppery-herbs', 'Whole grilled fresh point & kill catfish smothered in habanero onion marinade, fresh garden lime, and roasted plantain batons.', 780000, 'https://images.unsplash.com/photo-1534939561126-855b8675edd7?auto=format&fit=crop&w=800&q=80', true, ARRAY['Special'], 4),
        (cat_soups_id, 'Slow-Simmered Oha Soup & Pounded Yam', 'oha-soup-pounded-yam', 'Thickened cocoyam broth with tender shredded oha leaves, smoked stockfish flakes, cow tripe, and silky warm pounded yam.', 580000, 'https://images.unsplash.com/photo-1547496502-affa22d38842?auto=format&fit=crop&w=800&q=80', true, '{}', 5),
        (cat_soups_id, 'Rich Seafood Okro Supreme', 'rich-seafood-okro-supreme', 'Crunchy diced okro cooked with king prawns, blue sea crab chunks, dried catfish, seasoned with uziza leaf pepper burst.', 720000, 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80', false, ARRAY['Sold Out Today'], 6),
        (cat_sides_id, 'Caramelized Sweet Dodo (Plantain)', 'caramelized-sweet-dodo', 'Ripe plantain discs fried to golden brown with crisp edges and a soft sweet center.', 120000, 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80', true, '{}', 7),
        (cat_sides_id, 'Cold-Pressed Hibiscus Zobo & Ginger (500ml)', 'cold-pressed-hibiscus-zobo', 'Artisanal organic dried hibiscus petals brewed with spicy ginger, pineapple reduction, and crushed cloves. Served chilled.', 140000, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80', true, ARRAY['Chilled'], 8)
    ON CONFLICT (slug) DO NOTHING;

    -- Seed Initial Restaurant Settings
    INSERT INTO public.restaurant_settings (key, value)
    VALUES
        ('delivery_fee_kobo', '100000'::jsonb),
        ('pickup_address', '{"address": "Uloko Central Cloud Kitchen Station, Plot 1084 Joseph Gomwalk Way, Abuja", "instructions": "Ring Kitchen Dispatch Bay 2 upon arrival"}'::jsonb),
        ('prep_time_minutes', '{"min": 25, "max": 35}'::jsonb)
    ON CONFLICT (key) DO NOTHING;
END $$;
