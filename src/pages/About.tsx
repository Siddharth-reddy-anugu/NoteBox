'use client'

import { ArrowRight, Award, Heart, Leaf, Truck } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { Link } from '../lib/router'

const VALUES = [
  {
    icon: Award,
    title: 'Thoughtful materials',
    text: 'Every notebook, pen and desk tool is tested for smooth writing, minimal bleed-through and everyday durability.',
  },
  {
    icon: Heart,
    title: 'Built around your workflow',
    text: 'Whether you are revising for exams, sketching wireframes or planning your week, our kits adapt to how you work.',
  },
  {
    icon: Truck,
    title: 'Fast, reliable delivery',
    text: 'Orders ship within 2 business days with protective packaging and free shipping on orders over $50.',
  },
  {
    icon: Leaf,
    title: 'Curated, not cluttered',
    text: 'Instead of overwhelming aisles, we focus on 30+ well-made essentials that pair effortlessly together.',
  },
]

const TESTIMONIALS = [
  {
    name: 'Aanya P.',
    role: 'Design student',
    text: 'The study kit generator picked exactly what my course needed, and the paper quality is better than anything in my local shop.',
  },
  {
    name: 'Rohan K.',
    role: 'Software engineer',
    text: 'My Creator Crate subscription arrives right when my notebooks run out. The grid pads are perfect for whiteboarding.',
  },
  {
    name: 'Meera S.',
    role: 'Teacher',
    text: 'I built twelve custom kits for my class in one evening. The kids loved opening them.',
  },
]

export default function About() {
  const { siteContent, adminSettings, products } = useStore()
  return (
    <div className="wrap py-12 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <p className="eyebrow mb-3">About Us</p>
          <h1 className="section-title">{siteContent.aboutHeadline}</h1>
          <p className="mt-5 text-[17px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            {siteContent.aboutDescription}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className="btn btn-primary">
              Browse collection <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/support" className="btn btn-outline">
              Contact & FAQ
            </Link>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          {[
            [`${products.length}+`, 'Curated essentials'],
            ['4.8★', 'Average customer rating'],
            [`$${adminSettings.freeShippingOver}`, 'Free shipping threshold'],
            ['30 days', 'No-questions-asked returns'],
          ].map(([value, label]) => (
            <div key={label} className="panel">
              <dt className="text-[32px] font-bold">{value}</dt>
              <dd className="mt-1 text-[14px] text-neutral-500">{label}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="mt-16">
        <p className="eyebrow mb-3">Our promise</p>
        <h2 className="section-title mb-8">What makes NoteBox different</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="panel flex gap-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream text-ink dark:bg-neutral-800 dark:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-[20px] font-semibold">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <p className="eyebrow mb-3">Community</p>
        <h2 className="section-title mb-8">What customers say</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="panel flex flex-col justify-between">
              <div>
                <p className="text-olive-deep">★★★★★</p>
                <blockquote className="mt-4 text-[16px] leading-relaxed">“{t.text}”</blockquote>
              </div>
              <figcaption className="mt-5 text-[14px] text-neutral-500">
                <span className="font-semibold text-ink dark:text-white">{t.name}</span> · {t.role}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}
