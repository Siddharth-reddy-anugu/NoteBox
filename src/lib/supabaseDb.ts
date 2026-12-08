import { createClient } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type {
  Address,
  CartLine,
  Collection,
  Coupon,
  CustomerMeta,
  DeliveryEvent,
  DeliveryPartner,
  DeliveryStatus,
  Order,
  Product,
  Review,
  Role,
  Subscription,
  SupportMessage,
  User,
} from '../types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isUuid = (id: string) => UUID_RE.test(id)

function reportDbError(op: string, error: { message?: string } | null): string | null {
  if (!error) return null
  const msg = error.message || 'Database request failed'
  console.error(`[supabase] ${op}:`, msg)
  return msg
}

interface OrderRow {
  id: string
  user_id: string | null
  email: string
  created_at: string
  lines: Order['lines']
  subtotal: number
  shipping: number
  discount: number
  total: number
  coupon: string | null
  status: Order['status']
  address: Order['address']
  payment: string
  payment_method: Order['paymentMethod'] | null
  payment_status: Order['paymentStatus'] | null
  confirmation_email_sent_at: string | null
  revealed: string[]
  note: string | null
  delivery_partner_id: string | null
  delivery_partner_name: string | null
  tracking_number: string | null
  delivery_status: DeliveryStatus | null
  estimated_delivery: string | null
  delivery_history: DeliveryEvent[] | null
}

interface PartnerRow {
  id: string
  auth_user_id: string | null
  name: string
  email: string
  phone: string
  region: string
  active: boolean
  created_at: string
}

const toPartner = (r: PartnerRow): DeliveryPartner => ({
  id: r.id,
  authUserId: r.auth_user_id ?? undefined,
  name: r.name,
  email: r.email,
  phone: r.phone,
  region: r.region,
  active: r.active,
  createdAt: r.created_at,
})

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  userId: r.user_id ?? '',
  email: r.email,
  createdAt: r.created_at,
  lines: r.lines ?? [],
  subtotal: Number(r.subtotal ?? 0),
  shipping: Number(r.shipping ?? 0),
  discount: Number(r.discount ?? 0),
  total: Number(r.total ?? 0),
  coupon: r.coupon ?? undefined,
  status: r.status,
  address: r.address,
  payment: r.payment,
  paymentMethod: r.payment_method ?? undefined,
  paymentStatus: r.payment_status ?? undefined,
  confirmationEmailSentAt: r.confirmation_email_sent_at ?? undefined,
  revealed: r.revealed ?? [],
  note: r.note ?? undefined,
  deliveryPartnerId: r.delivery_partner_id ?? undefined,
  deliveryPartnerName: r.delivery_partner_name ?? undefined,
  trackingNumber: r.tracking_number ?? undefined,
  deliveryStatus: r.delivery_status ?? undefined,
  estimatedDelivery: r.estimated_delivery ?? undefined,
  deliveryHistory: r.delivery_history ?? [],
})

const toOrderRow = (o: Order): OrderRow => ({
  id: o.id,
  user_id: o.userId && isUuid(o.userId) ? o.userId : null,
  email: o.email,
  created_at: o.createdAt,
  lines: o.lines,
  subtotal: o.subtotal,
  shipping: o.shipping,
  discount: o.discount,
  total: o.total,
  coupon: o.coupon ?? null,
  status: o.status,
  address: o.address,
  payment: o.payment,
  payment_method: o.paymentMethod ?? null,
  payment_status: o.paymentStatus ?? null,
  confirmation_email_sent_at: o.confirmationEmailSentAt ?? null,
  revealed: o.revealed,
  note: o.note ?? null,
  delivery_partner_id: o.deliveryPartnerId ?? null,
  delivery_partner_name: o.deliveryPartnerName ?? null,
  tracking_number: o.trackingNumber ?? null,
  delivery_status: o.deliveryStatus ?? null,
  estimated_delivery: o.estimatedDelivery ?? null,
  delivery_history: o.deliveryHistory ?? [],
})

/** Resolve role and partnerId from Supabase profiles / delivery_partners tables. */
export async function fetchSupabaseRole(
  userId: string,
  email: string,
): Promise<{ role?: Role; partnerId?: string } | null> {
  if (!supabase) return null
  try {
    const [{ data: profile }, { data: partner }] = await Promise.all([
      supabase.from('profiles').select('role, partner_id').eq('id', userId).maybeSingle(),
      supabase.from('delivery_partners').select('id').ilike('email', email).maybeSingle(),
    ])
    const role = (profile?.role as Role | undefined) ?? (partner ? 'delivery' : undefined)
    const partnerId = (partner?.id as string | undefined) ?? (profile?.partner_id as string | undefined)
    return { role, partnerId }
  } catch {
    return null
  }
}

/** Ensure the signed-in user has an up-to-date row in public.profiles and return their resolved role. */
export async function ensureSupabaseProfile(
  name?: string,
): Promise<{ role?: Role; partnerId?: string } | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase.rpc('ensure_my_profile', { p_name: name ?? null })
    if (error || !data) return null
    const row = Array.isArray(data) ? data[0] : data
    if (!row) return null
    return {
      role: row.role as Role | undefined,
      partnerId: (row.partner_id as string | null) ?? undefined,
    }
  } catch {
    return null
  }
}

/**
 * Provision a delivery partner auth user in Supabase without replacing the active admin session.
 * Uses an ephemeral non-persisted Supabase client.
 */
export async function provisionSupabaseDeliveryAuth(input: {
  partnerId: string
  name: string
  email: string
  password: string
}): Promise<{ authUserId?: string; error?: string }> {
  if (!url || !key) return {}
  try {
    const ephemeral = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
    const { data, error } = await ephemeral.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          name: input.name.trim(),
          role: 'delivery',
          partner_id: input.partnerId,
        },
      },
    })
    if (error) return { error: error.message }
    return { authUserId: data.user?.id }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to create Supabase delivery user.' }
  }
}

export async function fetchSupabaseDeliveryPartners(): Promise<DeliveryPartner[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('delivery_partners')
    .select('*')
    .order('created_at', { ascending: true })
  if (error || !data) return null
  return (data as PartnerRow[]).map(toPartner)
}

export async function upsertSupabaseDeliveryPartner(p: DeliveryPartner): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('delivery_partners').upsert({
    id: p.id,
    auth_user_id: p.authUserId ?? null,
    name: p.name,
    email: p.email.toLowerCase(),
    phone: p.phone,
    region: p.region,
    active: p.active,
    created_at: p.createdAt ?? new Date().toISOString(),
  })
  return error ? error.message : null
}

export async function deleteSupabaseDeliveryPartner(id: string): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('delivery_partners').delete().eq('id', id)
  return error ? error.message : null
}

export async function fetchSupabaseOrders(): Promise<Order[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
  if (error || !data) return null
  return (data as OrderRow[]).map(toOrder)
}

export async function upsertSupabaseOrder(order: Order): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('orders').upsert(toOrderRow(order))
  return reportDbError('upsert orders', error)
}

export async function updateSupabaseOrderDelivery(order: Order): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase
    .from('orders')
    .update({
      status: order.status,
      delivery_partner_id: order.deliveryPartnerId ?? null,
      delivery_partner_name: order.deliveryPartnerName ?? null,
      tracking_number: order.trackingNumber ?? null,
      delivery_status: order.deliveryStatus ?? null,
      estimated_delivery: order.estimatedDelivery ?? null,
      delivery_history: order.deliveryHistory ?? [],
    })
    .eq('id', order.id)
  return reportDbError('update orders', error)
}

export async function insertSupabaseDeliveryEvent(
  orderId: string,
  partnerId: string | undefined,
  event: DeliveryEvent,
  updatedBy?: string,
): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('order_delivery_events').insert({
    id: event.id,
    order_id: orderId,
    partner_id: partnerId ?? null,
    partner_name: event.partnerName ?? null,
    status: event.status,
    note: event.note,
    updated_by: updatedBy && isUuid(updatedBy) ? updatedBy : null,
    created_at: event.timestamp,
  })
  return reportDbError('insert order_delivery_events', error)
}

/* -------------------------------- products -------------------------------- */
interface ProductRow {
  id: string
  name: string
  category: string
  price: number
  old_price: number | null
  rating: number
  reviews: number
  is_new: boolean | null
  featured: boolean | null
  image: string
  description: string
  features: string[]
  tags: string[]
  stock: number
  colors: string[] | null
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  name: r.name,
  category: r.category,
  price: Number(r.price),
  oldPrice: r.old_price !== null ? Number(r.old_price) : undefined,
  rating: Number(r.rating),
  reviews: r.reviews,
  isNew: !!r.is_new,
  featured: !!r.featured,
  image: r.image,
  description: r.description,
  features: r.features ?? [],
  tags: r.tags ?? [],
  stock: r.stock,
  colors: r.colors ?? undefined,
})

const toProductRow = (p: Product): ProductRow => ({
  id: p.id,
  name: p.name,
  category: p.category,
  price: p.price,
  old_price: p.oldPrice ?? null,
  rating: p.rating,
  reviews: p.reviews,
  is_new: !!p.isNew,
  featured: !!p.featured,
  image: p.image,
  description: p.description,
  features: p.features,
  tags: p.tags,
  stock: p.stock,
  colors: p.colors ?? null,
})

export async function fetchSupabaseProducts(): Promise<Product[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('products').select('*')
  if (error || !data) return null
  return (data as ProductRow[]).map(toProduct)
}

export async function upsertSupabaseProduct(p: Product): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('products').upsert(toProductRow(p))
  return reportDbError('upsert products', error)
}

export async function upsertSupabaseProducts(list: Product[]): Promise<string | null> {
  if (!supabase || list.length === 0) return null
  const { error } = await supabase.from('products').upsert(list.map(toProductRow))
  return reportDbError('upsert products batch', error)
}

export async function deleteSupabaseProduct(id: string): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('products').delete().eq('id', id)
  return reportDbError('delete products', error)
}

/* -------------------------------- reviews --------------------------------- */
interface ReviewRow {
  id: string
  product_id: string
  user_id: string | null
  name: string
  rating: number
  text: string
  created_at: string
  hidden: boolean
  admin_reply: string | null
}

export async function fetchSupabaseReviews(): Promise<Review[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('reviews').select('*').order('created_at', { ascending: false })
  if (error || !data) return null
  return (data as ReviewRow[]).map((r) => ({
    id: r.id,
    productId: r.product_id,
    userId: r.user_id ?? '',
    name: r.name,
    rating: r.rating,
    text: r.text,
    createdAt: r.created_at,
    hidden: r.hidden,
    adminReply: r.admin_reply ?? undefined,
  }))
}

export async function upsertSupabaseReview(r: Review): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('reviews').upsert({
    id: r.id,
    product_id: r.productId,
    user_id: r.userId && isUuid(r.userId) ? r.userId : null,
    name: r.name,
    rating: r.rating,
    text: r.text,
    created_at: r.createdAt,
    hidden: !!r.hidden,
    admin_reply: r.adminReply ?? null,
  })
  return reportDbError('upsert reviews', error)
}

export async function deleteSupabaseReview(id: string): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('reviews').delete().eq('id', id)
  return reportDbError('delete reviews', error)
}

/* -------------------------------- coupons --------------------------------- */
interface CouponRow {
  code: string
  percent: number
  label: string
  active: boolean
  min_order: number | null
}

export async function fetchSupabaseCoupons(): Promise<Coupon[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('coupons').select('*')
  if (error || !data) return null
  return (data as CouponRow[]).map((c) => ({
    code: c.code,
    percent: Number(c.percent),
    label: c.label,
    active: c.active,
    minOrder: c.min_order !== null ? Number(c.min_order) : undefined,
  }))
}

export async function upsertSupabaseCoupon(c: Coupon): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('coupons').upsert({
    code: c.code,
    percent: c.percent,
    label: c.label,
    active: c.active,
    min_order: c.minOrder ?? null,
  })
  return reportDbError('upsert coupons', error)
}

export async function deleteSupabaseCoupon(code: string): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('coupons').delete().eq('code', code)
  return reportDbError('delete coupons', error)
}

/* ----------------------------- subscriptions ------------------------------ */
interface SubRow {
  id: string
  user_id: string | null
  email: string
  plan_id: string
  plan_name: string
  interval: Subscription['interval']
  price: number
  status: Subscription['status']
  started_at: string
  next_delivery: string
}

export async function fetchSupabaseSubscriptions(): Promise<Subscription[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('subscriptions').select('*').order('started_at', { ascending: false })
  if (error || !data) return null
  return (data as SubRow[]).map((s) => ({
    id: s.id,
    userId: s.user_id ?? '',
    email: s.email,
    planId: s.plan_id,
    planName: s.plan_name,
    interval: s.interval,
    price: Number(s.price),
    status: s.status,
    startedAt: s.started_at,
    nextDelivery: s.next_delivery,
  }))
}

export async function upsertSupabaseSubscription(s: Subscription): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('subscriptions').upsert({
    id: s.id,
    user_id: s.userId && isUuid(s.userId) ? s.userId : null,
    email: s.email,
    plan_id: s.planId,
    plan_name: s.planName,
    interval: s.interval,
    price: s.price,
    status: s.status,
    started_at: s.startedAt,
    next_delivery: s.nextDelivery,
  })
  return reportDbError('upsert subscriptions', error)
}

/* ---------------------------- support messages ---------------------------- */
interface SupportRow {
  id: string
  name: string
  email: string
  message: string
  created_at: string
  status: SupportMessage['status']
  admin_note: string | null
}

export async function fetchSupabaseSupportMessages(): Promise<SupportMessage[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('support_messages').select('*').order('created_at', { ascending: false })
  if (error || !data) return null
  return (data as SupportRow[]).map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    message: m.message,
    createdAt: m.created_at,
    status: m.status,
    adminNote: m.admin_note ?? undefined,
  }))
}

export async function upsertSupabaseSupportMessage(m: SupportMessage): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('support_messages').upsert({
    id: m.id,
    name: m.name,
    email: m.email,
    message: m.message,
    created_at: m.createdAt,
    status: m.status,
    admin_note: m.adminNote ?? null,
  })
  return reportDbError('upsert support_messages', error)
}

/* ----------------------------- customer meta ------------------------------ */
export async function fetchSupabaseCustomerMeta(): Promise<Record<string, CustomerMeta> | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('customer_meta').select('*')
  if (error || !data) return null
  const out: Record<string, CustomerMeta> = {}
    ; (data as CustomerMeta[]).forEach((m) => {
      out[m.email.toLowerCase()] = m
    })
  return out
}

export async function upsertSupabaseCustomerMeta(meta: CustomerMeta): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('customer_meta').upsert({
    email: meta.email.toLowerCase(),
    tag: meta.tag,
    note: meta.note ?? null,
  })
  return reportDbError('upsert customer_meta', error)
}

/* ------------------------------ store config ------------------------------ */
export async function fetchSupabaseStoreConfig(): Promise<Record<string, unknown> | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('store_config').select('*')
  if (error || !data) return null
  const out: Record<string, unknown> = {}
    ; (data as { key: string; value: unknown }[]).forEach((row) => {
      out[row.key] = row.value
    })
  return out
}

export async function upsertSupabaseStoreConfig(key: string, value: unknown): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('store_config').upsert({ key, value })
  return reportDbError(`upsert store_config(${key})`, error)
}

/* ---------------------------- user preferences ---------------------------- */
export interface UserPrefs {
  wishlist: string[]
  collections: Collection[]
  address: Address | null
  cart: CartLine[]
  coupon: string
}

export async function fetchSupabaseUserPrefs(userId: string): Promise<UserPrefs | null> {
  if (!supabase || !isUuid(userId)) return null
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error || !data) return null
  return {
    wishlist: (data.wishlist as string[] | null) ?? [],
    collections: (data.collections as Collection[] | null) ?? [],
    address: (data.address as Address | null) ?? null,
    cart: (data.cart as CartLine[] | null) ?? [],
    coupon: (data.coupon as string | null) ?? '',
  }
}

export async function upsertSupabaseUserPrefs(userId: string, prefs: UserPrefs): Promise<string | null> {
  if (!supabase || !isUuid(userId)) return null
  const { error } = await supabase.from('user_preferences').upsert({
    user_id: userId,
    wishlist: prefs.wishlist,
    collections: prefs.collections,
    address: prefs.address,
    cart: prefs.cart,
    coupon: prefs.coupon,
  })
  return reportDbError('upsert user_preferences', error)
}

export async function decrementSupabaseStock(items: { id: string; qty: number }[]): Promise<string | null> {
  if (!supabase || items.length === 0) return null
  const { error } = await supabase.rpc('decrement_stock', { items })
  return reportDbError('rpc decrement_stock', error)
}

export async function revealSupabaseOrderLine(orderId: string, lineId: string): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.rpc('reveal_order_line', { p_order_id: orderId, p_line_id: lineId })
  return reportDbError('rpc reveal_order_line', error)
}

export async function markSupabaseOrderConfirmationSent(orderId: string): Promise<boolean | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('mark_order_confirmation_sent', { p_order_id: orderId })
  if (error) return null
  return Boolean(data)
}

/* -------------------------------- profiles -------------------------------- */
export async function fetchSupabaseProfiles(): Promise<User[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('profiles').select('id, email, name, role, partner_id')
  if (error || !data) return null
  return (data as { id: string; email: string; name: string; role: Role; partner_id: string | null }[]).map((p) => ({
    id: p.id,
    email: p.email,
    name: p.name,
    role: p.role,
    partnerId: p.partner_id ?? undefined,
  }))
}

export async function updateSupabaseProfileRole(userId: string, role: Role): Promise<string | null> {
  if (!supabase) return null
  const { error } = await supabase.from('profiles').update({ role }).eq('id', userId)
  return reportDbError('update profiles.role', error)
}
