'use client'

import { AlertTriangle, CheckCircle2, Copy, PackagePlus, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import Modal from '../Modal'
import ProductImage from '../ProductImage'
import { useStore } from '../../context/StoreContext'
import { CATEGORIES } from '../../data/products'
import { Link } from '../../lib/router'
import { money, uid } from '../../lib/utils'
import type { Product } from '../../types'

const blank = (): Product => ({
  id: '',
  name: '',
  category: CATEGORIES[0],
  price: 10,
  rating: 4.5,
  reviews: 0,
  image: '',
  description: '',
  features: [],
  tags: [],
  stock: 20,
})

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export function AdminProducts() {
  const { products, saveProduct, deleteProduct, resetProducts, toast } = useStore()
  const [editing, setEditing] = useState<Product | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')

  const openEdit = (p: Product) => {
    setIsNew(false)
    setEditing({ ...p })
  }
  const openNew = () => {
    setIsNew(true)
    setEditing(blank())
  }
  const duplicate = (p: Product) => {
    const copy: Product = {
      ...p,
      id: `${p.id}-${Math.random().toString(36).slice(2, 5)}`,
      name: `${p.name} (Copy)`,
    }
    saveProduct(copy)
    toast('Product duplicated')
  }

  const save = () => {
    if (!editing) return
    const name = editing.name.trim()
    if (name.length < 2) return toast('Enter a product name.', 'error')
    if (!(editing.price > 0)) return toast('Price must be greater than zero.', 'error')
    if (editing.oldPrice !== undefined && editing.oldPrice <= editing.price) {
      return toast('Old price must be higher than the price.', 'error')
    }
    if (!Number.isInteger(editing.stock) || editing.stock < 0) return toast('Stock must be a whole number.', 'error')

    let id = editing.id
    if (isNew) {
      id = slug(name) || uid('p')
      if (products.some((p) => p.id === id)) id = `${id}-${Math.random().toString(36).slice(2, 5)}`
    }
    saveProduct({ ...editing, id, name })
    setEditing(null)
    toast(isNew ? 'Product created' : 'Product updated')
  }

  const rows = products.filter((p) => {
    if (catFilter !== 'All' && p.category !== catFilter) return false
    if (search && !`${p.name} ${p.category} ${p.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            className="input !w-64 !py-2.5"
            placeholder="Search products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="input !w-auto !py-2.5 pr-8"
          >
            <option value="All">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => window.confirm('Restore the original catalogue? Your changes will be lost.') && resetProducts()}
            className="btn btn-outline btn-sm"
          >
            <RotateCcw className="h-4 w-4" /> Reset catalogue
          </button>
          <button onClick={openNew} className="btn btn-primary btn-sm">
            <Plus className="h-4 w-4" /> Add product
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[28px] border border-neutral-200 bg-white/80 dark:border-neutral-800 dark:bg-neutral-900/80">
        <table className="w-full min-w-[780px] text-left text-[14px]">
          <thead className="bg-cream/80 text-[12px] uppercase tracking-wider text-neutral-500 dark:bg-neutral-900">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Badges</th>
              <th className="p-4">Stock</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-neutral-200/80 dark:border-neutral-800">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-cream">
                      <ProductImage image={p.image} name={p.name} category={p.category} label={false} className="h-full w-full" />
                    </div>
                    <Link to={`/product/${p.id}`} className="font-medium hover:underline">
                      {p.name}
                    </Link>
                  </div>
                </td>
                <td className="p-4 text-neutral-500">{p.category}</td>
                <td className="p-4">
                  <span className="font-medium">{money(p.price)}</span>
                  {p.oldPrice && <span className="ml-2 text-[12px] text-neutral-400 line-through">{money(p.oldPrice)}</span>}
                </td>
                <td className="p-4">
                  <div className="flex gap-1.5">
                    {p.featured && (
                      <button
                        onClick={() => saveProduct({ ...p, featured: false })}
                        className="rounded-full bg-[#ede7ff] px-2.5 py-0.5 text-[11px] font-semibold text-ink"
                      >
                        Featured
                      </button>
                    )}
                    {p.isNew && (
                      <button
                        onClick={() => saveProduct({ ...p, isNew: false })}
                        className="rounded-full bg-[#dff7ee] px-2.5 py-0.5 text-[11px] font-semibold text-ink"
                      >
                        New
                      </button>
                    )}
                    {!p.featured && !p.isNew && <span className="text-[12px] text-neutral-400">–</span>}
                  </div>
                </td>
                <td className={`p-4 font-medium ${p.stock === 0 ? 'text-red-600' : p.stock < 10 ? 'text-amber-600' : ''}`}>
                  {p.stock}
                </td>
                <td className="p-4">
                  <div className="flex justify-end gap-1">
                    <button onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`} className="rounded-full p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => duplicate(p)} aria-label={`Duplicate ${p.name}`} className="rounded-full p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => window.confirm(`Delete “${p.name}”?`) && (deleteProduct(p.id), toast('Product deleted'))}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-full p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={isNew ? 'Add product' : 'Edit product'} wide>
        {editing && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pn">
                Name
              </label>
              <input id="pn" className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="pc">
                Category
              </label>
              <select id="pc" className="input" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="ps">
                Stock
              </label>
              <input
                id="ps"
                type="number"
                min={0}
                className="input"
                value={editing.stock}
                onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label" htmlFor="pp">
                Price ($)
              </label>
              <input
                id="pp"
                type="number"
                min={0}
                step="0.01"
                className="input"
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label" htmlFor="po">
                Old price (optional)
              </label>
              <input
                id="po"
                type="number"
                min={0}
                step="0.01"
                className="input"
                value={editing.oldPrice ?? ''}
                onChange={(e) => setEditing({ ...editing, oldPrice: e.target.value === '' ? undefined : Number(e.target.value) })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pi">
                Image URL
              </label>
              <input id="pi" className="input" value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })} placeholder="https://…" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pd">
                Description
              </label>
              <textarea id="pd" rows={3} className="input-area" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pt">
                Tags (comma separated)
              </label>
              <input
                id="pt"
                className="input"
                value={editing.tags.join(', ')}
                onChange={(e) => setEditing({ ...editing, tags: e.target.value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean) })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pf">
                Features (one per line)
              </label>
              <textarea
                id="pf"
                rows={3}
                className="input-area"
                value={editing.features.join('\n')}
                onChange={(e) => setEditing({ ...editing, features: e.target.value.split('\n').map((t) => t.trim()).filter(Boolean) })}
              />
            </div>
            <div className="flex flex-wrap gap-6 sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-[14px]">
                <input type="checkbox" className="h-5 w-5 accent-ink" checked={!!editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })} />
                Featured
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[14px]">
                <input type="checkbox" className="h-5 w-5 accent-ink" checked={!!editing.isNew} onChange={(e) => setEditing({ ...editing, isNew: e.target.checked })} />
                New arrival
              </label>
            </div>
            <button onClick={save} className="btn btn-primary mt-2 sm:col-span-2">
              {isNew ? 'Create product' : 'Save changes'}
            </button>
          </div>
        )}
      </Modal>
    </>
  )
}

export function AdminInventory() {
  const { products, adjustStock, adminSettings, toast } = useStore()
  const [filter, setFilter] = useState<'all' | 'low' | 'out' | 'healthy'>('all')
  const [search, setSearch] = useState('')
  const threshold = adminSettings.lowStockThreshold

  const outCount = products.filter((p) => p.stock === 0).length
  const lowCount = products.filter((p) => p.stock > 0 && p.stock < threshold).length
  const totalUnits = products.reduce((s, p) => s + p.stock, 0)
  const stockValue = products.reduce((s, p) => s + p.stock * p.price, 0)

  const rows = products.filter((p) => {
    if (filter === 'out' && p.stock !== 0) return false
    if (filter === 'low' && !(p.stock > 0 && p.stock < threshold)) return false
    if (filter === 'healthy' && p.stock < threshold) return false
    if (search && !`${p.name} ${p.category}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const restockLow = () => {
    products.filter((p) => p.stock < threshold).forEach((p) => adjustStock(p.id, p.stock + 20))
    toast('Restocked all low-stock items (+20 units each)')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel !p-5">
          <p className="text-[13px] text-neutral-500">Total units in stock</p>
          <p className="mt-1 text-[28px] font-bold">{totalUnits}</p>
        </div>
        <div className="panel !p-5">
          <p className="text-[13px] text-neutral-500">Retail stock value</p>
          <p className="mt-1 text-[28px] font-bold">{money(stockValue)}</p>
        </div>
        <div className="panel !p-5">
          <p className="text-[13px] text-neutral-500">Low stock (&lt; {threshold})</p>
          <p className="mt-1 text-[28px] font-bold text-amber-600">{lowCount}</p>
        </div>
        <div className="panel !p-5">
          <p className="text-[13px] text-neutral-500">Out of stock</p>
          <p className="mt-1 text-[28px] font-bold text-red-600">{outCount}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${products.length})` },
            { id: 'low', label: `Low (${lowCount})` },
            { id: 'out', label: `Out of stock (${outCount})` },
            { id: 'healthy', label: 'Healthy' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id as typeof filter)}
              className={`chip ${filter === f.id ? 'chip-active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            className="input !w-56 !py-2.5"
            placeholder="Search SKU or item…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {(lowCount > 0 || outCount > 0) && (
            <button onClick={restockLow} className="btn btn-primary btn-sm">
              <PackagePlus className="h-4 w-4" /> Restock low (+20)
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-[28px] border border-neutral-200 bg-white/80 dark:border-neutral-800 dark:bg-neutral-900/80">
        <table className="w-full min-w-[740px] text-left text-[14px]">
          <thead className="bg-cream/80 text-[12px] uppercase tracking-wider text-neutral-500 dark:bg-neutral-900">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Health</th>
              <th className="p-4">Current stock</th>
              <th className="p-4 text-right">Quick adjust</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const status = p.stock === 0 ? 'Out of stock' : p.stock < threshold ? 'Low stock' : 'In stock'
              return (
                <tr key={p.id} className="border-t border-neutral-200/80 dark:border-neutral-800">
                  <td className="p-4 font-medium">{p.name}</td>
                  <td className="p-4 text-neutral-500">{p.category}</td>
                  <td className="p-4">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
                        p.stock === 0
                          ? 'bg-red-100 text-red-700'
                          : p.stock < threshold
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {p.stock < threshold ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      {status}
                    </span>
                  </td>
                  <td className="p-4">
                    <input
                      type="number"
                      min={0}
                      value={p.stock}
                      onChange={(e) => adjustStock(p.id, Number(e.target.value))}
                      aria-label={`Stock for ${p.name}`}
                      className="w-24 rounded-full border border-neutral-300 bg-transparent px-3 py-1.5 text-center font-semibold dark:border-neutral-700"
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex justify-end gap-1.5">
                      {[-5, -1, 1, 5, 10].map((delta) => (
                        <button
                          key={delta}
                          onClick={() => adjustStock(p.id, p.stock + delta)}
                          className="rounded-full border border-neutral-200 px-3 py-1 text-[12px] font-semibold hover:border-ink dark:border-neutral-700"
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
