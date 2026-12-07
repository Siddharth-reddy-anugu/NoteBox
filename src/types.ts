export type Role = 'user' | 'admin' | 'delivery'

export interface User {
  id: string
  email: string
  name: string
  role: Role
  partnerId?: string
}

export interface Product {
  id: string
  name: string
  category: string
  price: number
  oldPrice?: number
  rating: number
  reviews: number
  isNew?: boolean
  featured?: boolean
  image: string
  description: string
  features: string[]
  tags: string[]
  stock: number
  colors?: string[]
}

export type LineKind = 'product' | 'kit' | 'study' | 'mystery' | 'subscription'

export interface CartLine {
  lineId: string
  kind: LineKind
  productId?: string
  name: string
  price: number
  qty: number
  image?: string
  variant?: string
  /** Human readable notes, e.g. box colour or gift label. */
  details?: string[]
  /** Product ids that make up a kit, study kit or (after ordering) a mystery box. */
  contents?: string[]
  /** Mystery box tier id and preferred theme. */
  tier?: string
  theme?: string
}

export type OrderStatus = 'processing' | 'packed' | 'shipped' | 'delivered' | 'cancelled'

export type DeliveryStatus =
  | 'assigned'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'failed'
  | 'awaiting_pickup'
  | 'in_transit'
  | 'delayed'

export interface DeliveryEvent {
  id: string
  timestamp: string
  status: DeliveryStatus
  partnerName?: string
  note: string
}

export interface DeliveryPartner {
  id: string
  name: string
  email: string
  phone: string
  region: string
  active: boolean
  authUserId?: string
  createdAt?: string
}

export interface Address {
  fullName: string
  phone: string
  line1: string
  city: string
  state: string
  zip: string
  country: string
}

export interface Order {
  id: string
  userId: string
  email: string
  createdAt: string
  lines: CartLine[]
  subtotal: number
  shipping: number
  discount: number
  total: number
  coupon?: string
  status: OrderStatus
  address: Address
  payment: string
  paymentMethod?: 'card' | 'upi' | 'razorpay' | 'cod'
  paymentStatus?: 'pending' | 'verified' | 'cod'
  confirmationEmailSentAt?: string
  /** Line ids of mystery boxes the customer has already opened. */
  revealed: string[]
  note?: string
  deliveryPartnerId?: string
  deliveryPartnerName?: string
  trackingNumber?: string
  deliveryStatus?: DeliveryStatus
  estimatedDelivery?: string
  deliveryHistory?: DeliveryEvent[]
}

export type SubStatus = 'active' | 'paused' | 'cancelled'
export type Interval = 'monthly' | 'quarterly'

export interface Subscription {
  id: string
  userId: string
  email: string
  planId: string
  planName: string
  interval: Interval
  price: number
  status: SubStatus
  startedAt: string
  nextDelivery: string
}

export interface Review {
  id: string
  productId: string
  userId: string
  name: string
  rating: number
  text: string
  createdAt: string
  hidden?: boolean
  adminReply?: string
}

export interface Collection {
  id: string
  name: string
  productIds: string[]
}

export interface Coupon {
  code: string
  percent: number
  label: string
  active: boolean
  minOrder?: number
}

export interface KitBoxConfig {
  id: string
  name: string
  slots: number
  price: number
  cols: number
  enabled: boolean
}

export interface KitConfig {
  boxes: KitBoxConfig[]
  fullBoxDiscount: number
  labelPrice: number
  enabledColors: string[]
}

export interface SupportMessage {
  id: string
  name: string
  email: string
  message: string
  createdAt: string
  status: 'open' | 'resolved'
  adminNote?: string
}

export interface SiteContent {
  heroBadge: string
  heroHeadline: string
  heroSubtitle: string
  heroPrimaryCta: string
  heroSecondaryCta: string
  aboutHeadline: string
  aboutDescription: string
  supportEmail: string
}

export interface CustomerMeta {
  email: string
  tag: 'VIP' | 'Standard' | 'Blocked'
  note?: string
}

export type AdminModuleKey =
  | 'overview'
  | 'products'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'kits'
  | 'subscriptions'
  | 'coupons'
  | 'reviews'
  | 'content'
  | 'delivery'
  | 'settings'

export interface AdminRoleConfig {
  id: string
  name: string
  description: string
  permissions: Record<AdminModuleKey, boolean>
}

export interface AdminSettings {
  storeName: string
  supportEmail: string
  freeShippingOver: number
  flatShipping: number
  lowStockThreshold: number
  maintenanceBanner: string
  roles: AdminRoleConfig[]
}
