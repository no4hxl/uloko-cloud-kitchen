import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { Category, Product } from '@/types';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '@/data/mockData';

export async function fetchCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured || !supabase) {
    return INITIAL_CATEGORIES;
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      console.warn('Falling back to local categories:', error?.message);
      return INITIAL_CATEGORIES;
    }

    return [
      { id: 'cat-all', name: 'All Dishes', slug: 'all', sortOrder: 0, isActive: true },
      ...data.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        sortOrder: c.sort_order,
        isActive: c.is_active,
      })),
    ];
  } catch (err) {
    console.error('Error fetching categories from Supabase:', err);
    return INITIAL_CATEGORIES;
  }
}

export async function fetchProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured || !supabase) {
    return INITIAL_PRODUCTS;
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_archived', false)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      console.warn('Falling back to local products:', error?.message);
      return INITIAL_PRODUCTS;
    }

    return data.map((p) => ({
      id: p.id,
      categoryId: p.category_id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      priceKobo: p.price_kobo,
      imageUrl: p.image_url,
      isAvailable: p.is_available,
      isArchived: p.is_archived,
      tags: p.tags || [],
    }));
  } catch (err) {
    console.error('Error fetching products from Supabase:', err);
    return INITIAL_PRODUCTS;
  }
}

export async function toggleProductStock(
  productId: string,
  isAvailable: boolean
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    return true; // Local simulation
  }

  try {
    const { error } = await supabase
      .from('products')
      .update({ is_available: isAvailable, updated_at: new Date().toISOString() })
      .eq('id', productId);

    if (error) {
      console.error('Failed to toggle stock in Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Stock toggle network exception:', err);
    return false;
  }
}
