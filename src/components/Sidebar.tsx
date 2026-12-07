'use client'

import type { ReactNode } from 'react'
import { CATEGORIES } from '../data/products'
import { categoryIcon } from '../lib/categories'

export const ALL = 'All Products'

interface SidebarProps {
  active: string
  onChange: (value: string) => void
  /** Extra filter controls rendered under the category list. */
  extra?: ReactNode
}

export default function Sidebar({ active, onChange, extra }: SidebarProps) {
  const items = [ALL, ...CATEGORIES]

  return (
    <>
      {/* Mobile / tablet: horizontal category pills */}
      <div className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-2 lg:hidden">
        {items.map((label) => (
          <button
            key={label}
            onClick={() => onChange(label)}
            className={`chip shrink-0 ${active === label ? 'chip-active' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      <aside className="hidden w-[300px] shrink-0 border-r border-neutral-200 pr-[36px] lg:block xl:w-[325px] xl:pr-[40px] dark:border-neutral-800">
        <h2 className="pt-[50px] text-[19px] font-bold uppercase tracking-[0.12em]">Categories</h2>

        <ul className="mt-9 flex flex-col gap-[10px]">
          {items.map((label) => {
            const Icon = categoryIcon(label)
            const isActive = active === label
            return (
              <li key={label}>
                <button
                  onClick={() => onChange(label)}
                  className={`flex h-[66px] w-full items-center gap-5 rounded-full px-[28px] text-left text-[18px] transition-colors ${
                    isActive
                      ? 'bg-ink font-semibold text-white dark:bg-white dark:text-ink'
                      : 'font-normal tracking-wide text-neutral-800 hover:bg-cream dark:text-neutral-200 dark:hover:bg-neutral-900'
                  }`}
                >
                  <Icon className="h-6 w-6 shrink-0 opacity-70" />
                  {label}
                </button>
              </li>
            )
          })}
        </ul>

        {extra && <div className="mt-10 pb-10">{extra}</div>}
      </aside>
    </>
  )
}
