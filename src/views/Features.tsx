'use client'

import { ArrowRight, Gift, Layers, Package, Repeat, ShieldCheck, Sparkles, Truck, Wrench } from 'lucide-react'
import { Link } from '../lib/router'

const CORE_FEATURES = [
  {
    icon: Wrench,
    title: 'Custom Kit Builder',
    description: 'Pick a box size, fill every slot with your favourite notebooks, pens and tools, and add a personal label. Full boxes get 10% off.',
    to: '/kit-builder',
    cta: 'Open Kit Builder',
    tone: 'bg-ink text-white',
    iconTone: 'text-olive',
  },
  {
    icon: Sparkles,
    title: 'Smart Study Kit',
    description: 'Select your level, subjects and budget. We assemble a balanced stationery kit tailored to your workload in seconds.',
    to: '/study-kit',
    cta: 'Generate a Study Kit',
    tone: 'bg-olive text-ink',
    iconTone: 'text-ink',
  },
  {
    icon: Gift,
    title: 'Mystery Stationery Box',
    description: 'Guaranteed retail value above what you pay. Choose a tier and unbox an interactive surprise reveal.',
    to: '/mystery-box',
    cta: 'Explore Mystery Box',
    tone: 'bg-cream text-ink dark:bg-neutral-900 dark:text-white',
    iconTone: 'text-ink dark:text-white',
  },
  {
    icon: Repeat,
    title: 'Flexible Subscriptions',
    description: 'Receive curated essentials monthly, every two months or quarterly. Pause, skip or cancel any time from your dashboard.',
    to: '/subscriptions',
    cta: 'View Plans',
    tone: 'panel',
    iconTone: 'text-ink dark:text-white',
  },
]

const STEPS = [
  { icon: Package, title: 'Pick or personalise', text: 'Browse individual essentials, build a custom box or generate a study kit.' },
  { icon: Truck, title: 'We pack and ship', text: 'Orders leave within 2 business days with free shipping on orders over $50.' },
  { icon: ShieldCheck, title: 'Love it or return it', text: '30-day returns on unused items, no questions asked.' },
]

export default function Features() {
  return (
    <div className="wrap py-12 lg:py-16">
      <div className="max-w-3xl">
        <p className="eyebrow mb-3">Features</p>
        <h1 className="section-title">Everything you need to build your desk setup</h1>
        <p className="mt-4 text-[17px] leading-relaxed text-neutral-600 dark:text-neutral-400">
          NoteBox goes beyond a standard stationery store with interactive kit builders, smart study recommendations,
          surprise boxes and flexible refills.
        </p>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {CORE_FEATURES.map(({ icon: Icon, title, description, to, cta, tone, iconTone }) => (
          <Link
            key={title}
            to={to}
            className={`group flex min-h-[260px] flex-col justify-between rounded-[32px] p-8 transition-transform hover:-translate-y-1 ${tone}`}
          >
            <Icon className={`h-9 w-9 ${iconTone}`} />
            <div className="mt-6">
              <h2 className="text-[26px] font-bold">{title}</h2>
              <p className="mt-2.5 text-[15px] leading-relaxed opacity-80">{description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-[15px] font-semibold">
                {cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      <section className="mt-16 rounded-[36px] bg-cream p-8 sm:p-12 dark:bg-neutral-900">
        <div className="mb-8 flex items-center gap-3">
          <Layers className="h-6 w-6 text-olive-deep" />
          <h2 className="text-[26px] font-bold">How NoteBox works</h2>
        </div>
        <div className="grid gap-8 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="flex gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-ink shadow-sm dark:bg-neutral-800 dark:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="eyebrow mb-1">Step {i + 1}</p>
                <p className="text-[18px] font-semibold">{title}</p>
                <p className="mt-1 text-[14px] text-neutral-600 dark:text-neutral-400">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-6 rounded-[32px] border border-neutral-200 p-8 dark:border-neutral-800">
        <div>
          <h2 className="text-[24px] font-bold">Ready to explore the collection?</h2>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">
            Browse 30+ everyday essentials or start building your own custom kit.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/shop" className="btn btn-primary">
            Shop all products <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/kit-builder" className="btn btn-outline">
            Build a custom kit
          </Link>
        </div>
      </div>
    </div>
  )
}
