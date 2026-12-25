/**
 * Menu and meal-image management service.
 * Provides CRUD operations against the `products` table and uploads/cleans up
 * meal photos in the `meal-images` Supabase Storage bucket.
 */
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Product } from '@/types';

/** Payload required when creating or updating a menu item. */
export type ProductInput = {
  name: string;
  slug: string;
  description: string;
  priceKobo: number;
  imageUrl: string;
};

const PRODUCT_IMAGE_BUCKET = 'meal-images';
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

/** Validates and uploads a meal photo (JPG/PNG/WebP, max 5MB) to Supabase Storage, returning its public URL. */
export async function uploadProductImage(file: File): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Meal photos must be JPG, PNG, or WebP images.');
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Meal photos must be 5MB or smaller.');
  }

  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(filePath, file, { cacheControl: '3600', upsert: false });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

/** Maps a snake_case `products` database row into the camelCase `Product` domain model. */
function mapProduct(product: any): Product {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    priceKobo: product.price_kobo,
    imageUrl: product.image_url,
    isAvailable: product.is_available,
    isArchived: product.is_archived,
  };
}

/**
 * Fetch products strictly from Supabase
 * @param includeArchived If true, includes archived products (useful for kitchen admin)
 */
export async function fetchProducts(includeArchived = false): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) {
    return [];
  }

  let query = supabase
    .from('products')
    .select('*')
    .order('sort_order', { ascending: true });

  if (!includeArchived) {
    query = query.eq('is_archived', false);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Failed to fetch products from database:', error.message);
    throw new Error(error.message);
  }

  return (data || []).map(mapProduct);
}

/**
 * Create a new dish in Supabase
 */
export async function createProduct(input: ProductInput): Promise<Product> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { data, error } = await supabase
    .from('products')
    .insert({
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description.trim(),
      price_kobo: input.priceKobo,
      image_url: input.imageUrl.trim(),
      is_available: true,
      is_archived: false,
      tags: [],
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return mapProduct(data);
}

/**
 * Update an existing dish in Supabase
 */
export async function updateProduct(id: string, input: ProductInput, previousImageUrl?: string): Promise<Product> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { data, error } = await supabase
    .from('products')
    .update({
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description.trim(),
      price_kobo: input.priceKobo,
      image_url: input.imageUrl.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);

  if (previousImageUrl && previousImageUrl !== input.imageUrl) {
    const marker = `/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`;
    const markerIndex = previousImageUrl.indexOf(marker);
    if (markerIndex >= 0) {
      const oldPath = previousImageUrl.slice(markerIndex + marker.length).split('?')[0];
      if (oldPath) {
        await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove([oldPath]);
      }
    }
  }

  return mapProduct(data);
}

/**
 * Soft delete / Archive dish in Supabase
 */
export async function archiveProduct(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { error } = await supabase
    .from('products')
    .update({ is_archived: true, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

/**
 * Restore / Unarchive dish in Supabase
 */
export async function unarchiveProduct(id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { error } = await supabase
    .from('products')
    .update({ is_archived: false, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

/**
 * Live Stock Availability Toggle in Supabase
 */
export async function toggleProductStock(productId: string, isAvailable: boolean): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;

  const { error } = await supabase
    .from('products')
    .update({ is_available: isAvailable, updated_at: new Date().toISOString() })
    .eq('id', productId);

  if (error) throw new Error(error.message);
  return true;
}
