import { Timestamp } from 'firebase/firestore';

export type UserRole =
  | 'customer'
  | 'admin'
  | 'order_processing'
  | 'delivery'
  | 'support'
  | 'inventory';

export type StaffRole =
  | 'admin'
  | 'order_processing'
  | 'delivery'
  | 'support'
  | 'inventory';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Ready for Delivery'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Failed Delivery'
  | 'Returned';

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Partially Paid'
  | 'Failed'
  | 'Refunded';

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'Mobile Money'
  | 'Bank Transfer';

export type MessageStatus = 'New' | 'In Progress' | 'Replied' | 'Resolved';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  photoURL: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  role: UserRole;
  newsletterOptIn: boolean;
  notificationsOptIn: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface StaffMember {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  role: StaffRole;
  active: boolean;
  departmentNote: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  subcategories?: string[];
  displayOrder: number;
  isActive: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface ProductVariation {
  id: string;
  label: string;
  color: string;
  storageOrSize: string;
  sku?: string;
  price: number;
  stock: number;
  isAvailable?: boolean;
  imageUrl: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  subcategory?: string;
  brand: string;
  shortDescription: string;
  description: string;
  specs?: ProductSpec[];
  warranty?: string;
  price: number;
  compareAtPrice: number;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string;
  images?: string[];
  variants: string[];
  variations?: ProductVariation[];
  rating: number;
  reviewCount: number;
  salesCount: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isActive: boolean;
  isDemoData?: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  price: number;
  compareAtPrice: number;
  imageUrl: string;
  categoryName: string;
  variant: string;
  color?: string;
  size?: string;
  variationSku?: string;
  variationId?: string;
  quantity: number;
  updatedAt?: Timestamp | Date | string;
}

export interface WishlistItem {
  productId: string;
  productName: string;
  price: number;
  compareAtPrice: number;
  imageUrl: string;
  categoryName: string;
  addedAt?: Timestamp | Date | string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  variant: string;
  color?: string;
  size?: string;
  variationSku?: string;
  variationId?: string;
  imageUrl: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  actorName: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry: string;
  shippingPostalCode: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  taxAmount: number;
  discountAmount: number;
  couponCode?: string;
  total: number;
  trackingNote: string;
  estimatedDelivery?: string;
  assignedProcessorId?: string;
  assignedProcessorName?: string;
  assignedDeliveryId?: string;
  assignedDeliveryName?: string;
  statusHistory?: OrderStatusEvent[];
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  recipientRole: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  linkPage: string;
  linkRef: string;
  createdAt?: Timestamp | Date | string;
}

export interface ContactMessage {
  id: string;
  userId?: string;
  fullName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  orderNumber?: string;
  status: MessageStatus;
  adminReply: string;
  repliedBy: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  value: number;
  minOrderAmount: number;
  active: boolean;
  usageCount: number;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  previousStock: number;
  newStock: number;
  delta: number;
  reason: string;
  actorName: string;
  createdAt?: Timestamp | Date | string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt?: Timestamp | Date | string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | Date | string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  announcementText: string;
  showAnnouncement: boolean;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  businessHours: string;
  storeAddress: string;
  currencySymbol: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  taxRatePercent: number;
  codEnabled: boolean;
  mobileMoneyEnabled: boolean;
  bankTransferEnabled: boolean;
  mobileMoneyInstructions: string;
  bankAccountInfo: string;
  updatedAt?: Timestamp | Date | string;
}

export type AdminSection =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'deliveries'
  | 'inventory'
  | 'messages'
  | 'customers'
  | 'staff'
  | 'coupons'
  | 'reports'
  | 'activity'
  | 'settings';

export type AppRoute =
  | { page: 'home' }
  | {
      page: 'shop';
      category?: string;
      subcategory?: string;
      brand?: string;
      search?: string;
      filter?: 'all' | 'featured' | 'bestseller' | 'new' | 'offers';
    }
  | { page: 'product'; productId: string }
  | { page: 'compare' }
  | { page: 'contact'; orderNumber?: string }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'order-confirmation'; orderId: string }
  | { page: 'track-order'; orderNumber?: string }
  | { page: 'wishlist' }
  | { page: 'login' }
  | { page: 'register' }
  | { page: 'forgot-password' }
  | { page: 'reset-password'; oobCode?: string }
  | { page: 'account'; tab?: 'profile' | 'orders' | 'wishlist' | 'cart' | 'settings' }
  | { page: 'admin'; section?: AdminSection };

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Failed Delivery',
  'Returned',
];

export const ORDER_FLOW_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending',
  'Paid',
  'Partially Paid',
  'Failed',
  'Refunded',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Mobile Money',
  'Bank Transfer',
  'Cash on Delivery',
];

export const STAFF_ROLES: { value: StaffRole; label: string; description: string }[] = [
  { value: 'admin', label: 'Admin', description: 'Full platform management and settings.' },
  { value: 'order_processing', label: 'Order Processing', description: 'Confirm, prepare, and mark assigned orders ready for delivery.' },
  { value: 'delivery', label: 'Delivery Staff', description: 'Manage assigned deliveries and mark orders delivered or failed.' },
  { value: 'support', label: 'Customer Support', description: 'Read, respond to, and resolve customer messages and order inquiries.' },
  { value: 'inventory', label: 'Inventory Staff', description: 'Adjust stock quantities, availability, and monitor low-stock alerts.' },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  order_processing: 'Order Processing Staff',
  delivery: 'Delivery Staff',
  support: 'Customer Support Staff',
  inventory: 'Inventory Staff',
};
