/**
 * Order submission, kitchen dashboard fetching, status/payment updates,
 * and Supabase Realtime subscription service.
 */
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { CartItem, DeliveryFeePaymentMethod, FulfilmentType, OrderStatus, OrderSource, PaymentStatus } from '@/types';

/** Input payload for creating an order from customer checkout or manual kitchen entry. */
export interface CreateOrderParams {
  idempotencyKey?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fulfilmentType: FulfilmentType;
  deliveryAddress: string;
  deliveryNotes?: string;
  items: CartItem[];
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  deliveryFeePaymentMethod?: DeliveryFeePaymentMethod;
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
  customerEmail?: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  fulfilmentType: FulfilmentType;
  orderSource: OrderSource;
  paymentStatus: PaymentStatus;
  deliveryFeePaymentMethod: DeliveryFeePaymentMethod;
  status: OrderStatus;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  amountPaidKobo: number;
  amountDueKobo: number;
  adminNote?: string;
  createdAt: string;
  items: Array<{
    id: string;
    productName: string;
    unitPriceKobo: number;
    quantity: number;
  }>;
}

export interface FetchLiveOrdersOptions {
  page?: number;
  pageSize?: number;
  startDate?: string;
  endDate?: string;
}

export interface LiveOrdersPage {
  orders: LiveKitchenOrder[];
  total: number;
}

// Live orders are fetched directly from Supabase PostgreSQL
export const FALLBACK_KITCHEN_ORDERS: LiveKitchenOrder[] = [];

/**
 * Submit an order via Supabase RPC create_order (or offline simulation)
 */
export async function submitOrder(
  params: CreateOrderParams
): Promise<CreateOrderResult> {
  const idempotencyKey = params.idempotencyKey ||
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  if (isSupabaseConfigured && supabase) {
    try {
      const formattedItems = params.items.map((i) => ({
        productId: i.product.id,
        quantity: i.quantity,
      }));

      const { data, error } = await supabase.rpc('create_order_with_delivery_payment', {
        p_idempotency_key: idempotencyKey,
        p_customer_name: params.customerName.trim(),
        p_customer_phone: params.customerPhone.trim(),
        p_customer_email: params.customerEmail?.trim() || null,
        p_fulfilment_type: params.fulfilmentType,
        p_delivery_address: params.deliveryAddress.trim(),
        p_delivery_notes: params.deliveryNotes?.trim() || null,
        p_items: formattedItems,
        p_delivery_fee_payment_method: params.deliveryFeePaymentMethod || 'with_order',
        p_order_source: params.orderSource || 'website',
        p_payment_method: params.orderSource === 'whatsapp' ? 'bank_transfer' : 'cash',
      });

      if (error) {
        throw new Error(error.message);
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
 * Fetch all live orders for the kitchen operations dashboard strictly from Supabase
 */
export async function fetchLiveOrders(options: FetchLiveOrdersOptions = {}): Promise<LiveOrdersPage> {
  if (!isSupabaseConfigured || !supabase) {
    return { orders: [], total: 0 };
  }

  const page = Math.max(options.page || 1, 1);
  const pageSize = Math.min(Math.max(options.pageSize || 25, 1), 100);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    let query = supabase
      .from('orders')
      .select(`
        id,
        order_number,
        customer_name,
        customer_phone,
        customer_email,
        delivery_address,
        delivery_notes,
        fulfilment_type,
        order_source,
        payment_status,
        delivery_fee_payment_method,
        status,
        subtotal_kobo,
        delivery_fee_kobo,
        total_kobo,
        amount_paid_kobo,
        amount_due_kobo,
        admin_note,
        created_at,
        order_items (
          id,
          product_name_snapshot,
          unit_price_kobo,
          quantity
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (options.startDate) {
      query = query.gte('created_at', `${options.startDate}T00:00:00`);
    }
    if (options.endDate) {
      const end = new Date(`${options.endDate}T00:00:00`);
      end.setDate(end.getDate() + 1);
      query = query.lt('created_at', end.toISOString());
    }

    const { data, error, count } = await query;

    if (error || !data) {
      console.warn('Failed to query orders table from Supabase:', error?.message);
      return { orders: [], total: 0 };
    }

    const orders = data.map((o: any) => ({
      id: o.id,
      orderNumber: o.order_number,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      customerEmail: o.customer_email || undefined,
      deliveryAddress: o.delivery_address,
      deliveryNotes: o.delivery_notes || undefined,
      fulfilmentType: o.fulfilment_type as FulfilmentType,
      orderSource: o.order_source as OrderSource,
      paymentStatus: o.payment_status as PaymentStatus,
      deliveryFeePaymentMethod: o.delivery_fee_payment_method as DeliveryFeePaymentMethod,
      status: o.status as OrderStatus,
      subtotalKobo: o.subtotal_kobo,
      deliveryFeeKobo: o.delivery_fee_kobo,
      totalKobo: o.total_kobo,
      amountPaidKobo: o.amount_paid_kobo || 0,
      amountDueKobo: o.amount_due_kobo ?? o.total_kobo,
      adminNote: o.admin_note || undefined,
      createdAt: o.created_at,
      items: (o.order_items || []).map((it: any) => ({
        id: it.id,
        productName: it.product_name_snapshot,
        unitPriceKobo: it.unit_price_kobo,
        quantity: it.quantity,
      })),
    }));
    return { orders, total: count || 0 };
  } catch (err) {
    console.error('Fetch live orders error:', err);
    return { orders: [], total: 0 };
  }
}

/**
 * Advance an order to the next stage in PostgreSQL
 */
export async function updateOrderStatus(
  orderId: string,
  _fromStatus: OrderStatus,
  toStatus: OrderStatus,
  _staffId?: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    return true; // Local simulation
  }

  try {
    const { error } = await supabase.rpc('update_order_status_secure', {
      p_order_id: orderId,
      p_to_status: toStatus,
    });

    if (error) {
      console.error('Status update failed:', error.message);
      return false;
    }

    return true;
  } catch (err) {
    console.error('Update order status exception:', err);
    return false;
  }
}

/** Records a partial or full payment amount for an order via `mark_order_payment` RPC. */
export async function updateOrderPaymentStatus(
  orderId: string,
  amountPaidKobo: number,
  _staffId?: string
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return true;

  const { error } = await supabase.rpc('mark_order_payment', {
    p_order_id: orderId,
    p_amount_paid_kobo: amountPaidKobo,
  });

  if (error) {
    console.error('Payment status update failed:', error.message);
    return false;
  }

  return true;
}

/** Saves or clears internal kitchen/admin notes on an order. */
export async function updateOrderAdminNote(orderId: string, note: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return true;

  const { error } = await supabase
    .from('orders')
    .update({
      admin_note: note.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  if (error) {
    console.error('Admin note update failed:', error.message);
    return false;
  }

  return true;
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
