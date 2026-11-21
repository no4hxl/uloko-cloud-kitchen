import { Category, DeliveryZone, Product } from '@/types';

export const INITIAL_DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'zone-wuse2',
    name: 'Wuse II',
    feeKobo: 120000, // ₦1,200
    estimatedMinMinutes: 20,
    estimatedMaxMinutes: 30,
    isActive: true,
  },
  {
    id: 'zone-maitama',
    name: 'Maitama',
    feeKobo: 150000, // ₦1,500
    estimatedMinMinutes: 25,
    estimatedMaxMinutes: 35,
    isActive: true,
  },
  {
    id: 'zone-central',
    name: 'Central Business District',
    feeKobo: 130000, // ₦1,300
    estimatedMinMinutes: 25,
    estimatedMaxMinutes: 35,
    isActive: true,
  },
  {
    id: 'zone-gwarinpa',
    name: 'Gwarinpa Estate',
    feeKobo: 180000, // ₦1,800
    estimatedMinMinutes: 35,
    estimatedMaxMinutes: 45,
    isActive: true,
  },
  {
    id: 'zone-jabi',
    name: 'Jabi / Utako',
    feeKobo: 140000, // ₦1,400
    estimatedMinMinutes: 25,
    estimatedMaxMinutes: 35,
    isActive: true,
  },
  {
    id: 'zone-kubwa',
    name: 'Kubwa',
    feeKobo: 220000, // ₦2,200
    estimatedMinMinutes: 40,
    estimatedMaxMinutes: 55,
    isActive: true,
  },
];

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-all', name: 'All Dishes', slug: 'all', sortOrder: 0, isActive: true },
  { id: 'cat-rice', name: 'Signature Rice', slug: 'signature-rice', sortOrder: 1, isActive: true },
  { id: 'cat-grills', name: 'Grills & Proteins', slug: 'grills-proteins', sortOrder: 2, isActive: true },
  { id: 'cat-soups', name: 'Soups & Swallows', slug: 'soups-swallows', sortOrder: 3, isActive: true },
  { id: 'cat-sides', name: 'Sides & Drinks', slug: 'sides-drinks', sortOrder: 4, isActive: true },
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    categoryId: 'cat-rice',
    name: 'Firewood Smoked Goat Jollof',
    slug: 'firewood-smoked-goat-jollof',
    description: 'Long-grain rice slow-cooked in rich charred red bell pepper reduction, scented with thyme, served with tender slow-roasted goat chunks.',
    priceKobo: 520000, // ₦5,200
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
    priceKobo: 480000, // ₦4,800
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
    tags: ['Signature'],
  },
  {
    id: 'prod-3',
    categoryId: 'cat-grills',
    name: 'Wood-Fired Suya Spiced Ram Ribs',
    slug: 'wood-fired-suya-ram-ribs',
    description: 'Marinated 12 hours in roasted kuli-kuli yaji pepper blend, charred over open wood embers with sweet red onions and cabbage ribbons.',
    priceKobo: 650000, // ₦6,500
    imageUrl: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
    tags: ['Chef Pick'],
  },
  {
    id: 'prod-4',
    categoryId: 'cat-grills',
    name: 'Charred Catfish with Peppery Herbs',
    slug: 'charred-catfish-peppery-herbs',
    description: 'Whole grilled fresh point & kill catfish smothered in habanero onion marinade, fresh garden lime, and roasted plantain batons.',
    priceKobo: 780000, // ₦7,800
    imageUrl: 'https://images.unsplash.com/photo-1534939561126-855b8675edd7?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
    tags: ['Special'],
  },
  {
    id: 'prod-5',
    categoryId: 'cat-soups',
    name: 'Slow-Simmered Oha Soup & Pounded Yam',
    slug: 'oha-soup-pounded-yam',
    description: 'Thickened cocoyam broth with tender shredded oha leaves, smoked stockfish flakes, cow tripe, and silky warm pounded yam.',
    priceKobo: 580000, // ₦5,800
    imageUrl: 'https://images.unsplash.com/photo-1547496502-affa22d38842?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
  },
  {
    id: 'prod-6',
    categoryId: 'cat-soups',
    name: 'Rich Seafood Okro Supreme',
    slug: 'rich-seafood-okro-supreme',
    description: 'Crunchy diced okro cooked with king prawns, blue sea crab chunks, dried catfish, seasoned with uziza leaf pepper burst.',
    priceKobo: 720000, // ₦7,200
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    isAvailable: false, // Seeded as sold out to demonstrate live stock toggle
    isArchived: false,
    tags: ['Sold Out Today'],
  },
  {
    id: 'prod-7',
    categoryId: 'cat-sides',
    name: 'Caramelized Sweet Dodo (Plantain)',
    slug: 'caramelized-sweet-dodo',
    description: 'Ripe plantain discs fried to golden brown with crisp edges and a soft sweet center.',
    priceKobo: 120000, // ₦1,200
    imageUrl: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
  },
  {
    id: 'prod-8',
    categoryId: 'cat-sides',
    name: 'Cold-Pressed Hibiscus Zobo & Ginger (500ml)',
    slug: 'cold-pressed-hibiscus-zobo',
    description: 'Artisanal organic dried hibiscus petals brewed with spicy ginger, pineapple reduction, and crushed cloves. Served chilled.',
    priceKobo: 140000, // ₦1,400
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80',
    isAvailable: true,
    isArchived: false,
    tags: ['Chilled'],
  },
];
