import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategories, fetchProducts } from '@/services/menuService';
import { useCart } from '@/context/CartContext';
import { formatKoboToNaira } from '@/utils/formatters';
import { Category, Product } from '@/types';
import { Search, Plus, Minus, Sparkles, Loader2, UtensilsCrossed, ImageOff } from 'lucide-react';

export const HomePage: React.FC = () => {
  const { addItem, updateQuantity, getItemQuantity } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Fetch live menu strictly from Supabase database
  useEffect(() => {
    let isMounted = true;
    async function loadMenu() {
      setIsLoading(true);
      try {
        const [cats, prods] = await Promise.all([
          fetchCategories(),
          fetchProducts(),
        ]);
        if (isMounted) {
          setCategories(cats);
          setProducts(prods);
        }
      } catch (err) {
        console.warn('Failed to load menu from Supabase:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }
    loadMenu();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filter products by category and search
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'all' || product.categoryId === selectedCategory;
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <div className="min-w-0 pb-24">
      
      {/* Compact Editorial Hero */}
      <section className="bg-brand-bg-elevated border-b border-brand-border-subtle py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-bg-surface border border-brand-border-subtle text-xs font-semibold text-brand-accent-primary uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Slow-Simmered Nigerian Cloud Kitchen</span>
          </div>

          <h1 className="font-serif font-bold text-3xl sm:text-5xl text-brand-text-primary tracking-tight leading-tight">
            Freshly Crafted. Dispatched Warm.
          </h1>

          <p className="text-sm sm:text-base text-brand-text-secondary max-w-2xl mx-auto">
            Charred firewood jollof, slow-roasted suya ram ribs, and rich native soups prepared fresh in our Abuja cloud kitchen and delivered to your doorstep.
          </p>

          {/* Quick Search */}
          <div className="max-w-md mx-auto pt-2">
            <div className="relative">
              <Search className="w-4 h-4 text-brand-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search dishes or ingredients (e.g., Jollof, Suya, Zobo)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-brand-bg-surface border border-brand-border-subtle text-xs sm:text-sm text-brand-text-primary placeholder:text-brand-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-accent-primary/20 focus:border-brand-accent-primary"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-brand-text-secondary absolute right-3.5 top-1/2 -translate-y-1/2 hover:text-brand-text-primary"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Category Filter Bar */}
      <nav aria-label="Menu categories" className="sticky top-16 z-30 bg-brand-bg-primary/95 backdrop-blur-md border-b border-brand-border-subtle py-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-brand-text-primary text-brand-bg-surface shadow-subtle'
                    : 'bg-brand-bg-surface hover:bg-brand-bg-elevated text-brand-text-secondary border border-brand-border-subtle'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Menu Grid with strict responsive container and column alignment */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="flex items-center justify-between mb-6 pb-2 border-b border-brand-border-subtle/50">
          <h2 className="font-serif font-bold text-xl sm:text-2xl text-brand-text-primary">
            {categories.find((c) => c.slug === selectedCategory)?.name || 'Menu'}
          </h2>
          <span className="text-xs text-brand-text-secondary tabular-numbers">
            {filteredProducts.length} dish{filteredProducts.length === 1 ? '' : 'es'} available
          </span>
        </div>

        {isLoading ? (
          <div className="py-20 text-center space-y-4">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-brand-accent-primary" />
            <p className="text-sm font-medium text-brand-text-secondary">Loading live dishes from kitchen...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-brand-bg-surface rounded-card border border-brand-border-subtle p-8 max-w-lg mx-auto">
            <UtensilsCrossed className="w-10 h-10 text-brand-text-secondary/60 mx-auto mb-3" />
            <p className="font-serif text-lg font-bold text-brand-text-primary mb-1">
              {products.length === 0 ? 'No dishes in the kitchen yet' : 'No dishes found'}
            </p>
            <p className="text-xs text-brand-text-secondary leading-relaxed mb-4">
              {products.length === 0
                ? 'Your live Supabase database is connected with 0 dishes. Open the staff portal to create your first delicious dish.'
                : 'Try adjusting your search query or switching categories.'}
            </p>
            {products.length === 0 && (
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-text-primary text-brand-bg-surface text-xs font-semibold hover:bg-black transition-colors"
              >
                Go to Kitchen Portal to Add Dish →
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.map((product) => {
              const qty = getItemQuantity(product.id);
              const isAvailable = product.isAvailable;

              return (
                <div
                  key={product.id}
                  className={`flex flex-col h-full rounded-card bg-brand-bg-surface border border-brand-border-subtle overflow-hidden transition-all duration-200 hover:shadow-subtle ${
                    !isAvailable ? 'opacity-70' : ''
                  }`}
                >
                  {/* Photo Container (4:3) */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-bg-elevated flex items-center justify-center">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        onError={(e) => {
                          // Hide broken img if URL fails to load
                          (e.currentTarget as HTMLElement).style.display = 'none';
                          const fallback = e.currentTarget.parentElement?.querySelector('.no-photo-fallback');
                          if (fallback) (fallback as HTMLElement).style.display = 'flex';
                        }}
                      />
                    ) : null}

                    {/* No Photo Sign (shown when imageUrl is empty or when image fails to load) */}
                    <div
                      className={`no-photo-fallback w-full h-full flex flex-col items-center justify-center p-6 text-center select-none ${
                        product.imageUrl ? 'hidden' : 'flex'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-brand-bg-surface border border-brand-border-subtle flex items-center justify-center mb-2 shadow-subtle">
                        <ImageOff className="w-5 h-5 text-brand-text-secondary/60" />
                      </div>
                      <span className="text-xs font-semibold text-brand-text-primary uppercase tracking-wider">
                        No photo available
                      </span>
                      <span className="text-[11px] text-brand-text-secondary mt-0.5">
                        Freshly crafted in kitchen
                      </span>
                    </div>

                    {/* Tags */}
                    {product.tags && product.tags.length > 0 && (
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1">
                        {product.tags.map((tag) => (
                          <span
                            key={tag}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${
                              tag.includes('Sold Out')
                                ? 'bg-red-800 text-white'
                                : 'bg-brand-text-primary text-brand-bg-surface'
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {!isAvailable && (
                      <div className="absolute inset-0 bg-brand-text-primary/60 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="px-3 py-1 rounded-full bg-brand-bg-surface text-brand-text-primary font-bold text-xs uppercase tracking-wider">
                          Sold Out Today
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Details Container (flex-1 to ensure equal height alignment) */}
                  <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between">
                    <div>
                      <h3 className="font-serif font-bold text-lg text-brand-text-primary leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-xs text-brand-text-secondary mt-1.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    {/* Price & Add to Bag Footer */}
                    <div className="pt-4 mt-4 border-t border-brand-border-subtle/60 flex items-center justify-between">
                      <div className="font-sans font-bold text-base text-brand-text-primary tabular-numbers">
                        {formatKoboToNaira(product.priceKobo)}
                      </div>

                      {/* Interactive Add or Stepper */}
                      {isAvailable ? (
                        qty === 0 ? (
                          <button
                            onClick={() => addItem(product)}
                            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-text-primary hover:bg-black text-brand-bg-surface text-xs font-semibold transition-transform active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                        ) : (
                          <div className="flex items-center bg-brand-bg-elevated border border-brand-border-subtle rounded-full px-1.5 py-1">
                            <button
                              onClick={() => updateQuantity(product.id, qty - 1)}
                              className="p-1 rounded-full hover:bg-brand-bg-surface text-brand-text-primary"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold tabular-numbers text-brand-text-primary">
                              {qty}
                            </span>
                            <button
                              onClick={() => updateQuantity(product.id, qty + 1)}
                              className="p-1 rounded-full hover:bg-brand-bg-surface text-brand-text-primary"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )
                      ) : (
                        <button
                          disabled
                          className="px-3 py-1.5 rounded-full bg-brand-bg-elevated text-brand-text-secondary text-xs font-semibold cursor-not-allowed border border-brand-border-subtle"
                        >
                          Unavailable
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Trust Footer Banner */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 pt-8 border-t border-brand-border-subtle">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
          <div className="space-y-1">
            <h4 className="font-serif font-bold text-sm text-brand-text-primary">
              Wood-Fired & Authentic
            </h4>
            <p className="text-xs text-brand-text-secondary">
              Slow-cooked in small daily batches for rich smoky aroma and home-style depth.
            </p>
          </div>
          <div className="space-y-1">
            <h4 className="font-serif font-bold text-sm text-brand-text-primary">
              Insulated Dispatch
            </h4>
            <p className="text-xs text-brand-text-secondary">
              Dispatched in thermal insulated carriers straight to your address in 25–35 mins.
            </p>
          </div>
          <div className="space-y-1">
            <h4 className="font-serif font-bold text-sm text-brand-text-primary">
              Cash on Delivery
            </h4>
            <p className="text-xs text-brand-text-secondary">
              Verify your hot meal first, then hand over cash or instant transfer directly to the rider.
            </p>
          </div>
        </div>
        <div className="text-center text-xs text-brand-text-secondary mt-10">
          © {new Date().getFullYear()} Uloko Cloud Kitchen. All rights reserved.
        </div>
      </footer>

    </div>
  );
};
