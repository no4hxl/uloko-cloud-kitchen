import React, { useEffect, useMemo, useState } from 'react';
import { Archive, Edit3, ImagePlus, ImageOff, LogOut, Plus, X, ToggleLeft, ToggleRight, RotateCcw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  archiveProduct,
  createProduct,
  fetchCategories,
  fetchProducts,
  toggleProductStock,
  unarchiveProduct,
  ProductInput,
  updateProduct,
} from '@/services/menuService';
import { Category, Product } from '@/types';
import { formatKoboToNaira } from '@/utils/formatters';

type ProductForm = {
  name: string;
  description: string;
  priceNaira: string;
  categoryId: string;
  imageUrl: string;
};

const emptyForm: ProductForm = {
  name: '',
  description: '',
  priceNaira: '',
  categoryId: '',
  imageUrl: '',
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function formFromProduct(product: Product): ProductForm {
  return {
    name: product.name,
    description: product.description,
    priceNaira: String(product.priceKobo / 100),
    categoryId: product.categoryId,
    imageUrl: product.imageUrl,
  };
}

export const KitchenDashboardPage: React.FC = () => {
  const { staff, logout } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);

  const loadMenu = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      // Include archived dishes so staff can view and restore them
      const [loadedProducts, loadedCategories] = await Promise.all([fetchProducts(true), fetchCategories()]);
      setProducts(loadedProducts);
      setCategories(loadedCategories.filter((category) => category.slug !== 'all'));
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not load the menu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const activeProducts = useMemo(() => products.filter((product) => !product.isArchived), [products]);
  const archivedProducts = useMemo(() => products.filter((product) => product.isArchived), [products]);
  const displayedProducts = activeTab === 'active' ? activeProducts : archivedProducts;

  const openCreateEditor = () => {
    setEditingProduct(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id || '' });
    setErrorMessage('');
    setIsEditorOpen(true);
  };

  const openEditEditor = (product: Product) => {
    setEditingProduct(product);
    setForm(formFromProduct(product));
    setErrorMessage('');
    setIsEditorOpen(true);
  };

  const closeEditor = () => {
    if (isSaving) return;
    setIsEditorOpen(false);
    setEditingProduct(null);
    setForm(emptyForm);
  };

  const handleToggleStock = async (product: Product) => {
    const nextState = !product.isAvailable;
    try {
      await toggleProductStock(product.id, nextState);
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? { ...item, isAvailable: nextState } : item))
      );
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not update stock status.');
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');

    const priceNaira = Number(form.priceNaira);
    if (!form.name.trim() || !form.description.trim() || !form.categoryId) {
      setErrorMessage('Please fill in the dish name, description, and category.');
      return;
    }
    if (!Number.isFinite(priceNaira) || priceNaira < 0) {
      setErrorMessage('Please enter a valid price.');
      return;
    }

    const input: ProductInput = {
      name: form.name.trim(),
      slug: slugify(form.name),
      description: form.description.trim(),
      priceKobo: Math.round(priceNaira * 100),
      categoryId: form.categoryId,
      imageUrl: form.imageUrl.trim(),
    };

    setIsSaving(true);
    try {
      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, input);
        setProducts((current) => current.map((product) => (product.id === updated.id ? updated : product)));
      } else {
        const created = await createProduct(input);
        setProducts((current) => [created, ...current]);
      }
      closeEditor();
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not save the dish.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async (product: Product) => {
    if (!window.confirm(`Archive "${product.name}"? It will disappear from the customer menu.`)) return;
    setErrorMessage('');
    try {
      await archiveProduct(product.id);
      setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, isArchived: true } : item)));
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not archive the dish.');
    }
  };

  const handleRestore = async (product: Product) => {
    setErrorMessage('');
    try {
      await unarchiveProduct(product.id);
      setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, isArchived: false } : item)));
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not restore the dish.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif font-bold text-3xl text-brand-text-primary">Menu</h1>
          <p className="text-sm text-brand-text-secondary mt-1">Add, edit, or archive the dishes customers can order.</p>
        </div>
        <div className="flex items-center gap-3">
          {staff && <span className="hidden sm:inline text-xs text-brand-text-secondary">{staff.fullName}</span>}
          <button onClick={logout} className="flex items-center gap-1.5 px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
          <button onClick={openCreateEditor} className="flex items-center gap-1.5 px-4 py-2 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold hover:bg-black">
            <Plus className="w-4 h-4" /> Add dish
          </button>
        </div>
      </div>

      {/* Tab Switcher: Active Menu vs Archived */}
      <div className="flex items-center gap-2 border-b border-brand-border-subtle pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
            activeTab === 'active'
              ? 'bg-brand-text-primary text-brand-bg-surface shadow-subtle'
              : 'bg-brand-bg-surface text-brand-text-secondary hover:text-brand-text-primary border border-brand-border-subtle'
          }`}
        >
          Active Menu ({activeProducts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('archived')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'archived'
              ? 'bg-brand-text-primary text-brand-bg-surface shadow-subtle'
              : 'bg-brand-bg-surface text-brand-text-secondary hover:text-brand-text-primary border border-brand-border-subtle'
          }`}
        >
          <Archive className="w-3.5 h-3.5" />
          <span>Archived Dishes ({archivedProducts.length})</span>
        </button>
      </div>

      {errorMessage && <div className="p-3 rounded-brand bg-red-50 border border-red-200 text-sm text-red-800">{errorMessage}</div>}

      {isLoading ? (
        <div className="p-12 text-center text-sm text-brand-text-secondary">Loading menu...</div>
      ) : displayedProducts.length === 0 ? (
        <div className="p-12 text-center bg-brand-bg-surface rounded-card border border-brand-border-subtle max-w-lg mx-auto">
          <p className="font-serif font-bold text-lg text-brand-text-primary">
            {activeTab === 'active' ? 'No active dishes' : 'No archived dishes'}
          </p>
          <p className="text-sm text-brand-text-secondary mt-1">
            {activeTab === 'active'
              ? 'Add your first dish to start building the customer menu.'
              : 'Dishes you archive will appear here so you can review or restore them at any time.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedProducts.map((product) => (
            <article key={product.id} className="bg-brand-bg-surface rounded-card border border-brand-border-subtle overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} className="w-full aspect-[4/3] object-cover" />
                  ) : (
                    <div className="w-full aspect-[4/3] bg-brand-bg-elevated flex flex-col items-center justify-center text-brand-text-secondary border-b border-brand-border-subtle p-4">
                      <ImageOff className="w-8 h-8 opacity-40 mb-1" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-brand-text-secondary">No photo provided</span>
                    </div>
                  )}

                  {product.isArchived && (
                    <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-stone-900/80 backdrop-blur-sm text-white text-[10px] font-bold uppercase tracking-wider">
                      Archived (Hidden)
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <h2 className="font-serif font-bold text-lg text-brand-text-primary">{product.name}</h2>
                    <p className="text-sm text-brand-text-secondary line-clamp-2 mt-1">{product.description}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-brand-accent-primary tabular-nums">{formatKoboToNaira(product.priceKobo)}</span>
                    <button
                      type="button"
                      disabled={product.isArchived}
                      onClick={() => handleToggleStock(product)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors disabled:opacity-50 ${
                        product.isAvailable
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-800 border border-red-200 hover:bg-red-100'
                      }`}
                      title="Click to toggle availability"
                    >
                      {product.isAvailable ? (
                        <>
                          <ToggleRight className="w-3.5 h-3.5 text-emerald-600" />
                          <span>In Stock</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="w-3.5 h-3.5 text-red-600" />
                          <span>Sold Out</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 pt-0">
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-brand-border-subtle/50">
                  <button onClick={() => openEditEditor(product)} className="flex items-center justify-center gap-1.5 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-primary hover:bg-brand-bg-elevated">
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {product.isArchived ? (
                    <button
                      onClick={() => handleRestore(product)}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-brand border border-emerald-300 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restore
                    </button>
                  ) : (
                    <button
                      onClick={() => handleArchive(product)}
                      className="flex items-center justify-center gap-1.5 py-2 rounded-brand border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Archive className="w-3.5 h-3.5" /> Archive
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-brand-bg-surface rounded-card border border-brand-border-subtle shadow-drawer">
            <div className="flex items-center justify-between p-5 border-b border-brand-border-subtle">
              <h2 className="font-serif font-bold text-xl text-brand-text-primary">{editingProduct ? 'Edit dish' : 'Add dish'}</h2>
              <button onClick={closeEditor} className="p-1 text-brand-text-secondary hover:text-brand-text-primary" aria-label="Close"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-brand-text-primary">Dish name</label>
                <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm focus:outline-none focus:border-brand-text-primary" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-brand-text-primary">Price (₦)</label>
                  <input required type="number" min="0" step="0.01" value={form.priceNaira} onChange={(event) => setForm({ ...form, priceNaira: event.target.value })} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm focus:outline-none focus:border-brand-text-primary" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-brand-text-primary">Category</label>
                  <select required value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm focus:outline-none focus:border-brand-text-primary">
                    <option value="">Select category</option>
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-brand-text-primary">Description</label>
                <textarea required rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm resize-y focus:outline-none focus:border-brand-text-primary" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-brand-text-primary">Image URL <span className="font-normal text-brand-text-secondary">(optional)</span></label>
                <div className="relative">
                  <ImagePlus className="w-4 h-4 text-brand-text-secondary absolute left-3 top-3" />
                  <input type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} placeholder="https://..." className="w-full pl-9 pr-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm focus:outline-none focus:border-brand-text-primary" />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeEditor} className="px-4 py-2.5 rounded-brand border border-brand-border-subtle text-sm font-semibold text-brand-text-secondary">Cancel</button>
                <button type="submit" disabled={isSaving} className="px-5 py-2.5 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold disabled:opacity-50">{isSaving ? 'Saving...' : editingProduct ? 'Save changes' : 'Create dish'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
