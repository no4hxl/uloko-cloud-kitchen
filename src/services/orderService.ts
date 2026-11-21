import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { CartItem, FulfilmentType, OrderStatus, OrderSource } from '@/types';

export interface CreateOrderParams {
  customerName: string;
  customerPhone: string;
  fulfilmentType: FulfilmentType;
  deliveryAddress: string;
  deliveryNotes?: string;
  items: CartItem[];
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  orderSource?: OrderSource;
}

export interface CreateOrderResult {
  success: boolean;
  orderNumber: string;
  totalKobo: number;
  isDuplicate?: boolean;
}

export interface LiveKitchenOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  fulfilmentType: FulfilmentType;
  orderSource: OrderSource;
  status: OrderStatus;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    unitPriceKobo: number;
    quantity: number;
  }>;
}

export const FALLBACK_KITCHEN_ORDERS: LiveKitchenOrder[] = [
  {
    id: 'ord-101',
    orderNumber: 'ULK-20261121-8942',
    customerName: 'Chiamaka Eze',
    customerPhone: '08031234567',
    deliveryAddress: '14 Adetokunbo Ademola Crescent',
    fulfilmentType: 'delivery',
    orderSource: 'website',
    status: 'new',
    subtotalKobo: 520000 + 140000,
    deliveryFeeKobo: 100000,
    totalKobo: 760000,
    createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    items: [
      { id: 'item-1', productName: 'Firewood Smoked Goat Jollof', unitPriceKobo: 520000, quantity: 1 },
      { id: 'item-2', productName: 'Cold-Pressed Hibiscus Zobo', unitPriceKobo: 140000, quantity: 1 },
    ],
  },
  {
    id: 'ord-102',
    orderNumber: 'ULK-20261121-8939',
    customerName: 'Tunde Bakare',
    customerPhone: '08129876543',
    deliveryAddress: 'Block B, Silverbird Galleria Way',
    fulfilmentType: 'delivery',
    orderSource: 'website',
    status: 'cooking',
    subtotalKobo: 960000 + 120000,
    deliveryFeeKobo: 100000,
    totalKobo: 1180000,
    createdAt: new Date(Date.now() - 16 * 60 * 1000).toISOString(),
    items: [
      { id: 'item-3', productName: 'Artisanal Native Village Rice', unitPriceKobo: 480000, quantity: 2 },
      { id: 'item-4', productName: 'Caramelized Sweet Dodo', unitPriceKobo: 120000, quantity: 1 },
    ],
  },
  {
    id: 'ord-103',
    orderNumber: 'ULK-20261121-8935',
    customerName: 'Amina Bello',
    customerPhone: '09087654321',
    deliveryAddress: 'Uloko Central Kitchen Hub (Pickup)',
    fulfilmentType: 'pickup',
    orderSource: 'whatsapp',
    status: 'ready_for_dispatch',
    subtotalKobo: 650000,
    deliveryFeeKobo: 0,
    totalKobo: 650000,
    createdAt: new Date(Date.now() - 28 * 60 * 1000).toISOString(),
    items: [
      { id: 'item-5', productName: 'Wood-Fired Suya Spiced Ram Ribs', unitPriceKobo: 650000, quantity: 1 },
    ],
  },
  {
    id: 'ord-104',
    orderNumber: 'ULK-20261121-8930',
    customerName: 'Emeka Nwosu',
    customerPhone: '07055443322',
    deliveryAddress: '7 Alex Ekwueme Way',
    fulfilmentType: 'delivery',
    orderSource: 'phone',
    status: 'out_for_delivery',
    subtotalKobo: 580000,
    deliveryFeeKobo: 100000,
    totalKobo: 680000,
    createdAt: new Date(Date.now() - 38 * 60 * 1000).toISOString(),
    items: [
      { id: 'item-6', productName: 'Slow-Simmered Oha Soup & Pounded Yam', unitPriceKobo: 580000, quantity: 1 },
    ],
  },
];

/**
 * Submit an order via Supabase RPC create_order (or offline simulation)
 */
export async function submitOrder(
  params: CreateOrderParams
): Promise<CreateOrderResult> {
  const idempotencyKey =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  if (isSupabaseConfigured && supabase) {
    try {
      const formattedItems = params.items.map((i) => ({
        productId: i.product.id,
        quantity: i.quantity,
      }));

      const { data, error } = await supabase.rpc('create_order', {
        p_idempotency_key: idempotencyKey,
        p_customer_name: params.customerName.trim(),
        p_customer_phone: params.customerPhone.trim(),
        p_fulfilment_type: params.fulfilmentType,
        p_delivery_address: params.deliveryAddress.trim(),
        p_delivery_notes: params.deliveryNotes?.trim() || null,
        p_items: formattedItems,
      });

      if (error) {
        throw new Error(error.message);
      }

      // If this was manually logged from WhatsApp or Phone, update the source
      if (params.orderSource && params.orderSource !== 'website') {
        await supabase
          .from('orders')
          .update({ order_source: params.orderSource })
          .eq('id', data.order_id);
      }

      return {
        success: true,
        orderNumber: data.order_number,
        totalKobo: data.total_kobo,
        isDuplicate: data.is_duplicate,
      };
    } catch (rpcError: any) {
      console.error('Supabase RPC create_order failed:', rpcError);
      throw new Error(rpcError.message || 'Failed to place order in database.');
    }
  }

  // Simulated fallback
  await new Promise((res) => setTimeout(res, 500));
  const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const simulatedOrderNumber = `ULK-${todayStr}-${randomSuffix}`;

  return {
    success: true,
    orderNumber: simulatedOrderNumber,
    totalKobo: params.totalKobo,
  };
}

/**
 * Fetch all live orders for the kitchen operations dashboard
 */
export async function fetchLiveOrders(): Promise<LiveKitchenOrder[]> {
  if (!isSupabaseConfigured || !supabase) {
    return FALLBACK_KITCHEN_ORDERS;
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id,
        order_number,
        customer_name,
        customer_phone,
        delivery_address,
        delivery_notes,
        fulfilment_type,
        order_source,
        status,
        subtotal_kobo,
        delivery_fee_kobo,
        total_kobo,
        created_at,
        order_items (
          id,
          product_name_snapshot,
          unit_price_kobo,
          quantity
        )
      `)
      .order('created_at', { ascending: false });

    if (error || !data) {
      console.warn('Failed to query orders table from Supabase:', error?.message);
      return FALLBACK_KITCHEN_ORDERS;
    }

    return data.map((o: any) => ({
      id: o.id,
      orderNumber: o.order_number,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      deliveryAddress: o.delivery_address,
      deliveryNotes: o.delivery_notes || undefined,
      fulfilmentType: o.fulfilment_type as FulfilmentType,
      orderSource: o.order_source as OrderSource,
      status: o.status as OrderStatus,
      subtotalKobo: o.subtotal_kobo,
      deliveryFeeKobo: o.delivery_fee_kobo,
      totalKobo: o.total_kobo,
      createdAt: o.created_at,
      items: (o.order_items || []).map((it: any) => ({
        id: it.id,
        productName: it.product_name_snapshot,
        unitPriceKobo: it.unit_price_kobo,
        quantity: it.quantity,
      })),
    }));
  } catch (err) {
    console.error('Fetch live orders error:', err);
    return FALLBACK_KITCHEN_ORDERS;
  }
}

/**
 * Advance an order to the next stage in PostgreSQL
 */
export async function updateOrderStatus(
  orderId: string,
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
  staffId?: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    return true; // Local simulation
  }

  try {
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        status: toStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId);

    if (updateError) {
      console.error('Status update failed:', updateError.message);
      return false;
    }

    // Insert audit history entry
    await supabase.from('order_status_history').insert({
      order_id: orderId,
      from_status: fromStatus,
      to_status: toStatus,
      changed_by_staff_id: staffId || null,
      notes: `Status advanced from ${fromStatus} to ${toStatus} via Kitchen Manager`,
    });

    return true;
  } catch (err) {
    console.error('Update order status exception:', err);
    return false;
  }
}

/**
 * Setup Realtime WebSocket channel for incoming orders
 */
export function subscribeToOrders(onUpdate: (payload?: any) => void): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const client = supabase;
  const channel = client
    .channel('realtime_orders_kitchen')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'orders' },
      (payload) => {
        onUpdate(payload);
      }
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}
