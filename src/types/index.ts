/**
 * Core domain TypeScript types shared across customer storefront,
 * admin kitchen dashboard, and Supabase service layers.
 * All monetary amounts use minor units (kobo, where 100 kobo = ₦1).
 */

/** Lifecycle states for a customer or manual kitchen order. */
export type OrderStatus =
  | 'new'
  | 'cooking'
  | 'ready_for_dispatch'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

/** Payment collection states tracked by the kitchen/admin dashboard. */
export type PaymentStatus = 'pending' | 'partially_paid' | 'collected' | 'refunded' | 'failed';

/** Whether the customer pays the delivery fee upfront with the order or directly to the rider. */
export type DeliveryFeePaymentMethod = 'with_order' | 'on_delivery';

/** Supported fulfilment modes (currently delivery-only). */
export type FulfilmentType = 'delivery';

/** Origin channel where the order was placed. */
export type OrderSource = 'website' | 'whatsapp' | 'phone';

/** Geographic delivery zone pricing and ETA metadata. */
export interface DeliveryZone {
  id: string;
  name: string;
  feeKobo: number;
  estimatedMinMinutes: number;
  estimatedMaxMinutes: number;
  isActive: boolean;
}

/** A menu item (meal) displayed on the storefront and managed in the kitchen dashboard. */
export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceKobo: number; // Stored in minor units (kobo)
  imageUrl: string;
  isAvailable: boolean; // Realtime stock availability
  isArchived: boolean;
}

/** Line item stored in the client-side shopping cart before checkout. */
export interface CartItem {
  product: Product;
  quantity: number;
}

/** Persisted snapshot of an ordered item, preserving price and name at order time. */
export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  productNameSnapshot: string;
  unitPriceKobo: number;
  quantity: number;
  subtotalKobo: number;
}

/** Full order record returned from Supabase or created at checkout. */
export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  fulfilmentType: FulfilmentType;
  orderSource: OrderSource;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryFeePaymentMethod: DeliveryFeePaymentMethod;
  paymentMethod: 'cash';
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}
