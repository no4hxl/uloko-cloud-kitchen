import { Category, Product } from '@/types';

/**
 * MOCK DATA (DEPRECATED & COMMENTED OUT)
 * The application now runs 100% live on your Supabase PostgreSQL database.
 * Dishes and categories are loaded, created, updated, and deleted via real CRUD operations.
 */

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-all', name: 'All Dishes', slug: 'all', sortOrder: 0, isActive: true },
];

export const INITIAL_PRODUCTS: Product[] = [];

/*
export const MOCK_SEED_PRODUCTS_BACKUP: Product[] = [
  {
    id: 'prod-1',
    categoryId: 'cat-rice',
    name: 'Firewood Smoked Goat Jollof',
    slug: 'firewood-smoked-goat-jollof',
    description: 'Long-grain rice slow-cooked in rich charred red bell pepper reduction, scented with thyme, served with tender slow-roasted goat chunks.',
    priceKobo: 520000,
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
    tags: ['Best Seller', 'Spicy'],
  },
  {
    id: 'prod-2',
    categoryId: 'cat-rice',
    name: 'Artisanal Native Village Rice',
    slug: 'artisanal-native-village-rice',
    description: 'Traditional ofada brown rice tossed in bleached palm oil base, smoked dried prawns, shredded ponmo, and fresh scent leaf.',
    priceKobo: 480000,
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
    tags: ['Signature'],
  },
];
*/
