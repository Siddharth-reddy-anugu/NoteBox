import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import type { Order } from '../../../../types'

const sentOrderCache = new Map<string, string>()

const formatMoney = (n: number) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })

function formatLongDate(isoOrYmd?: string) {
  if (!isoOrYmd) return 'Within 3–6 business days'
  const parsed = new Date(isoOrYmd.length === 10 ? `${isoOrYmd}T12:00:00Z` : isoOrYmd)
  if (Number.isNaN(parsed.getTime())) return isoOrYmd
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

function expectedDeliveryFor(order: Order) {
  if (order.estimatedDelivery) return formatLongDate(order.estimatedDelivery)
  const base = new Date(order.createdAt)
  if (Number.isNaN(base.getTime())) return 'Within 3–6 business days'
  base.setDate(base.getDate() + 5)
  return formatLongDate(base.toISOString())
}

function buildEmailHtml(order: Order) {
  const customerName = order.address?.fullName?.trim() || 'there'
  const firstName = customerName.split(' ')[0] || 'there'
  const orderDate = formatLongDate(order.createdAt)
  const expectedDelivery = expectedDeliveryFor(order)

  const itemsHtml = order.lines
    .map((l) => {
      const meta = [
        l.variant ? `Variant: ${l.variant}` : '',
        ...(l.details ?? []),
      ].filter(Boolean)

      return `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid #ece8de;vertical-align:top;">
          <div style="font-size:15px;font-weight:600;color:#0b0b0b;">${escapeHtml(l.name)}</div>
          <div style="font-size:13px;color:#666660;margin-top:2px;">Quantity: ${l.qty}</div>
          ${
            meta.length > 0
              ? `<div style="font-size:12px;color:#78756c;margin-top:3px;">${escapeHtml(meta.join(' · '))}</div>`
              : ''
          }
        </td>
        <td style="padding:14px 0;border-bottom:1px solid #ece8de;text-align:right;vertical-align:top;font-size:15px;font-weight:700;color:#0b0b0b;white-space:nowrap;">
          ${formatMoney(l.price * l.qty)}
        </td>
      </tr>`
    })
    .join('')

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#f6f3ea;font-family:'Plus Jakarta Sans','Poppins',Arial,sans-serif;color:#0b0b0b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f6f3ea;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#ffffff;border-radius:28px;overflow:hidden;border:1px solid #e7e2d5;">
            <!-- Top pastel & brand banner -->
            <tr>
              <td style="padding:28px 32px;background:linear-gradient(135deg,#fff4d2 0%,#f0e9ff 55%,#ddf7ed 100%);border-bottom:1px solid #ece7da;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td>
                      <span style="display:inline-block;background-color:#0b0b0b;color:#ffffff;font-size:13px;font-weight:700;letter-spacing:0.06em;padding:7px 14px;border-radius:999px;">
                        NOTEBOX
                      </span>
                    </td>
                    <td align="right" style="font-size:12px;font-weight:600;color:#4a4842;text-transform:uppercase;letter-spacing:0.1em;">
                      Order Confirmed
                    </td>
                  </tr>
                </table>

                <h1 style="margin:20px 0 8px;font-size:26px;line-height:1.2;font-weight:700;color:#0b0b0b;">
                  Thank you for your order, ${escapeHtml(firstName)}!
                </h1>
                <p style="margin:0;font-size:15px;line-height:1.5;color:#444440;">
                  We&rsquo;ve received your order and started preparing your stationery box.
                </p>
              </td>
            </tr>

            <!-- Key metadata grid -->
            <tr>
              <td style="padding:24px 32px 8px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f6f3ea;border-radius:18px;padding:16px 20px;">
                  <tr>
                    <td width="50%" style="padding:6px 8px 6px 0;vertical-align:top;">
                      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#6d6a61;">Order ID</div>
                      <div style="font-size:15px;font-weight:700;color:#0b0b0b;margin-top:3px;">${escapeHtml(order.id)}</div>
                    </td>
                    <td width="50%" style="padding:6px 0 6px 8px;vertical-align:top;">
                      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#6d6a61;">Order Date</div>
                      <div style="font-size:15px;font-weight:600;color:#0b0b0b;margin-top:3px;">${escapeHtml(orderDate)}</div>
                    </td>
                  </tr>
                  <tr>
                    <td width="50%" style="padding:10px 8px 4px 0;vertical-align:top;">
                      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#6d6a61;">Expected Delivery</div>
                      <div style="font-size:15px;font-weight:700;color:#0b0b0b;margin-top:3px;">${escapeHtml(expectedDelivery)}</div>
                    </td>
                    <td width="50%" style="padding:10px 0 4px 8px;vertical-align:top;">
                      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#6d6a61;">Payment Method</div>
                      <div style="font-size:15px;font-weight:600;color:#0b0b0b;margin-top:3px;">${escapeHtml(order.payment)}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Ordered items -->
            <tr>
              <td style="padding:20px 32px 8px;">
                <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.12em;color:#6d6a61;font-weight:700;margin-bottom:8px;">
                  Items in your order
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:2px solid #0b0b0b;">
                  <tbody>
                    ${itemsHtml}
                  </tbody>
                </table>
              </td>
            </tr>

            <!-- Totals -->
            <tr>
              <td style="padding:12px 32px 24px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;">
                  <tr>
                    <td style="padding:5px 0;color:#666660;">Subtotal</td>
                    <td align="right" style="padding:5px 0;color:#0b0b0b;">${formatMoney(order.subtotal)}</td>
                  </tr>
                  ${
                    order.discount > 0
                      ? `<tr>
                          <td style="padding:5px 0;color:#15803d;">Discount${order.coupon ? ` (${escapeHtml(order.coupon)})` : ''}</td>
                          <td align="right" style="padding:5px 0;color:#15803d;font-weight:600;">-${formatMoney(order.discount)}</td>
                        </tr>`
                      : ''
                  }
                  <tr>
                    <td style="padding:5px 0;color:#666660;">Shipping</td>
                    <td align="right" style="padding:5px 0;color:#0b0b0b;">${order.shipping === 0 ? 'Free' : formatMoney(order.shipping)}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 0 0;border-top:2px solid #0b0b0b;font-size:18px;font-weight:700;color:#0b0b0b;">Total</td>
                    <td align="right" style="padding:14px 0 0;border-top:2px solid #0b0b0b;font-size:18px;font-weight:700;color:#0b0b0b;">${formatMoney(order.total)}</td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Delivery address -->
            <tr>
              <td style="padding:0 32px 28px;">
                <div style="background-color:#f6f3ea;border-left:4px solid #b9b08a;border-radius:14px;padding:16px 20px;font-size:14px;line-height:1.6;">
                  <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#6d6a61;font-weight:700;margin-bottom:4px;">
                    Delivery Address
                  </div>
                  <strong>${escapeHtml(customerName)}</strong><br />
                  ${escapeHtml(order.address.line1)}<br />
                  ${escapeHtml(order.address.city)}, ${escapeHtml(order.address.state)} ${escapeHtml(order.address.zip)}<br />
                  ${escapeHtml(order.address.country)}<br />
                  <span style="color:#555550;">Phone: ${escapeHtml(order.address.phone)}</span>
                  ${order.note ? `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #e5dfd0;color:#444;">Order note: ${escapeHtml(order.note)}</div>` : ''}
                </div>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:20px 32px;background-color:#0b0b0b;color:#d6d3cb;font-size:12px;line-height:1.6;text-align:center;">
                <strong style="color:#ffffff;">NoteBox</strong> &mdash; Modern Stationery &amp; Custom Kit Studio<br />
                Questions about your order? Reply to this email or write to hello@notebox.shop.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function buildEmailText(order: Order) {
  const customerName = order.address?.fullName?.trim() || 'Customer'
  const expectedDelivery = expectedDeliveryFor(order)
  const lines = order.lines.map((l) => `- ${l.name} x ${l.qty}: ${formatMoney(l.price * l.qty)}`).join('\n')
  return [
    `Hi ${customerName},`,
    '',
    `Thank you for your NoteBox order! Your order ${order.id} is confirmed.`,
    `Expected delivery: ${expectedDelivery}`,
    `Payment method: ${order.payment}`,
    '',
    'Items:',
    lines,
    '',
    `Subtotal: ${formatMoney(order.subtotal)}`,
    order.discount > 0 ? `Discount (${order.coupon ?? ''}): -${formatMoney(order.discount)}` : '',
    `Shipping: ${order.shipping === 0 ? 'Free' : formatMoney(order.shipping)}`,
    `Total: ${formatMoney(order.total)}`,
    '',
    'Delivery address:',
    customerName,
    order.address.line1,
    `${order.address.city}, ${order.address.state} ${order.address.zip}, ${order.address.country}`,
    `Phone: ${order.address.phone}`,
    order.note ? `Note: ${order.note}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

async function claimEmailSendInSupabase(orderId: string, accessToken?: string): Promise<boolean | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim()
  if (!url || !key) return null
  try {
    const client = createClient(url, key, {
      global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data, error } = await client.rpc('mark_order_confirmation_sent', { p_order_id: orderId })
    if (error) return null
    return Boolean(data)
  } catch {
    return null
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { order?: Order; accessToken?: string }
    const order = body.order
    if (!order || !order.id || !order.email || !isValidEmail(order.email)) {
      return NextResponse.json({ sent: false, reason: 'Invalid order or customer email.' }, { status: 400 })
    }

    const customerEmail = order.email.trim().toLowerCase()
    const isCod = order.paymentMethod === 'cod' || order.payment === 'Cash on delivery'
    const isVerifiedOnline = order.paymentStatus === 'verified'

    // Enforce payment verification for online payments; allow COD immediately after order creation.
    if (!isCod && !isVerifiedOnline) {
      return NextResponse.json({
        sent: false,
        reason: 'Online payment must be verified before sending the confirmation email.',
      })
    }

    // Prevent duplicate confirmation emails.
    if (order.confirmationEmailSentAt || sentOrderCache.has(order.id)) {
      return NextResponse.json({
        sent: false,
        duplicate: true,
        sentAt: order.confirmationEmailSentAt ?? sentOrderCache.get(order.id),
      })
    }

    const dbClaimed = await claimEmailSendInSupabase(order.id, body.accessToken)
    if (dbClaimed === false) {
      return NextResponse.json({ sent: false, duplicate: true })
    }

    const resendKey = process.env.RESEND_API_KEY?.trim()
    const from = process.env.EMAIL_FROM?.trim()
    if (!resendKey || !from) {
      console.warn('[NoteBox Email] Missing RESEND_API_KEY or EMAIL_FROM server environment variables.')
      return NextResponse.json({
        sent: false,
        reason: 'Email service is not configured (set RESEND_API_KEY and EMAIL_FROM).',
      })
    }

    const subject = `NoteBox Order Confirmed · ${order.id} (${formatMoney(order.total)})`
    const html = buildEmailHtml(order)
    const text = buildEmailText(order)

    const bccEmail = process.env.ORDER_NOTIFY_EMAIL?.trim().toLowerCase()
    const payload: {
      from: string
      to: string[]
      bcc?: string[]
      subject: string
      html: string
      text: string
    } = {
      from,
      to: [customerEmail],
      subject,
      html,
      text,
    }
    if (bccEmail && isValidEmail(bccEmail) && bccEmail !== customerEmail) {
      payload.bcc = [bccEmail]
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `notebox-order-confirm-${order.id}`,
      },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const errText = await res.text()
      console.error('[NoteBox Email] Resend error:', errText)
      return NextResponse.json({ sent: false, reason: errText })
    }

    const sentAt = new Date().toISOString()
    sentOrderCache.set(order.id, sentAt)
    return NextResponse.json({ sent: true, to: customerEmail, sentAt })
  } catch (err) {
    console.error('[NoteBox Email] Unexpected failure:', err)
    return NextResponse.json({
      sent: false,
      reason: err instanceof Error ? err.message : 'Unable to send confirmation email.',
    })
  }
}
