'use client'

import { Check } from 'lucide-react'
import { useState } from 'react'
import AddressForm from '../components/AddressForm'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { INTERVALS, planPrice } from '../data/plans'
import { EMPTY_ADDRESS, validateAddress } from '../lib/address'
import { navigate } from '../lib/router'
import { money } from '../lib/utils'
import type { Address, Interval } from '../types'

export default function Subscriptions() {
  const { user } = useAuth()
  const { plans, subscribe, address: saved, saveAddress, mySubs, toast } = useStore()
  const [interval, setInterval] = useState<Interval>('monthly')
  const [planId, setPlanId] = useState<string | null>(null)
  const [address, setAddress] = useState<Address>(saved ?? { ...EMPTY_ADDRESS, fullName: user?.name ?? '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const plan = plans.find((p) => p.id === planId)
  const cfg = INTERVALS.find((i) => i.id === interval) ?? INTERVALS[0]

  const choose = (id: string) => {
    if (!user) {
      toast('Log in to start a subscription.', 'error')
      return navigate('/login?next=%2Fsubscriptions')
    }
    if (mySubs.some((s) => s.planId === id && s.status !== 'cancelled')) {
      toast('You already have this plan. Manage it in your dashboard.', 'error')
      return navigate('/dashboard?tab=subscriptions')
    }
    setAddress(saved ?? { ...EMPTY_ADDRESS, fullName: user.name })
    setErrors({})
    setPlanId(id)
  }

  const confirm = () => {
    if (!plan) return
    const errs = validateAddress(address)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    saveAddress(address)
    const sub = subscribe(plan.id, interval, address)
    setPlanId(null)
    if (sub) {
      toast(`Subscribed to ${plan.name}!`)
      navigate('/dashboard?tab=subscriptions')
    }
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="text-center">
        <p className="eyebrow mb-3">Subscriptions</p>
        <h1 className="section-title mx-auto max-w-2xl">A curated stationery box, delivered on repeat</h1>
        <p className="mx-auto mt-4 max-w-xl text-[17px] text-neutral-600 dark:text-neutral-400">
          Pause, skip or cancel whenever you like. Your first box ships within 3 days.
        </p>

        <div className="mt-8 inline-flex rounded-full border border-neutral-300 p-1 dark:border-neutral-700">
          {INTERVALS.map((i) => (
            <button
              key={i.id}
              onClick={() => setInterval(i.id)}
              className={`rounded-full px-6 py-2.5 text-[14px] font-semibold transition ${
                interval === i.id ? 'bg-ink text-white dark:bg-white dark:text-ink' : ''
              }`}
            >
              {i.label}
              {i.save > 0 && <span className="ml-2 rounded-full bg-olive px-2 py-0.5 text-[11px] text-ink">Save {i.save}%</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.id}
            className={`flex flex-col rounded-[36px] p-9 ${
              p.highlight ? 'bg-ink text-white' : 'border border-neutral-200 dark:border-neutral-800'
            }`}
          >
            {p.highlight && <span className="badge-olive mb-4 self-start">Most popular</span>}
            <p className="text-[24px] font-bold">{p.name}</p>
            <p className={`mt-2 text-[14px] ${p.highlight ? 'text-white/70' : 'text-neutral-500'}`}>{p.blurb}</p>
            <p className="mt-6 text-[44px] font-bold leading-none">
              {money(planPrice(p, interval))}
              <span className="ml-1 text-[15px] font-normal opacity-60">/ {cfg.months === 1 ? 'month' : '3 months'}</span>
            </p>
            <ul className="mt-8 flex flex-1 flex-col gap-3">
              {p.perks.map((perk) => (
                <li key={perk} className="flex items-start gap-3 text-[15px]">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-olive" />
                  {perk}
                </li>
              ))}
            </ul>
            <button onClick={() => choose(p.id)} className={`btn mt-9 w-full ${p.highlight ? 'btn-olive' : 'btn-primary'}`}>
              Choose {p.name}
            </button>
          </div>
        ))}
      </div>

      <Modal open={!!plan} onClose={() => setPlanId(null)} title={plan ? `Subscribe to ${plan.name}` : ''} wide>
        {plan && (
          <>
            <p className="mb-6 text-neutral-500">
              {money(planPrice(plan, interval))} {cfg.months === 1 ? 'every month' : 'every 3 months'}. The first box is billed today.
            </p>
            <AddressForm value={address} onChange={setAddress} errors={errors} />
            <p className="mt-5 rounded-2xl bg-cream px-4 py-3 text-[13px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              Demo store: no payment is taken.
            </p>
            <button onClick={confirm} className="btn btn-primary mt-6 w-full">
              Confirm subscription
            </button>
          </>
        )}
      </Modal>
    </div>
  )
}
