import { Minus, Plus, Trash2, Truck } from 'lucide-react'
import { useState } from 'react'
import ProductImage from '../components/ProductImage'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { useLocal } from '../lib/storage'
import { Link, navigate } from '../lib/router'
import { calcTotals, money } from '../lib/utils'

export default function Cart() {
  const { user } = useAuth()
  const { cart, cartSubtotal, setQty, removeLine, clearCart, products, coupons, adminSettings, toast } = useStore()
  const [coupon, setCoupon] = useLocal<string>('nb_coupon', '')
  const [code, setCode] = useState('')

  const totals = calcTotals(cartSubtotal, coupon, coupons, {
    freeOver: adminSettings.freeShippingOver,
    flat: adminSettings.flatShipping,
  })
  const appliedCoupon = coupons.find((c) => c.code === coupon && c.active)
  const remaining = Math.max(0, adminSettings.freeShippingOver - (cartSubtotal - totals.discount))
  const nameOf = (id: string) => products.find((p) => p.id === id)?.name ?? 'Item'

  const apply = () => {
    const key = code.trim().toUpperCase()
    if (!key) return
    const found = coupons.find((c) => c.code === key && c.active)
    if (!found) return toast('That coupon code is not valid.', 'error')
    if (found.minOrder && cartSubtotal < found.minOrder) {
      return toast(`Minimum order of ${money(found.minOrder)} required for ${found.code}.`, 'error')
    }
    setCoupon(key)
    setCode('')
    toast(`${found.label} applied`)
  }

  const checkout = () => {
    if (!user) {
      toast('Log in to check out.', 'error')
      navigate('/login?next=%2Fcheckout')
    } else navigate('/checkout')
  }

  if (cart.length === 0) {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[32px] font-bold">Your cart is empty</p>
        <p className="mt-3 text-neutral-500">Add a few favourites and they will show up here.</p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/shop" className="btn btn-primary">
            Browse the shop
          </Link>
          <Link to="/kit-builder" className="btn btn-outline">
            Build a kit
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="mb-8 flex items-end justify-between">
        <h1 className="section-title">Your cart</h1>
        <button onClick={clearCart} className="text-[14px] text-neutral-500 underline">
          Clear cart
        </button>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
        <div>
          <div className="mb-6 rounded-3xl bg-cream p-5 dark:bg-neutral-900">
            <p className="flex items-center gap-3 text-[15px] font-medium">
              <Truck className="h-5 w-5" />
              {remaining > 0 ? `Add ${money(remaining)} more for free shipping` : 'You have unlocked free shipping'}
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white dark:bg-neutral-800">
              <div
                className="h-full rounded-full bg-olive transition-all"
                style={{ width: `${Math.min(100, ((cartSubtotal - totals.discount) / Math.max(1, adminSettings.freeShippingOver)) * 100)}%` }}
              />
            </div>
          </div>

          <ul className="flex flex-col gap-5">
            {cart.map((l) => (
              <li key={l.lineId} className="panel flex gap-5 !p-5">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-neutral-200 sm:h-28 sm:w-28">
                  <ProductImage image={l.image ?? ''} name={l.name} category={l.kind === 'product' ? '' : 'Gift Sets'} label={false} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {l.kind === 'product' && l.productId ? (
                        <Link to={`/product/${l.productId}`} className="font-semibold hover:underline">
                          {l.name}
                        </Link>
                      ) : (
                        <p className="font-semibold">{l.name}</p>
                      )}
                      {l.variant && <p className="text-[13px] text-neutral-500">Colour: {l.variant}</p>}
                      {l.kind === 'mystery' && <p className="text-[13px] text-neutral-500">Contents revealed after you order</p>}
                      {l.details?.map((d) => (
                        <p key={d} className="text-[13px] text-neutral-500">
                          {d}
                        </p>
                      ))}
                      {l.kind !== 'mystery' && l.contents && l.contents.length > 0 && (
                        <p className="mt-1 line-clamp-2 text-[13px] text-neutral-500">
                          {l.contents.map(nameOf).join(', ')}
                        </p>
                      )}
                    </div>
                    <button onClick={() => removeLine(l.lineId)} aria-label="Remove" className="p-1 text-neutral-400 hover:text-red-600">
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center rounded-full border border-neutral-300 dark:border-neutral-700">
                      <button onClick={() => setQty(l.lineId, l.qty - 1)} aria-label="Decrease" className="p-2.5">
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-7 text-center text-[14px] font-semibold">{l.qty}</span>
                      <button onClick={() => setQty(l.lineId, l.qty + 1)} aria-label="Increase" className="p-2.5">
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-[18px] font-bold">{money(l.price * l.qty)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="panel h-fit lg:sticky lg:top-[120px]">
          <h2 className="mb-6 text-[22px] font-bold">Order summary</h2>

          <div className="mb-6 flex gap-2">
            <input
              className="input !py-3"
              placeholder="Coupon code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && apply()}
            />
            <button onClick={apply} className="btn btn-outline btn-sm shrink-0">
              Apply
            </button>
          </div>
          {coupon && appliedCoupon && (
            <p className="-mt-3 mb-5 flex items-center justify-between rounded-2xl bg-green-50 px-4 py-2 text-[13px] text-green-800">
              {coupon}: {appliedCoupon.label}
              <button onClick={() => setCoupon('')} className="font-semibold underline">
                Remove
              </button>
            </p>
          )}

          <dl className="flex flex-col gap-3 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd>{money(cartSubtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>Discount ({totals.percent}%)</dt>
                <dd>-{money(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-neutral-500">Shipping</dt>
              <dd>{totals.shipping === 0 ? 'Free' : money(totals.shipping)}</dd>
            </div>
            <div className="mt-2 flex justify-between border-t border-neutral-200 pt-4 text-[20px] font-bold dark:border-neutral-700">
              <dt>Total</dt>
              <dd>{money(totals.total)}</dd>
            </div>
          </dl>

          <button onClick={checkout} className="btn btn-primary mt-7 w-full">
            Proceed to checkout
          </button>
          <Link to="/shop" className="mt-4 block text-center text-[14px] text-neutral-500 underline">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  )
}
