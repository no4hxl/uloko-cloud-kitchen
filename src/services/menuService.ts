import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Category, Product } from '@/types';

export type ProductInput = {
  name: string;
  slug: string;
  description: string;
  priceKobo: number;
  categoryId: string;
  imageUrl: string;
};

function mapCategory(category: any): Category {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    sortOrder: category.sort_order,
    isActive: category.is_active,
  };
}

function mapProduct(product: any): Product {
  return {
    id: product.id,
    categoryId: product.category_id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    priceKobo: product.price_kobo,
    imageUrl: product.image_url,
    isAvailable: product.is_available,
    isArchived: product.is_archived,
    tags: product.tags || [],
  };
}

/**
 * Fetch categories strictly from Supabase
 */
export async function fetchCategories(): Promise<Category[]> {
  const defaultAllTab: Category = {
    id: 'cat-all',
    name: 'All Dishes',
    slug: 'all',
    sortOrder: 0,
    isActive: true,
  };

  if (!isSupabaseConfigured || !supabase) {
    return [defaultAllTab];
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('Failed to fetch categories from database:', error.message);
    return [defaultAllTab];
  }

  return [defaultAllTab, ...(data || []).map(mapCategory)];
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
      category_id: input.categoryId || null,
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
export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase database is not configured in .env.');
  }

  const { data, error } = await supabase
    .from('products')
    .update({
      category_id: input.categoryId || null,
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
