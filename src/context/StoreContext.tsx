'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
  decrementSupabaseStock,
  deleteSupabaseCoupon,
  deleteSupabaseDeliveryPartner,
  deleteSupabaseProduct,
  deleteSupabaseReview,
  fetchSupabaseCoupons,
  fetchSupabaseCustomerMeta,
  fetchSupabaseDeliveryPartners,
  fetchSupabaseOrders,
  fetchSupabaseProducts,
  fetchSupabaseReviews,
  fetchSupabaseStoreConfig,
  fetchSupabaseSubscriptions,
  fetchSupabaseSupportMessages,
  fetchSupabaseUserPrefs,
  insertSupabaseDeliveryEvent,
  revealSupabaseOrderLine,
  upsertSupabaseCoupon,
  upsertSupabaseCustomerMeta,
  upsertSupabaseDeliveryPartner,
  upsertSupabaseOrder,
  upsertSupabaseProduct,
  upsertSupabaseProducts,
  upsertSupabaseReview,
  upsertSupabaseStoreConfig,
  upsertSupabaseSubscription,
  upsertSupabaseSupportMessage,
  upsertSupabaseUserPrefs,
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
  paymentMethod?: 'card' | 'upi' | 'razorpay' | 'cod'
  paymentVerified?: boolean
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
  coupon: string
  setCoupon: (code: string) => void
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
  const [coupon, setCouponLocal] = useLocal<string>('nb_coupon', '')
  const [toasts, setToasts] = useState<Toast[]>([])
  const emailedOrdersRef = useRef<Set<string>>(new Set())

  const dismissToast = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const toast = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    const id = uid('t')
    setToasts((t) => [...t.slice(-3), { id, message, tone }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const persistDb = useCallback(
    (op: Promise<string | null>) => {
      void op.then((err) => {
        if (err) toast(`Database sync failed: ${err}`, 'error')
      })
    },
    [toast],
  )

  const triggerOrderConfirmationEmail = useCallback(
    async (order: Order) => {
      if (!order.email || order.confirmationEmailSentAt || emailedOrdersRef.current.has(order.id)) return
      const isCod = order.paymentMethod === 'cod' || order.payment === 'Cash on delivery'
      const isVerifiedOnline = order.paymentStatus === 'verified'
      if (!isCod && !isVerifiedOnline) return

      emailedOrdersRef.current.add(order.id)
      try {
        const session = supabase ? await supabase.auth.getSession() : null
        const accessToken = session?.data.session?.access_token
        const res = await fetch('/api/orders/confirm-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ order, accessToken }),
        })
        if (!res.ok) return
        const data = (await res.json()) as { sent?: boolean; sentAt?: string }
        if (data.sent && data.sentAt) {
          setOrders((prev) =>
            prev.map((o) => {
              if (o.id !== order.id) return o
              const updated = { ...o, confirmationEmailSentAt: data.sentAt }
              persistDb(upsertSupabaseOrder(updated))
              return updated
            }),
          )
        }
      } catch {
        // Email delivery failures must never break a placed order.
      }
    },
    [setOrders, persistDb],
  )

  const syncPrefs = useCallback(
    (patch: Partial<{ wishlist: string[]; collections: Collection[]; address: Address | null; cart: CartLine[]; coupon: string }>) => {
      if (!user) return
      persistDb(
        upsertSupabaseUserPrefs(user.id, {
          wishlist: patch.wishlist ?? wishlist,
          collections: patch.collections ?? collections,
          address: patch.address !== undefined ? patch.address : address,
          cart: patch.cart ?? cart,
          coupon: patch.coupon ?? coupon,
        }),
      )
    },
    [user, wishlist, collections, address, cart, coupon, persistDb],
  )

  // Hydrate public store data from Supabase on mount (and seed defaults if admin logs into an empty DB).
  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    Promise.all([
      fetchSupabaseProducts(),
      fetchSupabaseReviews(),
      fetchSupabaseCoupons(),
      fetchSupabaseStoreConfig(),
    ]).then(([dbProducts, dbReviews, dbCoupons, dbConfig]) => {
      if (cancelled) return
      if (dbProducts && dbProducts.length > 0) setProducts(dbProducts)
      else if (user?.role === 'admin') void upsertSupabaseProducts(SEED_PRODUCTS)

      if (dbReviews && dbReviews.length > 0) setReviews(dbReviews)
      else if (user?.role === 'admin') SEED_REVIEWS.forEach((r) => void upsertSupabaseReview(r))

      if (dbCoupons && dbCoupons.length > 0) setCoupons(dbCoupons)
      else if (user?.role === 'admin') DEFAULT_COUPONS.forEach((c) => void upsertSupabaseCoupon(c))

      if (dbConfig && Object.keys(dbConfig).length > 0) {
        if (dbConfig.kit_config) setKitConfig(dbConfig.kit_config as KitConfig)
        if (dbConfig.plans) setPlans(dbConfig.plans as Plan[])
        if (dbConfig.site_content) setSiteContent(dbConfig.site_content as SiteContent)
        if (dbConfig.admin_settings) setAdminSettings(dbConfig.admin_settings as AdminSettings)
      } else if (user?.role === 'admin') {
        void upsertSupabaseStoreConfig('kit_config', DEFAULT_KIT_CONFIG)
        void upsertSupabaseStoreConfig('plans', PLANS)
        void upsertSupabaseStoreConfig('site_content', DEFAULT_SITE_CONTENT)
        void upsertSupabaseStoreConfig('admin_settings', DEFAULT_ADMIN_SETTINGS)
      }
    })
    return () => {
      cancelled = true
    }
  }, [user?.role, setProducts, setReviews, setCoupons, setKitConfig, setPlans, setSiteContent, setAdminSettings])

  // Hydrate user/role-scoped data from Supabase when signed in.
  useEffect(() => {
    if (!supabase || !user) return
    let cancelled = false
    Promise.all([
      fetchSupabaseDeliveryPartners(),
      fetchSupabaseOrders(),
      fetchSupabaseSubscriptions(),
      fetchSupabaseUserPrefs(user.id),
      user.role === 'admin' ? fetchSupabaseSupportMessages() : Promise.resolve(null),
      user.role === 'admin' ? fetchSupabaseCustomerMeta() : Promise.resolve(null),
    ]).then(([dbPartners, dbOrders, dbSubs, dbPrefs, dbSupport, dbCustMeta]) => {
      if (cancelled) return
      if (dbPartners && dbPartners.length > 0) setDeliveryPartners(dbPartners)
      else if (user.role === 'admin') DEFAULT_DELIVERY_PARTNERS.forEach((p) => void upsertSupabaseDeliveryPartner(p))
      if (dbOrders) setOrders(dbOrders)
      if (dbSubs) setSubs(dbSubs)
      if (dbPrefs) {
        setWishlist(dbPrefs.wishlist)
        setCollections(dbPrefs.collections)
        setAddress(dbPrefs.address)
        if (dbPrefs.cart.length > 0) setCart(dbPrefs.cart)
        if (dbPrefs.coupon) setCouponLocal(dbPrefs.coupon)
      }
      if (dbSupport) setSupportMessages(dbSupport)
      if (dbCustMeta) setCustomerMeta(dbCustMeta)
    })
    return () => {
      cancelled = true
    }
  }, [
    user,
    setDeliveryPartners,
    setOrders,
    setSubs,
    setWishlist,
    setCollections,
    setAddress,
    setCart,
    setCouponLocal,
    setSupportMessages,
    setCustomerMeta,
  ])

  /* ------------------------------ products ------------------------------ */
  const saveProduct = useCallback(
    (p: Product) => {
      setProducts((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [p, ...prev]))
      persistDb(upsertSupabaseProduct(p))
    },
    [setProducts, persistDb],
  )
  const deleteProduct = useCallback(
    (id: string) => {
      setProducts((prev) => prev.filter((x) => x.id !== id))
      persistDb(deleteSupabaseProduct(id))
    },
    [setProducts, persistDb],
  )
  const resetProducts = useCallback(() => {
    setProducts(SEED_PRODUCTS)
    persistDb(upsertSupabaseProducts(SEED_PRODUCTS))
  }, [setProducts, persistDb])
  const adjustStock = useCallback(
    (id: string, stock: number) => {
      const nextStock = Math.max(0, Math.round(stock))
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== id) return p
          const updated = { ...p, stock: nextStock }
          persistDb(upsertSupabaseProduct(updated))
          return updated
        }),
      )
    },
    [setProducts, persistDb],
  )

  const setCoupon = useCallback(
    (code: string) => {
      setCouponLocal(code)
      syncPrefs({ coupon: code })
    },
    [setCouponLocal, syncPrefs],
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
        const next = existing
          ? prev.map((l) => (l.lineId === existing.lineId ? { ...l, qty: Math.min(p.stock, existing.qty + qty) } : l))
          : [
              ...prev,
              {
                lineId: uid('l'),
                kind: 'product' as const,
                productId: p.id,
                name: p.name,
                price: p.price,
                qty: Math.min(p.stock, qty),
                image: p.image,
                variant,
              },
            ]
        syncPrefs({ cart: next })
        return next
      })
      toast(`${p.name} added to cart`)
    },
    [setCart, syncPrefs, toast],
  )

  const addLine = useCallback(
    (line: Omit<CartLine, 'lineId'>) => {
      setCart((prev) => {
        const next = [...prev, { ...line, lineId: uid('l') }]
        syncPrefs({ cart: next })
        return next
      })
      toast(`${line.name} added to cart`)
    },
    [setCart, syncPrefs, toast],
  )

  const setQty = useCallback(
    (lineId: string, qty: number) =>
      setCart((prev) => {
        const next = prev.map((l) => {
          if (l.lineId !== lineId) return l
          const stock = l.kind === 'product' ? (products.find((p) => p.id === l.productId)?.stock ?? 99) : 20
          return { ...l, qty: Math.max(1, Math.min(stock, qty)) }
        })
        syncPrefs({ cart: next })
        return next
      }),
    [setCart, products, syncPrefs],
  )
  const removeLine = useCallback(
    (lineId: string) =>
      setCart((prev) => {
        const next = prev.filter((l) => l.lineId !== lineId)
        syncPrefs({ cart: next })
        return next
      }),
    [setCart, syncPrefs],
  )
  const clearCart = useCallback(() => {
    setCart([])
    syncPrefs({ cart: [] })
  }, [setCart, syncPrefs])

  const cartCount = useMemo(() => cart.reduce((s, l) => s + l.qty, 0), [cart])
  const cartSubtotal = useMemo(() => round2(cart.reduce((s, l) => s + l.price * l.qty, 0)), [cart])

  /* ------------------------ wishlist and collections ------------------------ */
  const requireLogin = useCallback(
    (message: string) => {
      toast(message, 'error')
      navigate('/login?next=' + encodeURIComponent(window.location.pathname || '/'))
    },
    [toast],
  )

  const toggleWish = useCallback(
    (productId: string) => {
      if (!user) return requireLogin('Log in to save favourites.')
      setWishlist((prev) => {
        const next = prev.includes(productId) ? prev.filter((x) => x !== productId) : [...prev, productId]
        syncPrefs({ wishlist: next })
        return next
      })
    },
    [user, requireLogin, setWishlist, syncPrefs],
  )

  const createCollection = useCallback(
    (name: string) => {
      const id = uid('c')
      setCollections((prev) => {
        const next = [...prev, { id, name: name.trim() || 'Untitled', productIds: [] }]
        syncPrefs({ collections: next })
        return next
      })
      return id
    },
    [setCollections, syncPrefs],
  )
  const deleteCollection = useCallback(
    (id: string) =>
      setCollections((prev) => {
        const next = prev.filter((c) => c.id !== id)
        syncPrefs({ collections: next })
        return next
      }),
    [setCollections, syncPrefs],
  )
  const toggleInCollection = useCallback(
    (collectionId: string, productId: string) =>
      setCollections((prev) => {
        const next = prev.map((c) =>
          c.id !== collectionId
            ? c
            : {
                ...c,
                productIds: c.productIds.includes(productId)
                  ? c.productIds.filter((x) => x !== productId)
                  : [...c.productIds, productId],
              },
        )
        syncPrefs({ collections: next })
        return next
      }),
    [setCollections, syncPrefs],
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
      const now = new Date()
      const nowIso = now.toISOString()
      const expectedDate = addDays(now, 5).toISOString().slice(0, 10)
      const paymentMethod = input.paymentMethod ?? (input.payment === 'Cash on delivery' ? 'cod' : 'card')
      const paymentStatus: Order['paymentStatus'] =
        paymentMethod === 'cod' ? 'cod' : input.paymentVerified ? 'verified' : 'pending'

      const order: Order = {
        id: 'NB-' + Date.now().toString().slice(-6) + Math.floor(10 + Math.random() * 90),
        userId: user.id,
        email: user.email,
        createdAt: nowIso,
        lines,
        subtotal,
        shipping,
        discount,
        total: round2(subtotal - discount + shipping),
        coupon: percent ? input.coupon?.toUpperCase() : undefined,
        status: 'processing',
        address: input.address,
        payment: input.payment,
        paymentMethod,
        paymentStatus,
        revealed: [],
        note: input.note,
        estimatedDelivery: expectedDate,
        deliveryStatus: 'assigned',
        deliveryHistory: [
          { id: uid('ev'), timestamp: nowIso, status: 'assigned', note: 'Order received and queued for packing' },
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
      persistDb(decrementSupabaseStock([...dec.entries()].map(([id, qty]) => ({ id, qty }))))

      setOrders((prev) => [order, ...prev])
      persistDb(upsertSupabaseOrder(order))
      void triggerOrderConfirmationEmail(order)
      setCart([])
      setCouponLocal('')
      syncPrefs({ cart: [], coupon: '' })
      return order
    },
    [
      user,
      cart,
      products,
      coupons,
      adminSettings.freeShippingOver,
      adminSettings.flatShipping,
      setProducts,
      setOrders,
      setCart,
      setCouponLocal,
      syncPrefs,
      persistDb,
      triggerOrderConfirmationEmail,
    ],
  )

  const setOrderStatus = useCallback(
    (id: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o
          const updated = { ...o, status }
          persistDb(upsertSupabaseOrder(updated))
          return updated
        }),
      )
    },
    [setOrders, persistDb],
  )

  const revealLine = useCallback(
    (orderId: string, lineId: string) => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId && !o.revealed.includes(lineId) ? { ...o, revealed: [...o.revealed, lineId] } : o,
        ),
      )
      persistDb(revealSupabaseOrderLine(orderId, lineId))
    },
    [setOrders, persistDb],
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
          persistDb(upsertSupabaseOrder(updated))
          persistDb(insertSupabaseDeliveryEvent(orderId, partner.id, ev, user.id))
          return updated
        }),
      )
    },
    [user, deliveryPartners, setOrders, persistDb],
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
          persistDb(upsertSupabaseOrder(updated))
          persistDb(insertSupabaseDeliveryEvent(orderId, o.deliveryPartnerId, ev, user?.id))
          return updated
        }),
      )
      return true
    },
    [orders, user, myDeliveryPartner, setOrders, toast, persistDb],
  )

  /* ----------------------------- subscriptions ----------------------------- */
  const savePlan = useCallback(
    (plan: Plan) => {
      setPlans((prev) => {
        const next = prev.map((p) => (p.id === plan.id ? plan : p))
        persistDb(upsertSupabaseStoreConfig('plans', next))
        return next
      })
    },
    [setPlans, persistDb],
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
        paymentMethod: 'card',
        paymentStatus: 'verified',
        revealed: [],
        estimatedDelivery: addDays(now, 3).toISOString().slice(0, 10),
        deliveryStatus: 'assigned',
        deliveryHistory: [
          { id: uid('ev'), timestamp: now.toISOString(), status: 'assigned', note: 'First subscription crate scheduled' },
        ],
      }
      setSubs((prev) => [sub, ...prev])
      setOrders((prev) => [order, ...prev])
      persistDb(upsertSupabaseSubscription(sub))
      persistDb(upsertSupabaseOrder(order))
      void triggerOrderConfirmationEmail(order)
      return sub
    },
    [user, plans, setSubs, setOrders, persistDb, triggerOrderConfirmationEmail],
  )

  const setSubStatus = useCallback(
    (id: string, status: SubStatus) =>
      setSubs((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s
          const updated: Subscription = {
            ...s,
            status,
            nextDelivery: status === 'active' ? addDays(new Date(), 7).toISOString() : s.nextDelivery,
          }
          persistDb(upsertSupabaseSubscription(updated))
          return updated
        }),
      ),
    [setSubs, persistDb],
  )

  const setSubNextDelivery = useCallback(
    (id: string, nextDelivery: string) =>
      setSubs((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s
          const updated = { ...s, nextDelivery }
          persistDb(upsertSupabaseSubscription(updated))
          return updated
        }),
      ),
    [setSubs, persistDb],
  )

  /* -------------------------------- reviews -------------------------------- */
  const addReview = useCallback(
    (productId: string, rating: number, text: string) => {
      if (!user) return requireLogin('Log in to write a review.')
      const created: Review = {
        id: uid('r'),
        productId,
        userId: user.id,
        name: user.name,
        rating,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      }
      setReviews((prev) => [created, ...prev])
      persistDb(upsertSupabaseReview(created))
      toast('Thanks for your review!')
    },
    [user, requireLogin, setReviews, toast, persistDb],
  )

  const toggleReviewHidden = useCallback(
    (id: string) =>
      setReviews((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r
          const updated = { ...r, hidden: !r.hidden }
          persistDb(upsertSupabaseReview(updated))
          return updated
        }),
      ),
    [setReviews, persistDb],
  )

  const replyToReview = useCallback(
    (id: string, reply: string) =>
      setReviews((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r
          const updated = { ...r, adminReply: reply.trim() || undefined }
          persistDb(upsertSupabaseReview(updated))
          return updated
        }),
      ),
    [setReviews, persistDb],
  )

  const deleteReview = useCallback(
    (id: string) => {
      setReviews((prev) => prev.filter((r) => r.id !== id))
      persistDb(deleteSupabaseReview(id))
    },
    [setReviews, persistDb],
  )

  /* -------------------------------- coupons -------------------------------- */
  const saveCoupon = useCallback(
    (c: Coupon) => {
      const code = c.code.trim().toUpperCase()
      const next = { ...c, code }
      setCoupons((prev) => (prev.some((x) => x.code === code) ? prev.map((x) => (x.code === code ? next : x)) : [next, ...prev]))
      persistDb(upsertSupabaseCoupon(next))
    },
    [setCoupons, persistDb],
  )

  const deleteCoupon = useCallback(
    (code: string) => {
      setCoupons((prev) => prev.filter((c) => c.code !== code))
      persistDb(deleteSupabaseCoupon(code))
    },
    [setCoupons, persistDb],
  )

  /* ------------------------------- kit config ------------------------------ */
  const saveKitConfig = useCallback(
    (cfg: KitConfig) => {
      setKitConfig(cfg)
      persistDb(upsertSupabaseStoreConfig('kit_config', cfg))
    },
    [setKitConfig, persistDb],
  )
  const resetKitConfig = useCallback(() => {
    setKitConfig(DEFAULT_KIT_CONFIG)
    persistDb(upsertSupabaseStoreConfig('kit_config', DEFAULT_KIT_CONFIG))
  }, [setKitConfig, persistDb])

  /* ---------------------------- support & content -------------------------- */
  const addSupportMessage = useCallback(
    (name: string, email: string, message: string) => {
      const msg: SupportMessage = {
        id: uid('msg'),
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        createdAt: new Date().toISOString(),
        status: 'open',
      }
      setSupportMessages((prev) => [msg, ...prev])
      persistDb(upsertSupabaseSupportMessage(msg))
    },
    [setSupportMessages, persistDb],
  )

  const updateSupportMessage = useCallback(
    (id: string, patch: Partial<SupportMessage>) =>
      setSupportMessages((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m
          const updated = { ...m, ...patch }
          persistDb(upsertSupabaseSupportMessage(updated))
          return updated
        }),
      ),
    [setSupportMessages, persistDb],
  )

  const saveSiteContent = useCallback(
    (c: SiteContent) => {
      setSiteContent(c)
      persistDb(upsertSupabaseStoreConfig('site_content', c))
    },
    [setSiteContent, persistDb],
  )
  const resetSiteContent = useCallback(() => {
    setSiteContent(DEFAULT_SITE_CONTENT)
    persistDb(upsertSupabaseStoreConfig('site_content', DEFAULT_SITE_CONTENT))
  }, [setSiteContent, persistDb])

  /* --------------------------- customer & settings ------------------------- */
  const saveCustomerMeta = useCallback(
    (meta: CustomerMeta) => {
      setCustomerMeta((prev) => ({ ...prev, [meta.email.toLowerCase()]: meta }))
      persistDb(upsertSupabaseCustomerMeta(meta))
    },
    [setCustomerMeta, persistDb],
  )

  const saveAdminSettings = useCallback(
    (s: AdminSettings) => {
      setAdminSettings(s)
      persistDb(upsertSupabaseStoreConfig('admin_settings', s))
    },
    [setAdminSettings, persistDb],
  )
  const resetAdminSettings = useCallback(() => {
    setAdminSettings(DEFAULT_ADMIN_SETTINGS)
    persistDb(upsertSupabaseStoreConfig('admin_settings', DEFAULT_ADMIN_SETTINGS))
  }, [setAdminSettings, persistDb])

  const saveAddress = useCallback(
    (a: Address) => {
      setAddress(a)
      syncPrefs({ address: a })
    },
    [setAddress, syncPrefs],
  )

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
    coupon,
    setCoupon,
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
