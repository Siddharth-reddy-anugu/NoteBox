import { createClient } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { DeliveryEvent, DeliveryPartner, DeliveryStatus, Order, Role } from '../types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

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
  user_id: o.userId || null,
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

export async function upsertSupabaseOrder(order: Order): Promise<void> {
  if (!supabase) return
  await supabase.from('orders').upsert(toOrderRow(order))
}

export async function insertSupabaseDeliveryEvent(
  orderId: string,
  partnerId: string | undefined,
  event: DeliveryEvent,
  updatedBy?: string,
): Promise<void> {
  if (!supabase) return
  await supabase.from('order_delivery_events').insert({
    id: event.id,
    order_id: orderId,
    partner_id: partnerId ?? null,
    partner_name: event.partnerName ?? null,
    status: event.status,
    note: event.note,
    updated_by: updatedBy ?? null,
    created_at: event.timestamp,
  })
}
