'use client'

import { ChevronDown, Mail, ShieldCheck, Tag, Truck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useStore } from '../context/StoreContext'

const FAQS = [
  {
    q: 'How long does shipping take?',
    a: 'Orders ship within 2 business days and usually arrive in 3 to 6 business days. Shipping is free on orders over $50.',
  },
  {
    q: 'Can I return an item if it is not right for me?',
    a: 'Yes. Unused items can be returned within 30 days of delivery for a full refund, no questions asked.',
  },
  {
    q: 'How do custom kits work?',
    a: 'Choose a box size in the Custom Kit Builder, fill every slot with products you love and add a personal label. Full boxes automatically receive 10% off.',
  },
  {
    q: 'Can I pause or cancel my subscription?',
    a: 'Any time. Manage, pause, skip or cancel your active subscription directly from your Dashboard.',
  },
  {
    q: 'Which promo codes are available?',
    a: 'Use WELCOME15 for 15% off your first order, NOTE10 for 10% off, or STUDY20 for a 20% student discount at checkout.',
  },
]

export default function Support() {
  const { toast, addSupportMessage, coupons, siteContent, adminSettings } = useStore()
  const [openIndex, setOpenIndex] = useState<number | null>(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const activeCoupons = coupons.filter((c) => c.active)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return toast('Please enter your name.', 'error')
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter a valid email address.', 'error')
    if (message.trim().length < 8) return toast('Please include a short message.', 'error')
    addSupportMessage(name, email, message)
    toast('Message sent! Our team will reply within 1 business day.')
    setName('')
    setEmail('')
    setMessage('')
  }

  return (
    <div className="wrap py-12 lg:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow mb-3">Support & FAQ</p>
        <h1 className="section-title">How can we help?</h1>
        <p className="mt-4 text-[17px] text-neutral-600 dark:text-neutral-400">
          Quick answers on shipping, returns, custom kits and promo codes — or send a message directly to our team.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <div className="panel">
          <Truck className="h-6 w-6" />
          <h2 className="mt-4 text-[18px] font-semibold">2-day dispatch</h2>
          <p className="mt-1.5 text-[14px] text-neutral-600 dark:text-neutral-400">
            Free standard shipping on every order over ${adminSettings.freeShippingOver}.
          </p>
        </div>
        <div className="panel">
          <ShieldCheck className="h-6 w-6" />
          <h2 className="mt-4 text-[18px] font-semibold">30-day returns</h2>
          <p className="mt-1.5 text-[14px] text-neutral-600 dark:text-neutral-400">
            Full refund on unused stationery within 30 days.
          </p>
        </div>
        <div className="panel">
          <Tag className="h-6 w-6" />
          <h2 className="mt-4 text-[18px] font-semibold">Active promo codes</h2>
          <p className="mt-1.5 text-[14px] text-neutral-600 dark:text-neutral-400">
            {activeCoupons.length === 0 ? (
              'Check back soon for new offers.'
            ) : (
              <>
                Try{' '}
                {activeCoupons.slice(0, 3).map((c, idx) => (
                  <span key={c.code}>
                    {idx > 0 && ', '}
                    <span className="font-semibold text-ink dark:text-white">{c.code}</span>
                  </span>
                ))}
                .
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h2 className="mb-5 text-[24px] font-bold">Frequently asked questions</h2>
          <div className="flex flex-col gap-3">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx
              return (
                <div key={item.q} className="rounded-[24px] border border-neutral-200 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-[16px] font-semibold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <p className="px-6 pb-5 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {item.a}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="panel h-fit" noValidate>
          <div className="flex items-center gap-2.5">
            <Mail className="h-5 w-5" />
            <h2 className="text-[22px] font-bold">Send us a message</h2>
          </div>
          <p className="mt-1.5 text-[14px] text-neutral-500">Or email us directly at {siteContent.supportEmail}.</p>

          <div className="mt-6 flex flex-col gap-4">
            <div>
              <label htmlFor="support-name" className="label">
                Name
              </label>
              <input
                id="support-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="support-email" className="label">
                Email
              </label>
              <input
                id="support-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input"
              />
            </div>
            <div>
              <label htmlFor="support-msg" className="label">
                Message
              </label>
              <textarea
                id="support-msg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what you need help with…"
                className="input-area"
              />
            </div>
            <button type="submit" className="btn btn-primary mt-2 w-full">
              Send message
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
