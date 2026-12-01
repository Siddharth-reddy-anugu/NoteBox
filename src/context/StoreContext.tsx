import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_COUPONS,
  DEFAULT_DELIVERY_PARTNERS,
  DEFAULT_KIT_CONFIG,
  DEFAULT_SITE_CONTENT,
  DELIVERY_STATUS_LABELS,
  MAX_DELIVERY_PARTNERS,
} from '../data/adminDefaults'
import { INTERVALS, MYSTERY_TIERS, PLANS, planPrice, type Plan } from '../data/plans'
import { SEED_PRODUCTS, SEED_REVIEWS } from '../data/products'
import { pickMystery } from '../lib/mystery'
import { navigate } from '../lib/router'
import { useLocal } from '../lib/storage'
import { supabase } from '../lib/supabase'
import {
  deleteSupabaseDeliveryPartner,
  fetchSupabaseDeliveryPartners,
  fetchSupabaseOrders,
  insertSupabaseDeliveryEvent,
  upsertSupabaseDeliveryPartner,
  upsertSupabaseOrder,
} from '../lib/supabaseDb'
import { addDays, calcTotals, round2, uid } from '../lib/utils'
import type {
  Address,
  AdminSettings,
  CartLine,
  Collection,
  Coupon,
  CustomerMeta,
  DeliveryEvent,
  DeliveryPartner,
  DeliveryStatus,
  Interval,
  KitConfig,
  Order,
  OrderStatus,
  Product,
  Review,
  SiteContent,
  SubStatus,
  Subscription,
  SupportMessage,
} from '../types'
import { useAuth } from './AuthContext'

export interface Toast {
  id: string
  message: string
  tone: 'ok' | 'error'
}

export interface PlaceOrderInput {
  address: Address
  payment: string
  coupon?: string
  note?: string
}

interface Store {
  products: Product[]
  saveProduct: (p: Product) => void
  deleteProduct: (id: string) => void
  resetProducts: () => void
  adjustStock: (id: string, stock: number) => void

  cart: CartLine[]
  cartCount: number
  cartSubtotal: number
  addToCart: (p: Product, qty?: number, variant?: string) => void
  addLine: (line: Omit<CartLine, 'lineId'>) => void
  setQty: (lineId: string, qty: number) => void
  removeLine: (lineId: string) => void
  clearCart: () => void

  requireLogin: (message: string) => void
  wishlist: string[]
  toggleWish: (productId: string) => void
  collections: Collection[]
  createCollection: (name: string) => string
  deleteCollection: (id: string) => void
  toggleInCollection: (collectionId: string, productId: string) => void

  orders: Order[]
  myOrders: Order[]
  placeOrder: (input: PlaceOrderInput) => Order | null
  setOrderStatus: (id: string, status: OrderStatus) => void
  revealLine: (orderId: string, lineId: string) => void

  deliveryPartners: DeliveryPartner[]
  myDeliveryPartner: DeliveryPartner | null
  myAssignedOrders: Order[]
  saveDeliveryPartner: (p: DeliveryPartner, password?: string) => Promise<{ error?: string }>
  deleteDeliveryPartner: (id: string) => Promise<void>
  assignDelivery: (orderId: string, partnerId: string, trackingNumber: string, estimatedDelivery?: string) => void
  updateDelivery: (orderId: string, status: DeliveryStatus, note: string) => boolean

  subs: Subscription[]
  mySubs: Subscription[]
  plans: Plan[]
  savePlan: (p: Plan) => void
  subscribe: (planId: string, interval: Interval, address: Address) => Subscription | null
  setSubStatus: (id: string, status: SubStatus) => void
  setSubNextDelivery: (id: string, nextDelivery: string) => void

  reviews: Review[]
  addReview: (productId: string, rating: number, text: string) => void
  toggleReviewHidden: (id: string) => void
  replyToReview: (id: string, reply: string) => void
  deleteReview: (id: string) => void

  coupons: Coupon[]
  saveCoupon: (c: Coupon) => void
  deleteCoupon: (code: string) => void

  kitConfig: KitConfig
  saveKitConfig: (cfg: KitConfig) => void
  resetKitConfig: () => void

  supportMessages: SupportMessage[]
  addSupportMessage: (name: string, email: string, message: string) => void
  updateSupportMessage: (id: string, patch: Partial<SupportMessage>) => void

  siteContent: SiteContent
  saveSiteContent: (c: SiteContent) => void
  resetSiteContent: () => void

  customerMeta: Record<string, CustomerMeta>
  saveCustomerMeta: (meta: CustomerMeta) => void

  adminSettings: AdminSettings
  saveAdminSettings: (s: AdminSettings) => void
  resetAdminSettings: () => void

  address: Address | null
  saveAddress: (a: Address) => void

  toasts: Toast[]
  toast: (message: string, tone?: 'ok' | 'error') => void
  dismissToast: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user, createDeliveryAccount, removeDeliveryAccount } = useAuth()
  const uidKey = user?.id ?? 'guest'

  const [products, setProducts] = useLocal<Product[]>('nb_products_v1', SEED_PRODUCTS)
  const [cart, setCart] = useLocal<CartLine[]>('nb_cart', [])
  const [orders, setOrders] = useLocal<Order[]>('nb_orders', [])
  const [subs, setSubs] = useLocal<Subscription[]>('nb_subs', [])
  const [reviews, setReviews] = useLocal<Review[]>('nb_reviews', SEED_REVIEWS)
  const [coupons, setCoupons] = useLocal<Coupon[]>('nb_coupons', DEFAULT_COUPONS)
  const [kitConfig, setKitConfig] = useLocal<KitConfig>('nb_kit_config', DEFAULT_KIT_CONFIG)
  const [plans, setPlans] = useLocal<Plan[]>('nb_plans', PLANS)
  const [deliveryPartners, setDeliveryPartners] = useLocal<DeliveryPartner[]>('nb_delivery_partners', DEFAULT_DELIVERY_PARTNERS)
  const [supportMessages, setSupportMessages] = useLocal<SupportMessage[]>('nb_support_messages', [])
  const [siteContent, setSiteContent] = useLocal<SiteContent>('nb_site_content', DEFAULT_SITE_CONTENT)
  const [customerMeta, setCustomerMeta] = useLocal<Record<string, CustomerMeta>>('nb_customer_meta', {})
  const [adminSettings, setAdminSettings] = useLocal<AdminSettings>('nb_admin_settings', DEFAULT_ADMIN_SETTINGS)

  const [wishlist, setWishlist] = useLocal<string[]>(`nb_wish_${uidKey}`, [])
  const [collections, setCollections] = useLocal<Collection[]>(`nb_cols_${uidKey}`, [])
  const [address, setAddress] = useLocal<Address | null>(`nb_addr_${uidKey}`, null)
  const [toasts, setToasts] = useState<Toast[]>([])

  // Hydrate delivery partners and role-scoped orders from Supabase when configured.
  useEffect(() => {
    if (!supabase || !user) return
    let cancelled = false
    Promise.all([fetchSupabaseDeliveryPartners(), fetchSupabaseOrders()]).then(([dbPartners, dbOrders]) => {
      if (cancelled) return
      if (dbPartners && dbPartners.length > 0) setDeliveryPartners(dbPartners)
      if (dbOrders) setOrders(dbOrders)
    })
    return () => {
      cancelled = true
    }
  }, [user, setDeliveryPartners, setOrders])

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const toast = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    const id = uid('t')
    setToasts((t) => [...t.slice(-3), { id, message, tone }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  /* ------------------------------ products ------------------------------ */
  const saveProduct = useCallback(
    (p: Product) =>
      setProducts((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [p, ...prev])),
    [setProducts],
  )
  const deleteProduct = useCallback(
    (id: string) => setProducts((prev) => prev.filter((x) => x.id !== id)),
    [setProducts],
  )
  const resetProducts = useCallback(() => setProducts(SEED_PRODUCTS), [setProducts])
  const adjustStock = useCallback(
    (id: string, stock: number) =>
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, stock: Math.max(0, Math.round(stock)) } : p))),
    [setProducts],
  )

  /* -------------------------------- cart -------------------------------- */
  const addToCart = useCallback(
    (p: Product, qty = 1, variant?: string) => {
      if (p.stock <= 0) {
        toast('This item is out of stock.', 'error')
        return
      }
      setCart((prev) => {
        const existing = prev.find((l) => l.kind === 'product' && l.productId === p.id && l.variant === variant)
        if (existing) {
          const nextQty = Math.min(p.stock, existing.qty + qty)
          return prev.map((l) => (l.lineId === existing.lineId ? { ...l, qty: nextQty } : l))
        }
        return [
          ...prev,
          {
            lineId: uid('l'),
            kind: 'product',
            productId: p.id,
            name: p.name,
            price: p.price,
            qty: Math.min(p.stock, qty),
            image: p.image,
            variant,
          },
        ]
      })
      toast(`${p.name} added to cart`)
    },
    [setCart, toast],
  )

  const addLine = useCallback(
    (line: Omit<CartLine, 'lineId'>) => {
      setCart((prev) => [...prev, { ...line, lineId: uid('l') }])
      toast(`${line.name} added to cart`)
    },
    [setCart, toast],
  )

  const setQty = useCallback(
    (lineId: string, qty: number) =>
      setCart((prev) =>
        prev.map((l) => {
          if (l.lineId !== lineId) return l
          const stock = l.kind === 'product' ? (products.find((p) => p.id === l.productId)?.stock ?? 99) : 20
          return { ...l, qty: Math.max(1, Math.min(stock, qty)) }
        }),
      ),
    [setCart, products],
  )
  const removeLine = useCallback((lineId: string) => setCart((prev) => prev.filter((l) => l.lineId !== lineId)), [setCart])
  const clearCart = useCallback(() => setCart([]), [setCart])

  const cartCount = useMemo(() => cart.reduce((s, l) => s + l.qty, 0), [cart])
  const cartSubtotal = useMemo(() => round2(cart.reduce((s, l) => s + l.price * l.qty, 0)), [cart])

  /* ------------------------ wishlist and collections ------------------------ */
  const requireLogin = useCallback(
    (message: string) => {
      toast(message, 'error')
      navigate('/login?next=' + encodeURIComponent(window.location.hash.replace(/^#/, '') || '/'))
    },
    [toast],
  )

  const toggleWish = useCallback(
    (productId: string) => {
      if (!user) return requireLogin('Log in to save favourites.')
      setWishlist((prev) => (prev.includes(productId) ? prev.filter((x) => x !== productId) : [...prev, productId]))
    },
    [user, requireLogin, setWishlist],
  )

  const createCollection = useCallback(
    (name: string) => {
      const id = uid('c')
      setCollections((prev) => [...prev, { id, name: name.trim() || 'Untitled', productIds: [] }])
      return id
    },
    [setCollections],
  )
  const deleteCollection = useCallback(
    (id: string) => setCollections((prev) => prev.filter((c) => c.id !== id)),
    [setCollections],
  )
  const toggleInCollection = useCallback(
    (collectionId: string, productId: string) =>
      setCollections((prev) =>
        prev.map((c) =>
          c.id !== collectionId
            ? c
            : {
                ...c,
                productIds: c.productIds.includes(productId)
                  ? c.productIds.filter((x) => x !== productId)
                  : [...c.productIds, productId],
              },
        ),
      ),
    [setCollections],
  )

  /* -------------------------------- orders -------------------------------- */
  const placeOrder = useCallback(
    (input: PlaceOrderInput): Order | null => {
      if (!user || cart.length === 0) return null

      // Each mystery box gets its own randomly picked contents, hidden until the customer opens it.
      const lines: CartLine[] = cart.flatMap((l) => {
        if (l.kind !== 'mystery') return [l]
        const tier = MYSTERY_TIERS.find((t) => t.id === l.tier) ?? MYSTERY_TIERS[0]
        return Array.from({ length: l.qty }, () => ({
          ...l,
          lineId: uid('l'),
          qty: 1,
          contents: pickMystery(products, tier, l.theme ?? 'any'),
        }))
      })

      const subtotal = round2(lines.reduce((s, l) => s + l.price * l.qty, 0))
      const { percent, discount, shipping } = calcTotals(subtotal, input.coupon ?? '', coupons, {
        freeOver: adminSettings.freeShippingOver,
        flat: adminSettings.flatShipping,
      })
      const now = new Date().toISOString()
      const order: Order = {
        id: 'NB-' + Date.now().toString().slice(-6) + Math.floor(10 + Math.random() * 90),
        userId: user.id,
        email: user.email,
        createdAt: now,
        lines,
        subtotal,
        shipping,
        discount,
        total: round2(subtotal - discount + shipping),
        coupon: percent ? input.coupon?.toUpperCase() : undefined,
        status: 'processing',
        address: input.address,
        payment: input.payment,
        revealed: [],
        note: input.note,
        deliveryStatus: 'assigned',
        deliveryHistory: [
          { id: uid('ev'), timestamp: now, status: 'assigned', note: 'Order received and queued for packing' },
        ],
      }

      // Reduce stock for everything that ships.
      const dec = new Map<string, number>()
      const take = (id: string | undefined, n: number) => {
        if (id) dec.set(id, (dec.get(id) ?? 0) + n)
      }
      lines.forEach((l) => {
        if (l.kind === 'product') take(l.productId, l.qty)
        else l.contents?.forEach((id) => take(id, l.qty))
      })
      setProducts((prev) => prev.map((p) => (dec.has(p.id) ? { ...p, stock: Math.max(0, p.stock - (dec.get(p.id) ?? 0)) } : p)))

      setOrders((prev) => [order, ...prev])
      void upsertSupabaseOrder(order)
      setCart([])
      return order
    },
    [user, cart, products, coupons, adminSettings.freeShippingOver, adminSettings.flatShipping, setProducts, setOrders, setCart],
  )

  const setOrderStatus = useCallback(
    (id: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o
          const updated = { ...o, status }
          void upsertSupabaseOrder(updated)
          return updated
        }),
      )
    },
    [setOrders],
  )

  const revealLine = useCallback(
    (orderId: string, lineId: string) =>
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId && !o.revealed.includes(lineId) ? { ...o, revealed: [...o.revealed, lineId] } : o,
        ),
      ),
    [setOrders],
  )

  /* ------------------------------- delivery ------------------------------- */
  const myDeliveryPartner = useMemo(() => {
    if (!user || user.role !== 'delivery') return null
    return (
      deliveryPartners.find((p) => p.id === user.partnerId) ??
      deliveryPartners.find((p) => p.email.toLowerCase() === user.email.toLowerCase()) ??
      null
    )
  }, [user, deliveryPartners])

  const myAssignedOrders = useMemo(() => {
    if (!myDeliveryPartner) return []
    return orders.filter((o) => o.deliveryPartnerId === myDeliveryPartner.id && o.status !== 'cancelled')
  }, [orders, myDeliveryPartner])

  const saveDeliveryPartner = useCallback(
    async (p: DeliveryPartner, password?: string): Promise<{ error?: string }> => {
      if (user?.role !== 'admin') return { error: 'Admin access required.' }
      const email = p.email.trim().toLowerCase()
      const name = p.name.trim()
      if (name.length < 2) return { error: 'Enter a delivery partner name.' }
      if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Enter a valid email address.' }

      const isExisting = deliveryPartners.some((x) => x.id === p.id)
      if (!isExisting && deliveryPartners.length >= MAX_DELIVERY_PARTNERS) {
        return { error: `Maximum of ${MAX_DELIVERY_PARTNERS} delivery partners reached.` }
      }
      if (deliveryPartners.some((x) => x.email.toLowerCase() === email && x.id !== p.id)) {
        return { error: 'Another delivery partner already uses this email.' }
      }
      if (!isExisting && (!password || password.length < 6)) {
        return { error: 'Password must be at least 6 characters.' }
      }
      if (password && password.length < 6) {
        return { error: 'Password must be at least 6 characters.' }
      }

      let authUserId = p.authUserId
      if (password || !isExisting) {
        const res = await createDeliveryAccount({
          partnerId: p.id,
          name,
          email,
          password: password ?? '',
        })
        if (res.error) return { error: res.error }
        authUserId = res.authUserId ?? authUserId
      }

      const clean: DeliveryPartner = {
        ...p,
        name,
        email,
        authUserId,
        createdAt: p.createdAt ?? new Date().toISOString(),
      }

      const dbErr = await upsertSupabaseDeliveryPartner(clean)
      if (dbErr) return { error: dbErr }

      setDeliveryPartners((prev) => (isExisting ? prev.map((x) => (x.id === clean.id ? clean : x)) : [...prev, clean]))
      return {}
    },
    [user?.role, deliveryPartners, createDeliveryAccount, setDeliveryPartners],
  )

  const deleteDeliveryPartner = useCallback(
    async (id: string) => {
      if (user?.role !== 'admin') return
      const target = deliveryPartners.find((p) => p.id === id)
      await deleteSupabaseDeliveryPartner(id)
      setDeliveryPartners((prev) => prev.filter((p) => p.id !== id))
      if (target) removeDeliveryAccount(target.email)
    },
    [user?.role, deliveryPartners, removeDeliveryAccount, setDeliveryPartners],
  )

  const assignDelivery = useCallback(
    (orderId: string, partnerId: string, trackingNumber: string, estimatedDelivery?: string) => {
      if (user?.role !== 'admin') return
      const partner = deliveryPartners.find((p) => p.id === partnerId)
      if (!partner) return
      const now = new Date().toISOString()
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o
          const reassigned = o.deliveryPartnerId && o.deliveryPartnerId !== partner.id
          const ev: DeliveryEvent = {
            id: uid('ev'),
            timestamp: now,
            status: 'assigned',
            partnerName: partner.name,
            note: reassigned
              ? `Reassigned from ${o.deliveryPartnerName} to ${partner.name}${trackingNumber ? ` (${trackingNumber})` : ''}`
              : `Assigned to ${partner.name}${trackingNumber ? ` (${trackingNumber})` : ''}`,
          }
          const updated: Order = {
            ...o,
            deliveryPartnerId: partner.id,
            deliveryPartnerName: partner.name,
            trackingNumber: trackingNumber.trim(),
            estimatedDelivery: estimatedDelivery || o.estimatedDelivery,
            deliveryStatus: 'assigned',
            deliveryHistory: [ev, ...(o.deliveryHistory ?? [])],
          }
          void upsertSupabaseOrder(updated)
          void insertSupabaseDeliveryEvent(orderId, partner.id, ev, user.id)
          return updated
        }),
      )
    },
    [user, deliveryPartners, setOrders],
  )

  const updateDelivery = useCallback(
    (orderId: string, status: DeliveryStatus, note: string): boolean => {
      const target = orders.find((o) => o.id === orderId)
      if (!target) return false
      const isAdmin = user?.role === 'admin'
      const isAssignedPartner = user?.role === 'delivery' && myDeliveryPartner && target.deliveryPartnerId === myDeliveryPartner.id
      if (!isAdmin && !isAssignedPartner) {
        toast('You are not authorized to update this delivery.', 'error')
        return false
      }

      const now = new Date().toISOString()
      const label = DELIVERY_STATUS_LABELS[status] ?? status.replace(/_/g, ' ')
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o
          const ev: DeliveryEvent = {
            id: uid('ev'),
            timestamp: now,
            status,
            partnerName: o.deliveryPartnerName,
            note: note.trim() || `Delivery status updated to ${label}`,
          }
          let nextOrderStatus: OrderStatus = o.status
          if (status === 'delivered') nextOrderStatus = 'delivered'
          else if ((status === 'picked_up' || status === 'out_for_delivery' || status === 'in_transit') && o.status !== 'cancelled') {
            nextOrderStatus = 'shipped'
          }
          const updated: Order = {
            ...o,
            status: nextOrderStatus,
            deliveryStatus: status,
            deliveryHistory: [ev, ...(o.deliveryHistory ?? [])],
          }
          void upsertSupabaseOrder(updated)
          void insertSupabaseDeliveryEvent(orderId, o.deliveryPartnerId, ev, user?.id)
          return updated
        }),
      )
      return true
    },
    [orders, user, myDeliveryPartner, setOrders, toast],
  )

  /* ----------------------------- subscriptions ----------------------------- */
  const savePlan = useCallback(
    (plan: Plan) => setPlans((prev) => prev.map((p) => (p.id === plan.id ? plan : p))),
    [setPlans],
  )

  const subscribe = useCallback(
    (planId: string, interval: Interval, addr: Address): Subscription | null => {
      const plan = plans.find((p) => p.id === planId)
      if (!user || !plan) return null
      const cfg = INTERVALS.find((i) => i.id === interval) ?? INTERVALS[0]
      const price = planPrice(plan, interval)
      const now = new Date()
      const sub: Subscription = {
        id: uid('sub'),
        userId: user.id,
        email: user.email,
        planId: plan.id,
        planName: plan.name,
        interval,
        price,
        status: 'active',
        startedAt: now.toISOString(),
        nextDelivery: addDays(now, cfg.months * 30).toISOString(),
      }
      const order: Order = {
        id: 'NB-' + Date.now().toString().slice(-6) + Math.floor(10 + Math.random() * 90),
        userId: user.id,
        email: user.email,
        createdAt: now.toISOString(),
        lines: [
          {
            lineId: uid('l'),
            kind: 'subscription',
            name: `${plan.name} subscription (${cfg.label.toLowerCase()})`,
            price,
            qty: 1,
            details: ['First box ships within 3 days'],
          },
        ],
        subtotal: price,
        shipping: 0,
        discount: 0,
        total: price,
        status: 'processing',
        address: addr,
        payment: 'Subscription',
        revealed: [],
        deliveryStatus: 'awaiting_pickup',
        deliveryHistory: [
          { id: uid('ev'), timestamp: now.toISOString(), status: 'awaiting_pickup', note: 'First subscription crate scheduled' },
        ],
      }
      setSubs((prev) => [sub, ...prev])
      setOrders((prev) => [order, ...prev])
      return sub
    },
    [user, plans, setSubs, setOrders],
  )

  const setSubStatus = useCallback(
    (id: string, status: SubStatus) =>
      setSubs((prev) =>
        prev.map((s) =>
          s.id !== id
            ? s
            : {
                ...s,
                status,
                nextDelivery: status === 'active' ? addDays(new Date(), 7).toISOString() : s.nextDelivery,
              },
        ),
      ),
    [setSubs],
  )

  const setSubNextDelivery = useCallback(
    (id: string, nextDelivery: string) =>
      setSubs((prev) => prev.map((s) => (s.id === id ? { ...s, nextDelivery } : s))),
    [setSubs],
  )

  /* -------------------------------- reviews -------------------------------- */
  const addReview = useCallback(
    (productId: string, rating: number, text: string) => {
      if (!user) return requireLogin('Log in to write a review.')
      setReviews((prev) => [
        {
          id: uid('r'),
          productId,
          userId: user.id,
          name: user.name,
          rating,
          text: text.trim(),
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])
      toast('Thanks for your review!')
    },
    [user, requireLogin, setReviews, toast],
  )

  const toggleReviewHidden = useCallback(
    (id: string) => setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, hidden: !r.hidden } : r))),
    [setReviews],
  )

  const replyToReview = useCallback(
    (id: string, reply: string) =>
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, adminReply: reply.trim() || undefined } : r))),
    [setReviews],
  )

  const deleteReview = useCallback(
    (id: string) => setReviews((prev) => prev.filter((r) => r.id !== id)),
    [setReviews],
  )

  /* -------------------------------- coupons -------------------------------- */
  const saveCoupon = useCallback(
    (c: Coupon) => {
      const code = c.code.trim().toUpperCase()
      setCoupons((prev) => {
        const next = { ...c, code }
        return prev.some((x) => x.code === code) ? prev.map((x) => (x.code === code ? next : x)) : [next, ...prev]
      })
    },
    [setCoupons],
  )

  const deleteCoupon = useCallback(
    (code: string) => setCoupons((prev) => prev.filter((c) => c.code !== code)),
    [setCoupons],
  )

  /* ------------------------------- kit config ------------------------------ */
  const saveKitConfig = useCallback((cfg: KitConfig) => setKitConfig(cfg), [setKitConfig])
  const resetKitConfig = useCallback(() => setKitConfig(DEFAULT_KIT_CONFIG), [setKitConfig])

  /* ---------------------------- support & content -------------------------- */
  const addSupportMessage = useCallback(
    (name: string, email: string, message: string) =>
      setSupportMessages((prev) => [
        {
          id: uid('msg'),
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          createdAt: new Date().toISOString(),
          status: 'open',
        },
        ...prev,
      ]),
    [setSupportMessages],
  )

  const updateSupportMessage = useCallback(
    (id: string, patch: Partial<SupportMessage>) =>
      setSupportMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m))),
    [setSupportMessages],
  )

  const saveSiteContent = useCallback((c: SiteContent) => setSiteContent(c), [setSiteContent])
  const resetSiteContent = useCallback(() => setSiteContent(DEFAULT_SITE_CONTENT), [setSiteContent])

  /* --------------------------- customer & settings ------------------------- */
  const saveCustomerMeta = useCallback(
    (meta: CustomerMeta) => setCustomerMeta((prev) => ({ ...prev, [meta.email.toLowerCase()]: meta })),
    [setCustomerMeta],
  )

  const saveAdminSettings = useCallback((s: AdminSettings) => setAdminSettings(s), [setAdminSettings])
  const resetAdminSettings = useCallback(() => setAdminSettings(DEFAULT_ADMIN_SETTINGS), [setAdminSettings])

  const saveAddress = useCallback((a: Address) => setAddress(a), [setAddress])

  const myOrders = useMemo(() => orders.filter((o) => o.userId === user?.id), [orders, user])
  const mySubs = useMemo(() => subs.filter((s) => s.userId === user?.id), [subs, user])

  const value: Store = {
    products,
    saveProduct,
    deleteProduct,
    resetProducts,
    adjustStock,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    addLine,
    setQty,
    removeLine,
    clearCart,
    requireLogin,
    wishlist,
    toggleWish,
    collections,
    createCollection,
    deleteCollection,
    toggleInCollection,
    orders,
    myOrders,
    placeOrder,
    setOrderStatus,
    revealLine,
    deliveryPartners,
    myDeliveryPartner,
    myAssignedOrders,
    saveDeliveryPartner,
    deleteDeliveryPartner,
    assignDelivery,
    updateDelivery,
    subs,
    mySubs,
    plans,
    savePlan,
    subscribe,
    setSubStatus,
    setSubNextDelivery,
    reviews,
    addReview,
    toggleReviewHidden,
    replyToReview,
    deleteReview,
    coupons,
    saveCoupon,
    deleteCoupon,
    kitConfig,
    saveKitConfig,
    resetKitConfig,
    supportMessages,
    addSupportMessage,
    updateSupportMessage,
    siteContent,
    saveSiteContent,
    resetSiteContent,
    customerMeta,
    saveCustomerMeta,
    adminSettings,
    saveAdminSettings,
    resetAdminSettings,
    address,
    saveAddress,
    toasts,
    toast,
    dismissToast,
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
