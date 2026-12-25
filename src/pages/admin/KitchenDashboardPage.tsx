import React, { useEffect, useMemo, useState } from 'react';
import { Archive, CheckCircle2, Edit3, ImagePlus, ImageOff, LogOut, Plus, Search, X, ToggleLeft, ToggleRight, RotateCcw, Users, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AdminUser, fetchAdminUsers, inviteAdmin, setAdminUserActive } from '@/services/authService';
import {
  archiveProduct,
  createProduct,
  fetchProducts,
  uploadProductImage,
  toggleProductStock,
  unarchiveProduct,
  ProductInput,
  updateProduct,
} from '@/services/menuService';
import { fetchLiveOrders, LiveKitchenOrder, subscribeToOrders, updateOrderAdminNote, updateOrderPaymentStatus, updateOrderStatus } from '@/services/orderService';
import { Product } from '@/types';
import { formatKoboToNaira } from '@/utils/formatters';

type ProductForm = {
  name: string;
  description: string;
  priceNaira: string;
  imageUrl: string;
};

type ConfirmationAction = {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void> | void;
};

const emptyForm: ProductForm = {
  name: '',
  description: '',
  priceNaira: '',
  imageUrl: '',
};

/** Converts a dish name into a URL-safe slug for the `products` table. */
function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

/** Populates the dish editor form state from an existing `Product` record. */
function formFromProduct(product: Product): ProductForm {
  return {
    name: product.name,
    description: product.description,
    priceNaira: String(product.priceKobo / 100),
    imageUrl: product.imageUrl,
  };
}

/**
 * Staff Kitchen & Menu Operations Dashboard (`/admin/dashboard`).
 * Provides two sections:
 * 1. Orders: live order feed (with Supabase Realtime), status/payment updates,
 *    search/date filtering, pagination, and internal admin notes.
 * 2. Menu: create/edit dishes, upload meal photos, toggle stock, archive/restore,
 *    and invite additional admin staff.
 */
export const KitchenDashboardPage: React.FC = () => {
  const { staff, logout } = useAuth();
  const [dashboardSection, setDashboardSection] = useState<'orders' | 'menu' | 'admins'>('orders');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<LiveKitchenOrder[]>([]);
  const [orderFilter, setOrderFilter] = useState<'pending' | 'delivered' | 'cancelled' | 'all'>('pending');
  const [orderSearch, setOrderSearch] = useState('');
  const [isOrderSearchFocused, setIsOrderSearchFocused] = useState(false);
  const [orderStartDate, setOrderStartDate] = useState('');
  const [orderEndDate, setOrderEndDate] = useState('');
  const [orderPage, setOrderPage] = useState(1);
  const [orderTotal, setOrderTotal] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<LiveKitchenOrder | null>(null);
  const [adminNoteDraft, setAdminNoteDraft] = useState('');
  const [isSavingAdminNote, setIsSavingAdminNote] = useState(false);
  const [confirmationAction, setConfirmationAction] = useState<ConfirmationAction | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  const [isLoading, setIsLoading] = useState(true);
  const [isOrdersLoading, setIsOrdersLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [isInviteSent, setIsInviteSent] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [isAdminUsersLoading, setIsAdminUsersLoading] = useState(false);
  const [isUpdatingAdminId, setIsUpdatingAdminId] = useState<string | null>(null);

  /** Fetches all active and archived dishes for the menu management tab. */
  const loadMenu = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      // Include archived dishes so staff can view and restore them
      const loadedProducts = await fetchProducts(true);
      setProducts(loadedProducts);
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not load the menu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  /** Fetches a paginated page of orders filtered by optional start/end dates. */
  const loadOrders = async (page = orderPage) => {
    setIsOrdersLoading(true);
    try {
      const result = await fetchLiveOrders({
        page,
        pageSize: 25,
        startDate: orderStartDate || undefined,
        endDate: orderEndDate || undefined,
      });
      setOrders(result.orders);
      setOrderTotal(result.total);
      setOrderPage(page);
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not load orders.');
    } finally {
      setIsOrdersLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(1);
    return subscribeToOrders(() => {
      loadOrders(1);
    });
  }, [orderStartDate, orderEndDate]);

  const loadAdminUsers = async () => {
    setIsAdminUsersLoading(true);
    setErrorMessage('');
    try {
      setAdminUsers(await fetchAdminUsers());
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not load admin users.');
    } finally {
      setIsAdminUsersLoading(false);
    }
  };

  useEffect(() => {
    if (dashboardSection === 'admins') loadAdminUsers();
  }, [dashboardSection]);

  const activeProducts = useMemo(() => products.filter((product) => !product.isArchived), [products]);
  const archivedProducts = useMemo(() => products.filter((product) => product.isArchived), [products]);
  const displayedProducts = activeTab === 'active' ? activeProducts : archivedProducts;
  const pendingOrders = orders.filter((order) => !['delivered', 'cancelled'].includes(order.status));
  const filteredOrders = orderFilter === 'pending'
    ? pendingOrders
    : orderFilter === 'all'
      ? orders
      : orders.filter((order) => order.status === orderFilter);
  const normalizedOrderSearch = orderSearch.trim().toLowerCase();
  const displayedOrders = normalizedOrderSearch
    ? filteredOrders.filter((order) => [
      order.orderNumber,
      order.customerName,
      order.customerPhone,
      order.customerEmail || '',
      order.deliveryAddress,
    ].some((value) => value.toLowerCase().includes(normalizedOrderSearch)))
    : filteredOrders;
  const orderSearchSuggestions = useMemo(() => {
    if (!normalizedOrderSearch) return [];

    return filteredOrders
      .filter((order) => [order.orderNumber, order.customerName, order.customerPhone]
        .some((value) => value.toLowerCase().includes(normalizedOrderSearch)))
      .slice(0, 6);
  }, [filteredOrders, normalizedOrderSearch]);
  const orderPageCount = Math.max(Math.ceil(orderTotal / 25), 1);

  /** Transitions an order to `delivered` or `cancelled` via secure RPC and updates local state. */
  const handleOrderStatus = async (order: LiveKitchenOrder, nextStatus: 'delivered' | 'cancelled') => {
    setErrorMessage('');
    const updated = await updateOrderStatus(order.id, order.status, nextStatus, staff?.id);
    if (!updated) {
      setErrorMessage('Could not update the order status.');
      return;
    }
    setOrders((current) => current.map((item) => (
      item.id === order.id ? { ...item, status: nextStatus } : item
    )));
    setSuccessMessage(`Order ${order.orderNumber} marked as ${nextStatus}.`);
  };

  /** Marks an order's meal or full total as collected based on delivery fee payment mode. */
  const handlePaymentStatus = async (order: LiveKitchenOrder) => {
    setErrorMessage('');
    const amountPaidKobo = order.deliveryFeePaymentMethod === 'on_delivery'
      ? order.subtotalKobo
      : order.totalKobo;
    const updated = await updateOrderPaymentStatus(order.id, amountPaidKobo, staff?.id);
    if (!updated) {
      setErrorMessage('Could not update the payment status.');
      return;
    }
    setOrders((current) => current.map((item) => (
      item.id === order.id
        ? {
          ...item,
          amountPaidKobo,
          amountDueKobo: item.totalKobo - amountPaidKobo,
          paymentStatus: amountPaidKobo >= item.totalKobo ? 'collected' : 'partially_paid',
        }
        : item
    )));
    setSuccessMessage(`Payment for ${order.orderNumber} was marked as received.`);
  };

  /** Persists the edited internal admin note for the currently selected order. */
  const saveAdminNote = async () => {
    if (!selectedOrder) return;
    setIsSavingAdminNote(true);
    const saved = await updateOrderAdminNote(selectedOrder.id, adminNoteDraft);
    setIsSavingAdminNote(false);
    if (!saved) {
      setErrorMessage('Could not save the admin note.');
      return;
    }
    const nextNote = adminNoteDraft.trim() || undefined;
    setOrders((current) => current.map((order) => (
      order.id === selectedOrder.id ? { ...order, adminNote: nextNote } : order
    )));
    setSelectedOrder(null);
    setSuccessMessage('Internal order note saved.');
  };

  const requestConfirmation = (action: ConfirmationAction) => {
    setErrorMessage('');
    setSuccessMessage('');
    setConfirmationAction(action);
  };

  const requestAdminStatusChange = (admin: AdminUser) => {
    const nextIsActive = !admin.isActive;
    requestConfirmation({
      title: nextIsActive ? 'Reactivate this admin?' : 'Deactivate this admin?',
      message: nextIsActive
        ? `${admin.fullName} will be able to sign in again.`
        : `${admin.fullName} will lose access to the admin portal.` ,
      confirmLabel: nextIsActive ? 'Yes, reactivate' : 'Yes, deactivate',
      onConfirm: async () => {
        setIsUpdatingAdminId(admin.id);
        try {
          await setAdminUserActive(admin.id, nextIsActive);
          await loadAdminUsers();
          setSuccessMessage(nextIsActive ? 'Admin access reactivated.' : 'Admin access deactivated.');
        } catch (error: any) {
          setErrorMessage(error.message || 'Could not update admin access.');
        } finally {
          setIsUpdatingAdminId(null);
        }
      },
    });
  };

  const confirmAction = async () => {
    if (!confirmationAction) return;
    setIsConfirming(true);
    try {
      await confirmationAction.onConfirm();
      setConfirmationAction(null);
    } finally {
      setIsConfirming(false);
    }
  };

  /** Sends an admin invitation email via the `invite-admin` Edge Function. */
  const handleInviteAdmin = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');
    setIsInviting(true);
    try {
      await inviteAdmin(inviteName, inviteEmail);
      setInviteName('');
      setInviteEmail('');
      setIsInviteOpen(false);
      setIsInviteSent(true);
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not send the admin invitation.');
    } finally {
      setIsInviting(false);
    }
  };

  const openCreateEditor = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setImageFile(null);
    setImagePreview('');
    setErrorMessage('');
    setIsEditorOpen(true);
  };

  const openEditEditor = (product: Product) => {
    setEditingProduct(product);
    setForm(formFromProduct(product));
    setImageFile(null);
    setImagePreview(product.imageUrl);
    setErrorMessage('');
    setIsEditorOpen(true);
  };

  const closeEditor = () => {
    if (isSaving) return;
    setIsEditorOpen(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setImageFile(null);
    setImagePreview('');
  };

  /** Toggles live stock availability (`isAvailable`) for a dish on the storefront. */
  const handleToggleStock = async (product: Product) => {
    const nextState = !product.isAvailable;
    try {
      await toggleProductStock(product.id, nextState);
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? { ...item, isAvailable: nextState } : item))
      );
      setSuccessMessage(`${product.name} is now ${nextState ? 'in stock' : 'sold out'}.`);
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not update stock status.');
    }
  };

  /** Validates dish fields, uploads any new photo, and creates or updates the dish in Supabase. */
  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage('');

    const priceNaira = Number(form.priceNaira);
    if (!form.name.trim() || !form.description.trim()) {
      setErrorMessage('Please fill in the dish name and description.');
      return;
    }
    if (!Number.isFinite(priceNaira) || priceNaira < 0) {
      setErrorMessage('Please enter a valid price.');
      return;
    }

    setIsSaving(true);
    let imageUrl = form.imageUrl.trim();
    if (imageFile) {
      try {
        imageUrl = await uploadProductImage(imageFile);
      } catch (error: any) {
        setErrorMessage(error.message || 'Could not upload the meal photo.');
        setIsSaving(false);
        return;
      }
    }

    const input: ProductInput = {
      name: form.name.trim(),
      slug: slugify(form.name),
      description: form.description.trim(),
      priceKobo: Math.round(priceNaira * 100),
      imageUrl,
    };

    try {
      if (editingProduct) {
        const updated = await updateProduct(editingProduct.id, input, editingProduct.imageUrl);
        setProducts((current) => current.map((product) => (product.id === updated.id ? updated : product)));
      } else {
        const created = await createProduct(input);
        setProducts((current) => [created, ...current]);
      }
      closeEditor();
      setSuccessMessage(editingProduct ? 'Dish updated successfully.' : 'Dish added successfully.');
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not save the dish.');
    } finally {
      setIsSaving(false);
    }
  };

  /** Soft-archives a dish so it is hidden from the public menu without breaking past orders. */
  const handleArchive = async (product: Product) => {
    setErrorMessage('');
    try {
      await archiveProduct(product.id);
      setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, isArchived: true } : item)));
      setSuccessMessage(`${product.name} was archived.`);
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not archive the dish.');
    }
  };

  /** Restores an archived dish back to the active menu. */
  const handleRestore = async (product: Product) => {
    setErrorMessage('');
    try {
      await unarchiveProduct(product.id);
      setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, isArchived: false } : item)));
      setSuccessMessage(`${product.name} was restored.`);
    } catch (error: any) {
      setErrorMessage(error.message || 'Could not restore the dish.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif font-bold text-3xl text-brand-text-primary">
            {dashboardSection === 'orders' ? 'Kitchen Dashboard' : dashboardSection === 'menu' ? 'Menu' : 'Admin users'}
          </h1>
          <p className="text-sm text-brand-text-secondary mt-1">
            {dashboardSection === 'orders'
              ? 'Track incoming orders and update their status.'
              : dashboardSection === 'menu'
                ? 'Add, edit, or archive the dishes customers can order.'
                : 'Review invited administrators and their access status.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {staff && <span className="hidden sm:inline text-xs text-brand-text-secondary">{staff.fullName}</span>}
          <button onClick={logout} className="flex items-center gap-1.5 px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
          <button onClick={() => setIsInviteOpen(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary">
            Invite admin
          </button>
          {dashboardSection === 'menu' && (
            <button onClick={openCreateEditor} className="flex items-center gap-1.5 px-4 py-2 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold hover:opacity-90 transition-opacity">
              <Plus className="w-4 h-4" /> Add dish
            </button>
          )}
        </div>
      </div>

      {successMessage && <div className="p-3 rounded-brand border border-brand-status-success/30 bg-brand-status-success/10 text-brand-status-success text-sm">{successMessage}</div>}

      <div className="flex items-center gap-2 border-b border-brand-border-subtle pb-3">
        <button
          type="button"
          onClick={() => setDashboardSection('orders')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
            dashboardSection === 'orders'
              ? 'bg-brand-text-primary text-brand-bg-surface shadow-subtle'
              : 'bg-brand-bg-surface text-brand-text-secondary hover:text-brand-text-primary border border-brand-border-subtle'
          }`}
        >
          Orders ({pendingOrders.length} pending)
        </button>
        <button
          type="button"
          onClick={() => setDashboardSection('menu')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
            dashboardSection === 'menu'
              ? 'bg-brand-text-primary text-brand-bg-surface shadow-subtle'
              : 'bg-brand-bg-surface text-brand-text-secondary hover:text-brand-text-primary border border-brand-border-subtle'
          }`}
        >
          Menu
        </button>
        <button
          type="button"
          onClick={() => setDashboardSection('admins')}
          className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
            dashboardSection === 'admins'
              ? 'bg-brand-text-primary text-brand-bg-surface shadow-subtle'
              : 'bg-brand-bg-surface text-brand-text-secondary hover:text-brand-text-primary border border-brand-border-subtle'
          }`}
        >
          <Users className="inline-block w-3.5 h-3.5 mr-1.5 -mt-0.5" />
          Admin users
        </button>
      </div>

      {dashboardSection === 'orders' ? (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-serif font-bold text-2xl text-brand-text-primary">Order queue</h2>
              <p className="text-sm text-brand-text-secondary mt-1">Review incoming orders and update their progress.</p>
            </div>
            <button
              type="button"
              onClick={() => loadOrders(orderPage)}
              className="self-start px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary"
            >
              Refresh orders
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['pending', 'delivered', 'cancelled', 'all'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setOrderFilter(filter)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-all ${
                  orderFilter === filter
                    ? 'bg-brand-text-primary text-brand-bg-surface'
                    : 'bg-brand-bg-surface text-brand-text-secondary border border-brand-border-subtle hover:text-brand-text-primary'
                }`}
              >
                {filter === 'pending' ? 'Pending' : filter === 'all' ? `All (${orderTotal})` : filter}
              </button>
            ))}
          </div>

          <div className="relative max-w-xl">
            <Search className="w-4 h-4 text-brand-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={orderSearch}
              onChange={(event) => setOrderSearch(event.target.value)}
              onFocus={() => setIsOrderSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setIsOrderSearchFocused(false), 150)}
              placeholder="Search by order reference, name, phone, email, or address"
              className="w-full pl-10 pr-4 py-2.5 rounded-brand bg-brand-bg-surface border border-brand-border-subtle text-xs sm:text-sm text-brand-text-primary placeholder:text-brand-text-secondary focus:outline-none focus:border-brand-text-primary"
            />
            {isOrderSearchFocused && orderSearchSuggestions.length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 overflow-hidden rounded-brand border border-brand-border-subtle bg-brand-bg-surface shadow-drawer">
                {orderSearchSuggestions.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setOrderSearch(order.orderNumber);
                      setIsOrderSearchFocused(false);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-brand-bg-elevated transition-colors border-b last:border-b-0 border-brand-border-subtle"
                  >
                    <span className="block text-xs font-bold text-brand-text-primary">{order.orderNumber}</span>
                    <span className="block text-[11px] text-brand-text-secondary mt-0.5">
                      {order.customerName} · {order.customerPhone}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs font-semibold text-brand-text-secondary">
              From
              <input
                type="date"
                value={orderStartDate}
                onChange={(event) => setOrderStartDate(event.target.value)}
                className="block mt-1 px-3 py-2 rounded-brand bg-brand-bg-surface border border-brand-border-subtle text-xs text-brand-text-primary"
              />
            </label>
            <label className="text-xs font-semibold text-brand-text-secondary">
              To
              <input
                type="date"
                value={orderEndDate}
                onChange={(event) => setOrderEndDate(event.target.value)}
                className="block mt-1 px-3 py-2 rounded-brand bg-brand-bg-surface border border-brand-border-subtle text-xs text-brand-text-primary"
              />
            </label>
            {(orderStartDate || orderEndDate) && (
              <button
                type="button"
                onClick={() => {
                  setOrderStartDate('');
                  setOrderEndDate('');
                }}
                className="px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary"
              >
                Clear dates
              </button>
            )}
          </div>

          {isOrdersLoading ? (
            <div className="p-12 text-center text-sm text-brand-text-secondary">Loading orders...</div>
          ) : displayedOrders.length === 0 ? (
            <div className="p-12 text-center bg-brand-bg-surface rounded-card border border-brand-border-subtle">
              <p className="font-serif font-bold text-lg text-brand-text-primary">No {orderFilter} orders</p>
              <p className="text-sm text-brand-text-secondary mt-1">Orders will appear here when they are received.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedOrders.map((order) => (
                <article key={order.id} className="bg-brand-bg-surface rounded-card border border-brand-border-subtle p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif font-bold text-lg text-brand-text-primary">{order.orderNumber}</h3>
                        <span className="px-2 py-0.5 rounded-full bg-brand-bg-elevated text-[10px] font-bold uppercase tracking-wider text-brand-text-secondary">
                          {order.status === 'new' ? 'Pending' : order.status.replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] text-brand-text-secondary uppercase">{order.orderSource}</span>
                      </div>
                      <p className="text-sm text-brand-text-primary mt-1">{order.customerName} · {order.customerPhone}</p>
                      <p className="text-xs text-brand-text-secondary mt-1">{order.deliveryAddress}</p>
                      <span className={`inline-flex mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        order.paymentStatus === 'collected'
                          ? 'badge-success'
                          : 'bg-brand-status-warning/10 text-brand-status-warning border border-brand-status-warning/30'
                      }`}>
                        Payment: {order.paymentStatus} · Paid {formatKoboToNaira(order.amountPaidKobo)} · Due {formatKoboToNaira(order.amountDueKobo)}
                      </span>
                      {order.deliveryFeePaymentMethod === 'on_delivery' && (
                        <span className="inline-flex mt-2 ml-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-brand-bg-elevated text-brand-text-secondary">
                          Delivery fee on delivery
                        </span>
                      )}
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-serif font-bold text-lg text-brand-text-primary">{formatKoboToNaira(order.totalKobo)}</p>
                      <p className="text-[11px] text-brand-text-secondary">{new Date(order.createdAt).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="border-t border-brand-border-subtle pt-3 text-xs text-brand-text-secondary space-y-1">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-3">
                        <span>{item.quantity}× {item.productName}</span>
                        <span className="tabular-nums">{formatKoboToNaira(item.unitPriceKobo * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  {!['delivered', 'cancelled'].includes(order.status) && (
                    <div className="flex flex-wrap gap-2 border-t border-brand-border-subtle pt-3">
                      {order.paymentStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() => requestConfirmation({
                            title: 'Confirm payment received',
                            message: `Have you confirmed the bank transfer for ${order.orderNumber}?`,
                            confirmLabel: 'Yes, mark received',
                            onConfirm: () => handlePaymentStatus(order),
                          })}
                          className="px-3 py-2 rounded-brand bg-brand-status-warning text-white text-xs font-semibold hover:opacity-90"
                        >
                          Mark transfer received
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => requestConfirmation({
                          title: 'Mark order as delivered?',
                          message: `This confirms that ${order.orderNumber} has reached the customer.`,
                          confirmLabel: 'Yes, mark delivered',
                          onConfirm: () => handleOrderStatus(order, 'delivered'),
                        })}
                        className="px-3 py-2 rounded-brand bg-brand-status-success text-white text-xs font-semibold hover:opacity-90"
                      >
                        Mark delivered
                      </button>
                      <button
                        type="button"
                        onClick={() => requestConfirmation({
                          title: 'Cancel this order?',
                          message: `Are you sure you want to cancel ${order.orderNumber}?`,
                          confirmLabel: 'Yes, cancel order',
                          onConfirm: () => handleOrderStatus(order, 'cancelled'),
                        })}
                        className="px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary"
                      >
                        Cancel order
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(order);
                      setAdminNoteDraft(order.adminNote || '');
                    }}
                    className="text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary underline underline-offset-2"
                  >
                    View full order details
                  </button>
                </article>
              ))}
            </div>
          )}
          {!isOrdersLoading && orderTotal > 25 && (
            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-xs text-brand-text-secondary">Page {orderPage} of {orderPageCount} ({orderTotal} orders)</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={orderPage === 1}
                  onClick={() => loadOrders(orderPage - 1)}
                  className="px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={orderPage >= orderPageCount}
                  onClick={() => loadOrders(orderPage + 1)}
                  className="px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      ) : dashboardSection === 'menu' ? (
        <>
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

      {errorMessage && <div className="alert-danger p-3 rounded-brand border text-sm">{errorMessage}</div>}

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
                      onClick={() => requestConfirmation({
                        title: product.isAvailable ? 'Mark dish as sold out?' : 'Put dish back in stock?',
                        message: product.isAvailable
                          ? `${product.name} will no longer be available to customers.`
                          : `${product.name} will become available to customers.`,
                        confirmLabel: product.isAvailable ? 'Yes, mark sold out' : 'Yes, put in stock',
                        onConfirm: () => handleToggleStock(product),
                      })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors disabled:opacity-50 ${
                        product.isAvailable ? 'badge-success' : 'badge-danger'
                      }`}
                      title="Click to toggle availability"
                    >
                      {product.isAvailable ? (
                        <>
                          <ToggleRight className="w-3.5 h-3.5" />
                          <span>In Stock</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="w-3.5 h-3.5" />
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
                      onClick={() => requestConfirmation({
                        title: 'Restore this dish?',
                        message: `${product.name} will return to the customer storefront.`,
                        confirmLabel: 'Yes, restore dish',
                        onConfirm: () => handleRestore(product),
                      })}
                      className="badge-success flex items-center justify-center gap-1.5 py-2 rounded-brand border text-xs font-semibold transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Restore
                    </button>
                  ) : (
                    <button
                      onClick={() => requestConfirmation({
                        title: 'Archive this dish?',
                        message: `${product.name} will disappear from the customer storefront.`,
                        confirmLabel: 'Yes, archive dish',
                        onConfirm: () => handleArchive(product),
                      })}
                      className="badge-danger flex items-center justify-center gap-1.5 py-2 rounded-brand border text-xs font-semibold transition-colors"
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

        </>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-serif font-bold text-2xl text-brand-text-primary">Invited administrators</h2>
              <p className="text-sm text-brand-text-secondary mt-1">
                Pending users must accept their invitation and create a password before signing in.
              </p>
            </div>
            <button
              type="button"
              onClick={loadAdminUsers}
              disabled={isAdminUsersLoading}
              className="self-start inline-flex items-center gap-1.5 px-3 py-2 rounded-brand border border-brand-border-subtle text-xs font-semibold text-brand-text-secondary hover:text-brand-text-primary disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isAdminUsersLoading ? 'animate-spin' : ''}`} />
              Refresh users
            </button>
          </div>

          {isAdminUsersLoading ? (
            <div className="p-12 text-center text-sm text-brand-text-secondary">Loading admin users...</div>
          ) : adminUsers.length === 0 ? (
            <div className="p-12 text-center bg-brand-bg-surface rounded-card border border-brand-border-subtle">
              <Users className="w-8 h-8 mx-auto mb-2 text-brand-text-secondary/60" />
              <p className="font-serif font-bold text-lg text-brand-text-primary">No invited admins found</p>
            </div>
          ) : (
            <div className="overflow-x-auto bg-brand-bg-surface rounded-card border border-brand-border-subtle">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-brand-border-subtle bg-brand-bg-elevated/60">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-brand-text-secondary">Name</th>
                    <th className="px-4 py-3 font-semibold text-brand-text-secondary">Email</th>
                    <th className="px-4 py-3 font-semibold text-brand-text-secondary">Status</th>
                    <th className="px-4 py-3 font-semibold text-brand-text-secondary">Last sign-in</th>
                    <th className="px-4 py-3 font-semibold text-brand-text-secondary">Access</th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.map((admin) => (
                    <tr key={admin.id} className="border-b last:border-b-0 border-brand-border-subtle">
                      <td className="px-4 py-3 font-semibold text-brand-text-primary">{admin.fullName}</td>
                      <td className="px-4 py-3 text-brand-text-secondary">{admin.email}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
                          admin.status === 'active'
                            ? 'badge-success'
                            : admin.status === 'pending'
                              ? 'bg-brand-status-warning/10 text-brand-status-warning border-brand-status-warning/30'
                              : 'badge-danger'
                        }`}>
                          {admin.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-brand-text-secondary">
                        {admin.lastSignInAt ? new Date(admin.lastSignInAt).toLocaleString() : 'Not signed in'}
                      </td>
                      <td className="px-4 py-3">
                        {admin.id === staff?.id ? (
                          <span className="text-[11px] text-brand-text-secondary">Current account</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => requestAdminStatusChange(admin)}
                            disabled={isUpdatingAdminId === admin.id}
                            className={`px-2.5 py-1.5 rounded-brand border text-[11px] font-semibold disabled:opacity-50 ${
                              admin.isActive
                                ? 'text-brand-status-danger border-brand-status-danger/30 hover:bg-brand-status-danger/10'
                                : 'text-brand-status-success border-brand-status-success/30 hover:bg-brand-status-success/10'
                            }`}
                          >
                            {isUpdatingAdminId === admin.id ? 'Saving...' : admin.isActive ? 'Deactivate' : 'Reactivate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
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

              <div className="space-y-1.5">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-brand-text-primary">Price (₦)</label>
                  <input required type="number" min="0" step="0.01" value={form.priceNaira} onChange={(event) => setForm({ ...form, priceNaira: event.target.value })} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm focus:outline-none focus:border-brand-text-primary" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-brand-text-primary">Description</label>
                <textarea required rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm resize-y focus:outline-none focus:border-brand-text-primary" />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-brand-text-primary">Meal photo <span className="font-normal text-brand-text-secondary">(optional)</span></label>
                <div className="relative">
                  <ImagePlus className="w-4 h-4 text-brand-text-secondary absolute left-3 top-3" />
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      if (!file) return;
                      if (file.size > 5 * 1024 * 1024) {
                        setErrorMessage('Meal photos must be 5MB or smaller.');
                        event.target.value = '';
                        return;
                      }
                      setErrorMessage('');
                      setImageFile(file);
                      setImagePreview(URL.createObjectURL(file));
                    }}
                    className="w-full pl-9 pr-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm file:mr-3 file:border-0 file:bg-transparent file:text-xs file:font-semibold file:text-brand-text-primary focus:outline-none focus:border-brand-text-primary"
                  />
                </div>
                {imagePreview && (
                  <img src={imagePreview} alt="Meal preview" className="mt-2 h-28 w-full rounded-brand object-cover border border-brand-border-subtle" />
                )}
                <p className="text-[11px] text-brand-text-secondary">PNG, JPG, or WebP up to 5MB.</p>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeEditor} className="px-4 py-2.5 rounded-brand border border-brand-border-subtle text-sm font-semibold text-brand-text-secondary">Cancel</button>
                <button type="submit" disabled={isSaving} className="px-5 py-2.5 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold disabled:opacity-50">{isSaving ? 'Saving...' : editingProduct ? 'Save changes' : 'Create dish'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-brand-bg-surface rounded-card border border-brand-border-subtle shadow-drawer">
            <div className="flex items-center justify-between p-5 border-b border-brand-border-subtle">
              <div>
                <h2 className="font-serif font-bold text-xl text-brand-text-primary">{selectedOrder.orderNumber}</h2>
                <p className="text-xs text-brand-text-secondary mt-1">Complete order details</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-1 text-brand-text-secondary hover:text-brand-text-primary" aria-label="Close"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div><p className="text-brand-text-secondary">Customer</p><p className="font-semibold text-brand-text-primary">{selectedOrder.customerName}</p></div>
                <div><p className="text-brand-text-secondary">Phone</p><p className="font-semibold text-brand-text-primary">{selectedOrder.customerPhone}</p></div>
                <div><p className="text-brand-text-secondary">Email</p><p className="font-semibold text-brand-text-primary break-all">{selectedOrder.customerEmail || 'Not provided'}</p></div>
                <div><p className="text-brand-text-secondary">Placed</p><p className="font-semibold text-brand-text-primary">{new Date(selectedOrder.createdAt).toLocaleString()}</p></div>
              </div>
              <div><p className="text-xs text-brand-text-secondary">Delivery address</p><p className="font-semibold text-brand-text-primary mt-1">{selectedOrder.deliveryAddress}</p></div>
              {selectedOrder.deliveryNotes && <div><p className="text-xs text-brand-text-secondary">Delivery notes</p><p className="text-brand-text-primary mt-1">{selectedOrder.deliveryNotes}</p></div>}
              <div className="border-t border-brand-border-subtle pt-3 space-y-2">
                {selectedOrder.items.map((item) => <div key={item.id} className="flex justify-between gap-3 text-xs"><span>{item.quantity}x {item.productName}</span><span>{formatKoboToNaira(item.unitPriceKobo * item.quantity)}</span></div>)}
              </div>
              <div className="border-t border-brand-border-subtle pt-3 grid grid-cols-2 gap-2 text-xs">
                <span className="text-brand-text-secondary">Subtotal</span><span className="text-right font-semibold">{formatKoboToNaira(selectedOrder.subtotalKobo)}</span>
                <span className="text-brand-text-secondary">Delivery fee</span><span className="text-right font-semibold">{formatKoboToNaira(selectedOrder.deliveryFeeKobo)}</span>
                <span className="font-semibold text-brand-text-primary">Total</span><span className="text-right font-bold text-brand-text-primary">{formatKoboToNaira(selectedOrder.totalKobo)}</span>
                <span className="text-brand-text-secondary">Paid</span><span className="text-right font-semibold">{formatKoboToNaira(selectedOrder.amountPaidKobo)}</span>
                <span className="text-brand-text-secondary">Amount due</span><span className="text-right font-semibold">{formatKoboToNaira(selectedOrder.amountDueKobo)}</span>
                {selectedOrder.deliveryFeePaymentMethod === 'on_delivery' && <><span className="text-brand-text-secondary">Delivery fee to rider</span><span className="text-right font-semibold">{formatKoboToNaira(selectedOrder.deliveryFeeKobo)}</span></>}
              </div>
              <div className="border-t border-brand-border-subtle pt-3 space-y-2">
                <label className="text-xs font-semibold text-brand-text-secondary" htmlFor="admin-order-note">Internal admin note</label>
                <textarea
                  id="admin-order-note"
                  rows={3}
                  value={adminNoteDraft}
                  onChange={(event) => setAdminNoteDraft(event.target.value)}
                  placeholder="Transfer reference, customer request, or delivery issue"
                  className="w-full px-3 py-2 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-xs text-brand-text-primary resize-y focus:outline-none focus:border-brand-text-primary"
                />
                <button
                  type="button"
                  onClick={() => requestConfirmation({
                    title: 'Save this internal note?',
                    message: 'This note will be visible to Uloko admins on this order.',
                    confirmLabel: 'Yes, save note',
                    onConfirm: saveAdminNote,
                  })}
                  disabled={isSavingAdminNote}
                  className="px-3 py-2 rounded-brand bg-brand-text-primary text-brand-bg-surface text-xs font-semibold disabled:opacity-50"
                >
                  {isSavingAdminNote ? 'Saving...' : 'Save note'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-md bg-brand-bg-surface rounded-card border border-brand-border-subtle shadow-drawer">
            <div className="flex items-center justify-between p-5 border-b border-brand-border-subtle">
              <div>
                <h2 className="font-serif font-bold text-xl text-brand-text-primary">Invite admin</h2>
                <p className="text-xs text-brand-text-secondary mt-1">They will receive an email to create their password.</p>
              </div>
              <button onClick={() => setIsInviteOpen(false)} className="p-1 text-brand-text-secondary hover:text-brand-text-primary" aria-label="Close invite form"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleInviteAdmin} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-brand-text-primary">Full name</label>
                <input required minLength={2} value={inviteName} onChange={(event) => setInviteName(event.target.value)} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm focus:outline-none focus:border-brand-text-primary" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-brand-text-primary">Email address</label>
                <input required type="email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} className="w-full px-3 py-2.5 rounded-brand bg-brand-bg-elevated/50 border border-brand-border-subtle text-sm focus:outline-none focus:border-brand-text-primary" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setIsInviteOpen(false)} className="px-4 py-2.5 rounded-brand border border-brand-border-subtle text-sm font-semibold text-brand-text-secondary">Cancel</button>
                <button type="submit" disabled={isInviting} className="px-5 py-2.5 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold disabled:opacity-50">{isInviting ? 'Sending...' : 'Send invitation'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isInviteSent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-sm bg-brand-bg-surface rounded-card border border-brand-border-subtle shadow-drawer p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-brand-status-success/10 text-brand-status-success mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-xl text-brand-text-primary">Invitation sent</h2>
              <p className="text-sm text-brand-text-secondary mt-1">The new admin will receive an email to create their password.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsInviteSent(false)}
              className="w-full py-2.5 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold hover:opacity-90"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {confirmationAction && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4 py-6" role="dialog" aria-modal="true" aria-labelledby="confirmation-title">
          <div className="w-full max-w-sm bg-brand-bg-surface rounded-card border border-brand-border-subtle shadow-drawer p-6 space-y-4">
            <div>
              <h2 id="confirmation-title" className="font-serif font-bold text-xl text-brand-text-primary">{confirmationAction.title}</h2>
              <p className="text-sm text-brand-text-secondary mt-2">{confirmationAction.message}</p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => setConfirmationAction(null)}
                className="px-4 py-2.5 rounded-brand border border-brand-border-subtle text-sm font-semibold text-brand-text-secondary disabled:opacity-50"
              >
                No
              </button>
              <button
                type="button"
                disabled={isConfirming}
                onClick={confirmAction}
                className="px-4 py-2.5 rounded-brand bg-brand-text-primary text-brand-bg-surface text-sm font-semibold disabled:opacity-50"
              >
                {isConfirming ? 'Processing...' : confirmationAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
