export type OrderStatus =
  | 'new'
  | 'cooking'
  | 'ready_for_dispatch'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'collected' | 'refunded' | 'failed';

export type FulfilmentType = 'delivery' | 'pickup';

export type OrderSource = 'website' | 'whatsapp' | 'phone';

export type StaffRole = 'owner' | 'manager' | 'kitchen_staff' | 'order_staff';

export interface DeliveryZone {
  id: string;
  name: string;
  feeKobo: number;
  estimatedMinMinutes: number;
  estimatedMaxMinutes: number;
  isActive: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  priceKobo: number; // Stored in minor units (kobo)
  imageUrl: string;
  isAvailable: boolean; // Realtime stock availability
  isArchived: boolean;
  tags?: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  productNameSnapshot: string;
  unitPriceKobo: number;
  quantity: number;
  subtotalKobo: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryZoneId: string;
  deliveryNotes?: string;
  fulfilmentType: FulfilmentType;
  orderSource: OrderSource;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: 'cash';
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItemRecord[];
}
