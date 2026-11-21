import React, { useState, useEffect, useMemo, useRef } from 'react';
import { INITIAL_PRODUCTS } from '@/data/mockData';
import { fetchProducts, toggleProductStock } from '@/services/menuService';
import {
  fetchLiveOrders,
  updateOrderStatus,
  subscribeToOrders,
  LiveKitchenOrder,
} from '@/services/orderService';
import { useAuth } from '@/context/AuthContext';
import { formatKoboToNaira } from '@/utils/formatters';
import { playKitchenBellChime } from '@/utils/sound';
import { ManualOrderModal } from '@/components/admin/ManualOrderModal';
import { OrderStatus, Product } from '@/types';
import {
  Clock,
  Utensils,
  CheckCircle2,
  DollarSign,
  LogOut,
  User,
  PlusCircle,
  Search,
  MessageSquare,
  Globe,
  PhoneCall,
  Volume2,
  RefreshCw,
  MapPin,
  Store,
} from 'lucide-react';

export const KitchenDashboardPage: React.FC = () => {
  const { staff, logout } = useAuth();
  const [orders, setOrders] = useState<LiveKitchenOrder[]>([]);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory'>('orders');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [isSoundMuted, setIsSoundMuted] = useState(false);

  // Track previous order count to chime only on genuine new incoming orders
  const prevOrderCountRef = useRef<number>(0);

  // Load orders and menu products
  const loadDashboardData = async () => {
    setIsLoadingOrders(true);
    try {
      const [fetchedOrders, fetchedProducts] = await Promise.all([
        fetchLiveOrders(),
        fetchProducts(),
      ]);

      setOrders(fetchedOrders);
      setProducts(fetchedProducts);
      prevOrderCountRef.current = fetchedOrders.length;
    } catch (err) {
      console.warn('Dashboard data fetch error:', err);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  useEffect(() => {
    loadDashboardData();

    // Realtime Supabase Subscription
    const unsubscribe = subscribeToOrders(() => {
      // Re-fetch orders when database table changes
      fetchLiveOrders().then((latestOrders) => {
        // If a new ticket was added, ring the kitchen bell!
        if (latestOrders.length > prevOrderCountRef.current) {
          if (!isSoundMuted) {
            playKitchenBellChime();
          }
        }
        prevOrderCountRef.current = latestOrders.length;
        setOrders(latestOrders);
      });
    });

    return () => {
      unsubscribe();
    };
  }, [isSoundMuted]);

  // Status progression action
  const handleAdvanceStatus = async (order: LiveKitchenOrder) => {
    let nextStatus: OrderStatus = order.status;
    if (order.status === 'new') nextStatus = 'cooking';
    else if (order.status === 'cooking') nextStatus = 'ready_for_dispatch';
    else if (order.status === 'ready_for_dispatch') nextStatus = 'out_for_delivery';
    else if (order.status === 'out_for_delivery') nextStatus = 'delivered';

    // Optimistic UI update
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
    );

    await updateOrderStatus(order.id, order.status, nextStatus, staff?.id);
  };

  // Stock availability toggle
  const handleStockToggle = async (productId: string) => {
    const targetProduct = products.find((p) => p.id === productId);
    if (!targetProduct) return;

    const nextState = !targetProduct.isAvailable;

    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, isAvailable: nextState } : p))
    );

    await toggleProductStock(productId, nextState);
  };

  // Filtered orders list
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q) ||
        o.deliveryAddress.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  // Live KPI metrics
  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled'
  ).length;

  const todayRevenueKobo = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalKobo, 0);

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'whatsapp':
        return (
          <span title="Source: WhatsApp">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
          </span>
        );
      case 'phone':
        return (
          <span title="Source: Phone Call">
            <PhoneCall className="w-3.5 h-3.5 text-blue-700" />
          </span>
        );
      default:
        return (
          <span title="Source: Website">
            <Globe className="w-3.5 h-3.5 text-brand-text-secondary" />
          </span>
        );
    }
  };

  const getBadge = (status: OrderStatus) => {
    switch (status) {
      case 'new':
        return { label: 'New Ticket', bg: 'bg-amber-100 text-amber-900 border-amber-300' };
      case 'cooking':
        return { label: 'Cooking', bg: 'bg-orange-100 text-orange-900 border-orange-300' };
      case 'ready_for_dispatch':
        return { label: 'Pack & Ready', bg: 'bg-blue-100 text-blue-900 border-blue-300' };
      case 'out_for_delivery':
        return { label: 'With Rider', bg: 'bg-purple-100 text-purple-900 border-purple-300' };
      case 'delivered':
        return { label: 'Delivered', bg: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
      case 'cancelled':
        return { label: 'Cancelled', bg: 'bg-gray-100 text-gray-800 border-gray-300' };
      default:
        return { label: status, bg: 'bg-gray-100 text-gray-800 border-gray-300' };
    }
  };

  const getButtonLabel = (status: OrderStatus, fulfilment: string) => {
    switch (status) {
      case 'new':
        return 'Start Cooking →';
      case 'cooking':
        return fulfilment === 'pickup' ? 'Ready for Pickup →' : 'Pack & Ready →';
      case 'ready_for_dispatch':
        return fulfilment === 'pickup' ? 'Confirm Handed Over ✓' : 'Dispatch Rider →';
      case 'out_for_delivery':
        return 'Confirm Delivered ✓';
      default:
        return 'Completed';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-brand-border-subtle pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-status-success animate-pulse" />
            <h1 className="font-serif font-bold text-2xl sm:text-3xl text-brand-text-primary">
              Kitchen Dispatch Command
            </h1>
          </div>
          <p className="text-xs text-brand-text-secondary mt-1">
            Realtime orders from website, WhatsApp and phone calls with live PostgreSQL sync.
          </p>
        </div>

        {/* Tab Controls & Staff Profile */}
        <div className="flex flex-wrap items-center gap-2">
          {staff && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-bg-surface border border-brand-border-subtle text-xs">
              <User className="w-3.5 h-3.5 text-brand-accent-primary" />
              <span className="font-semibold text-brand-text-primary">{staff.fullName}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-bg-elevated text-brand-accent-primary border border-brand-border-subtle">
                {staff.role.replace('_', ' ')}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1 bg-brand-bg-elevated p-1 rounded-full border border-brand-border-subtle">
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                activeTab === 'orders'
                  ? 'bg-brand-text-primary text-brand-bg-surface'
                  : 'text-brand-text-secondary hover:text-brand-text-primary'
              }`}
            >
              Live Queue ({activeOrdersCount})
            </button>
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                activeTab === 'inventory'
                  ? 'bg-brand-text-primary text-brand-bg-surface'
                  : 'text-brand-text-secondary hover:text-brand-text-primary'
              }`}
            >
              Stock Toggle
            </button>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-bg-surface hover:bg-brand-bg-elevated border border-brand-border-subtle text-xs font-medium text-brand-text-secondary hover:text-red-700 transition-colors"
            title="Sign out of staff dashboard"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Top KPI Strip (3 Cards as required by design.MD) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* KPI 1: Active Orders */}
        <div className="p-4 sm:p-5 rounded-card bg-brand-bg-surface border border-brand-border-subtle flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-text-secondary">
              Active In Kitchen
            </span>
            <div className="font-serif font-bold text-3xl text-brand-text-primary tabular-numbers">
              {activeOrdersCount}
            </div>
            <span className="text-[11px] text-brand-status-warning font-medium">
              Needs prep & dispatch
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-brand-bg-elevated flex items-center justify-center text-brand-accent-primary">
            <Utensils className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Today's Revenue */}
        <div className="p-4 sm:p-5 rounded-card bg-brand-bg-surface border border-brand-border-subtle flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-text-secondary">
              Today's Gross Sales
            </span>
            <div className="font-serif font-bold text-2xl sm:text-3xl text-brand-text-primary tabular-numbers">
              {formatKoboToNaira(todayRevenueKobo)}
            </div>
            <span className="text-[11px] text-brand-status-success font-medium">
              {orders.length} total orders recorded
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-brand-bg-elevated flex items-center justify-center text-brand-accent-primary">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Avg Prep Time */}
        <div className="p-4 sm:p-5 rounded-card bg-brand-bg-surface border border-brand-border-subtle flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-text-secondary">
              Target Prep Window
            </span>
            <div className="font-serif font-bold text-3xl text-brand-text-primary tabular-numbers">
              20–35m
            </div>
            <span className="text-[11px] text-brand-status-success font-medium">
              Within cloud kitchen SLA
            </span>
          </div>
          <div className="w-12 h-12 rounded-full bg-brand-bg-elevated flex items-center justify-center text-brand-accent-primary">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* View 1: Live Order Queue */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          
          {/* Action Bar: Filters + Search + Manual Entry */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            
            {/* Status Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {[
                { id: 'all', label: 'All Tickets' },
                { id: 'new', label: 'New' },
                { id: 'cooking', label: 'Cooking' },
                { id: 'ready_for_dispatch', label: 'Ready' },
                { id: 'out_for_delivery', label: 'Out with Rider' },
                { id: 'delivered', label: 'Delivered' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id as any)}
                  className={`flex-shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    statusFilter === tab.id
                      ? 'bg-brand-text-primary text-brand-bg-surface'
                      : 'bg-brand-bg-surface hover:bg-brand-bg-elevated text-brand-text-secondary border border-brand-border-subtle'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Right Tools: Search, Refresh, Sound & Manual Order */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-60">
                <Search className="w-3.5 h-3.5 text-brand-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search order #, customer, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-full bg-brand-bg-surface border border-brand-border-subtle text-xs text-brand-text-primary placeholder:text-brand-text-secondary focus:outline-none focus:border-brand-text-primary"
                />
              </div>

              <button
                onClick={loadDashboardData}
                className="p-1.5 rounded-full bg-brand-bg-surface border border-brand-border-subtle text-brand-text-secondary hover:text-brand-text-primary transition-colors"
                title="Refresh order queue"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingOrders ? 'animate-spin' : ''}`} />
              </button>

              <button
                onClick={() => setIsSoundMuted(!isSoundMuted)}
                className={`p-1.5 rounded-full border border-brand-border-subtle transition-colors ${
                  isSoundMuted
                    ? 'bg-brand-bg-surface text-gray-400'
                    : 'bg-brand-bg-elevated text-brand-accent-primary'
                }`}
                title={isSoundMuted ? 'Kitchen sound muted' : 'Kitchen chime active'}
              >
                <Volume2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsManualModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-text-primary hover:bg-black text-brand-bg-surface text-xs font-semibold transition-all active:scale-95 shadow-sm whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Log Offline Order</span>
              </button>
            </div>

          </div>

          {/* Ticket Grid */}
          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center bg-brand-bg-surface rounded-card border border-brand-border-subtle space-y-1">
              <p className="font-serif font-bold text-base text-brand-text-primary">
                No orders match your filter
              </p>
              <p className="text-xs text-brand-text-secondary">
                Orders placed by customers on the storefront or logged manually will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredOrders.map((order) => {
                const badge = getBadge(order.status);
                const isDelivered = order.status === 'delivered';
                const isCancelled = order.status === 'cancelled';

                return (
                  <div
                    key={order.id}
                    className={`p-4 rounded-card bg-brand-bg-surface border border-brand-border-subtle flex flex-col justify-between space-y-3 transition-shadow hover:shadow-subtle ${
                      isDelivered ? 'opacity-65' : ''
                    } ${order.status === 'new' ? 'ring-2 ring-brand-status-warning/40' : ''}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          {getSourceIcon(order.orderSource)}
                          <span className="font-mono text-xs font-bold text-brand-text-primary">
                            {order.orderNumber}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${badge.bg}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="text-xs">
                        <div className="font-bold text-brand-text-primary flex items-center justify-between">
                          <span>{order.customerName}</span>
                          <span className="text-[11px] font-normal text-brand-text-secondary">
                            {order.customerPhone}
                          </span>
                        </div>
                        <div className="text-brand-text-secondary flex items-center gap-1 mt-1 text-[11px]">
                          {order.fulfilmentType === 'pickup' ? (
                            <Store className="w-3 h-3 text-brand-accent-primary flex-shrink-0" />
                          ) : (
                            <MapPin className="w-3 h-3 text-brand-accent-primary flex-shrink-0" />
                          )}
                          <span className="truncate">{order.deliveryAddress}</span>
                        </div>
                      </div>

                      {/* Itemized List */}
                      <div className="pt-2 border-t border-brand-border-subtle/60 space-y-1">
                        {order.items.map((it) => (
                          <div key={it.id} className="text-xs text-brand-text-primary font-medium flex justify-between">
                            <span>{it.quantity}x {it.productName}</span>
                            <span className="tabular-numbers text-[11px] text-brand-text-secondary">
                              {formatKoboToNaira(it.unitPriceKobo * it.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.deliveryNotes && (
                        <div className="p-2 rounded bg-brand-bg-elevated/60 text-[11px] text-brand-text-secondary italic">
                          "{order.deliveryNotes}"
                        </div>
                      )}
                    </div>

                    {/* Order Total & Next Action Button */}
                    <div className="pt-3 border-t border-brand-border-subtle space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-brand-text-secondary">
                          {order.fulfilmentType === 'delivery' ? 'Total (Inc. Deliv):' : 'Total (Pickup):'}
                        </span>
                        <span className="font-bold text-brand-text-primary tabular-numbers">
                          {formatKoboToNaira(order.totalKobo)}
                        </span>
                      </div>

                      {!isDelivered && !isCancelled ? (
                        <button
                          onClick={() => handleAdvanceStatus(order)}
                          className="w-full py-2 px-3 rounded-brand bg-brand-text-primary hover:bg-black text-brand-bg-surface text-xs font-semibold transition-transform active:scale-95"
                        >
                          {getButtonLabel(order.status, order.fulfilmentType)}
                        </button>
                      ) : (
                        <div className="w-full py-1.5 text-center text-xs text-brand-status-success font-semibold flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{isCancelled ? 'Order Cancelled' : 'Completed'}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* View 2: Quick Stock Toggle Panel */}
      {activeTab === 'inventory' && (
        <div className="bg-brand-bg-surface rounded-card border border-brand-border-subtle p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif font-bold text-xl text-brand-text-primary">
                Menu Stock Availability
              </h2>
              <p className="text-xs text-brand-text-secondary mt-0.5">
                Toggling a dish immediately marks it as Sold Out on customer screens.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-bg-elevated border border-brand-border-subtle text-brand-text-secondary">
              {products.filter((p) => p.isAvailable).length} / {products.length} In Stock
            </span>
          </div>

          <div className="divide-y divide-brand-border-subtle/60">
            {products.map((product) => (
              <div
                key={product.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-12 h-12 object-cover rounded-brand border border-brand-border-subtle"
                  />
                  <div>
                    <h3 className="font-serif font-bold text-sm text-brand-text-primary">
                      {product.name}
                    </h3>
                    <p className="text-xs text-brand-accent-primary font-semibold tabular-numbers">
                      {formatKoboToNaira(product.priceKobo)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-bold ${
                      product.isAvailable
                        ? 'text-brand-status-success'
                        : 'text-red-700'
                    }`}
                  >
                    {product.isAvailable ? 'In Stock' : 'Sold Out'}
                  </span>

                  {/* Switch Control */}
                  <button
                    onClick={() => handleStockToggle(product.id)}
                    aria-label={`Toggle stock for ${product.name}`}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      product.isAvailable ? 'bg-brand-status-success' : 'bg-brand-border-subtle'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        product.isAvailable ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Order Creation Modal */}
      <ManualOrderModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        products={products}
        onOrderCreated={loadDashboardData}
      />

    </div>
  );
};
