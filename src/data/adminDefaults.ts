import type {
  AdminModuleKey,
  AdminSettings,
  Coupon,
  DeliveryPartner,
  DeliveryStatus,
  KitConfig,
  SiteContent,
} from '../types'

export const DEFAULT_COUPONS: Coupon[] = [
  { code: 'NOTE10', percent: 10, label: '10% off your order', active: true },
  { code: 'WELCOME15', percent: 15, label: '15% welcome discount', active: true },
  { code: 'STUDY20', percent: 20, label: '20% student discount', active: true, minOrder: 20 },
]

export const DEFAULT_KIT_CONFIG: KitConfig = {
  boxes: [
    { id: 'mini', name: 'Mini box', slots: 4, price: 5, cols: 2, enabled: true },
    { id: 'classic', name: 'Classic box', slots: 6, price: 7, cols: 3, enabled: true },
    { id: 'deluxe', name: 'Deluxe box', slots: 8, price: 9, cols: 4, enabled: true },
  ],
  fullBoxDiscount: 10,
  labelPrice: 2,
  enabledColors: ['ink', 'olive', 'cream', 'sage'],
}

export const KIT_COLOR_OPTIONS = [
  { id: 'ink', name: 'Ink', hex: '#0b0b0b' },
  { id: 'olive', name: 'Olive', hex: '#b9b08a' },
  { id: 'cream', name: 'Cream', hex: '#e9e1c9' },
  { id: 'sage', name: 'Sage', hex: '#9fb59b' },
]

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroBadge: 'New season drop',
  heroHeadline: 'Stationery, built around the way you work.',
  heroSubtitle:
    'Beautiful notebooks, pens and desk tools. Build your own kit, let us generate a study kit for you, or get a surprise in the post every month.',
  heroPrimaryCta: 'Shop the collection',
  heroSecondaryCta: 'Build a custom kit',
  aboutHeadline: 'Modern stationery designed around the way you work',
  aboutDescription:
    'NoteBox started with a simple idea: finding reliable notebooks, pens and desk tools shouldn’t require digging through hundreds of mismatched listings. We curate cohesive essentials and give you smart tools to bundle them your way.',
  supportEmail: 'hello@notebox.shop',
}

export const MAX_DELIVERY_PARTNERS = 4

export const DEMO_DELIVERY_PARTNER = {
  email: 'swift@notebox.delivery',
  password: 'delivery123',
}

export const DEFAULT_DELIVERY_PARTNERS: DeliveryPartner[] = [
  {
    id: 'dp_swift',
    name: 'SwiftPost Express',
    email: 'swift@notebox.delivery',
    phone: '+1 (800) 555-0142',
    region: 'North & Central Zone',
    active: true,
    createdAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'dp_green',
    name: 'GreenCycle Couriers',
    email: 'green@notebox.delivery',
    phone: '+1 (800) 555-0188',
    region: 'Metro Eco Zone',
    active: true,
    createdAt: '2026-01-12T09:00:00.000Z',
  },
]

export const PARTNER_DELIVERY_STATUSES: DeliveryStatus[] = [
  'assigned',
  'picked_up',
  'out_for_delivery',
  'delivered',
  'failed',
]

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  assigned: 'Assigned',
  picked_up: 'Picked Up',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  failed: 'Failed',
  awaiting_pickup: 'Awaiting pickup',
  in_transit: 'In transit',
  delayed: 'Delayed',
}

export const ALL_ADMIN_MODULES: { id: AdminModuleKey; label: string }[] = [
  { id: 'overview', label: 'Dashboard & Analytics' },
  { id: 'products', label: 'Products' },
  { id: 'orders', label: 'Orders' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'customers', label: 'Customers' },
  { id: 'kits', label: 'Custom Kits' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'coupons', label: 'Offers & Coupons' },
  { id: 'reviews', label: 'Reviews & Feedback' },
  { id: 'content', label: 'Website Content' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'settings', label: 'Settings & Permissions' },
]

const allTrue = (): Record<AdminModuleKey, boolean> => ({
  overview: true,
  products: true,
  orders: true,
  inventory: true,
  customers: true,
  kits: true,
  subscriptions: true,
  coupons: true,
  reviews: true,
  content: true,
  delivery: true,
  settings: true,
})

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  storeName: 'NoteBox',
  supportEmail: 'hello@notebox.shop',
  freeShippingOver: 50,
  flatShipping: 5,
  lowStockThreshold: 10,
  maintenanceBanner: '',
  roles: [
    {
      id: 'role_admin',
      name: 'Store Admin',
      description: 'Full access to store operations, team roles, and configuration.',
      permissions: allTrue(),
    },
    {
      id: 'role_ops',
      name: 'Operations Manager',
      description: 'Manages catalogue, stock levels, orders, kits, and delivery partners.',
      permissions: {
        ...allTrue(),
        content: false,
        settings: false,
      },
    },
    {
      id: 'role_support',
      name: 'Support & Content Editor',
      description: 'Handles reviews, customer support, offers, and website content.',
      permissions: {
        overview: true,
        products: false,
        orders: true,
        inventory: false,
        customers: true,
        kits: false,
        subscriptions: true,
        coupons: true,
        reviews: true,
        content: true,
        delivery: false,
        settings: false,
      },
    },
    {
      id: 'role_delivery',
      name: 'Delivery Coordinator',
      description: 'Assigns couriers, updates tracking numbers, and manages dispatch status.',
      permissions: {
        overview: true,
        products: false,
        orders: true,
        inventory: false,
        customers: false,
        kits: false,
        subscriptions: false,
        coupons: false,
        reviews: false,
        content: false,
        delivery: true,
        settings: false,
      },
    },
  ],
}
