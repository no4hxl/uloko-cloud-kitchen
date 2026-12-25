export type OrderStatus =
  | 'new'
  | 'cooking'
  | 'ready_for_dispatch'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'partially_paid' | 'collected' | 'refunded' | 'failed';

export type DeliveryFeePaymentMethod = 'with_order' | 'on_delivery';

export type FulfilmentType = 'delivery';

export type OrderSource = 'website' | 'whatsapp' | 'phone';

export interface DeliveryZone {
  id: string;
  name: string;
  feeKobo: number;
  estimatedMinMinutes: number;
  estimatedMaxMinutes: number;
  isActive: boolean;
}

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
