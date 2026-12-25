/**
 * Restaurant configuration service.
 * Reads runtime settings (such as delivery fee) from the `restaurant_settings` table.
 */
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

// Delivery pricing is confirmed by the kitchen on WhatsApp until address-based
// pricing is introduced with the Paystack phase.
export const DEFAULT_DELIVERY_FEE_KOBO = 0;

/** Fetches `delivery_fee_kobo` from `restaurant_settings`, falling back to `DEFAULT_DELIVERY_FEE_KOBO`. */
export async function fetchDeliveryFeeKobo(): Promise<number> {
  if (!isSupabaseConfigured || !supabase) return DEFAULT_DELIVERY_FEE_KOBO;

  const { data, error } = await supabase
    .from('restaurant_settings')
    .select('value')
    .eq('key', 'delivery_fee_kobo')
    .maybeSingle();

  if (error || !data) return DEFAULT_DELIVERY_FEE_KOBO;

  const value = typeof data.value === 'number' ? data.value : Number(data.value);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_DELIVERY_FEE_KOBO;
}
