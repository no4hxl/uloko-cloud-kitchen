import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { CartItem, FulfilmentType } from '@/types';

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
}

export interface CreateOrderResult {
  success: boolean;
  orderNumber: string;
  totalKobo: number;
  isDuplicate?: boolean;
}

export async function submitOrder(
  params: CreateOrderParams
): Promise<CreateOrderResult> {
  // Generate client-side idempotency key for this checkout attempt
  const idempotencyKey =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  // 1. If Supabase is connected, call the trusted create_order RPC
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

  // 2. Simulated Offline Mode (Standard Uloko non-sequential order number)
  await new Promise((res) => setTimeout(res, 600));

  const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const simulatedOrderNumber = `ULK-${todayStr}-${randomSuffix}`;

  return {
    success: true,
    orderNumber: simulatedOrderNumber,
    totalKobo: params.totalKobo,
  };
}
