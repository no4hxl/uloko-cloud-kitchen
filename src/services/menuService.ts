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

async function compressMealImage(file: File): Promise<File> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Meal photos must be JPG, PNG, or WebP images.');
  }

  const bitmap = await createImageBitmap(file);
  const maxDimension = 1600;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the meal photo for upload.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const compressedBlob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', 0.82);
  });
  if (!compressedBlob) throw new Error('Could not compress the meal photo.');
  if (compressedBlob.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Meal photos must be 5MB or smaller after compression.');
  }

  return new File([compressedBlob], `${crypto.randomUUID()}.webp`, {
    type: 'image/webp',
    lastModified: Date.now(),
  });
}

/** Compresses a meal photo in the browser, then sends it to the server-side validator. */
export async function uploadProductImage(file: File): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const compressedFile = await compressMealImage(file);
  const formData = new FormData();
  formData.append('file', compressedFile);
  const { data, error } = await supabase.functions.invoke('upload-meal-image', {
    body: formData,
  });

  if (error) throw new Error(error.message);
  if (!data?.publicUrl) throw new Error('The meal photo upload did not return a public URL.');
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
