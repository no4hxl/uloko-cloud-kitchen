import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export const DEFAULT_DELIVERY_FEE_KOBO = 100000;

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
