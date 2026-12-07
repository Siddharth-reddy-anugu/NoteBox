'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { Link } from '../lib/router'

export default function Wishlist() {
  const { user } = useAuth()
  const { products, wishlist, collections, createCollection, deleteCollection, toggleInCollection, addToCart } = useStore()
  const [tab, setTab] = useState<string>('wishlist')
  const [name, setName] = useState('')

  if (!user) {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[32px] font-bold">Save your favourites</p>
        <p className="mt-3 text-neutral-500">Log in to build a wishlist and organise products into collections.</p>
        <Link to="/login?next=%2Fwishlist" className="btn btn-primary mt-8">
          Log in
        </Link>
      </div>
    )
  }

  const collection = collections.find((c) => c.id === tab)
  const ids = collection ? collection.productIds : wishlist
  const items = ids.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined)

  const create = () => {
    if (!name.trim()) return
    const id = createCollection(name)
    setName('')
    setTab(id)
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="section-title mb-8">Wishlist & collections</h1>

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <button onClick={() => setTab('wishlist')} className={`chip ${tab === 'wishlist' ? 'chip-active' : ''}`}>
          Wishlist ({wishlist.length})
        </button>
        {collections.map((c) => (
          <button key={c.id} onClick={() => setTab(c.id)} className={`chip ${tab === c.id ? 'chip-active' : ''}`}>
            {c.name} ({c.productIds.length})
          </button>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            create()
          }}
          className="flex items-center gap-2"
        >
          <input className="input !w-48 !py-2" placeholder="New collection" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="submit" aria-label="Create collection" className="btn btn-outline btn-sm !px-3.5">
            <Plus className="h-4 w-4" />
          </button>
        </form>
      </div>

      {collection && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-cream p-5 dark:bg-neutral-900">
          <p className="font-medium">
            {collection.name} · {items.length} {items.length === 1 ? 'item' : 'items'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => items.forEach((p) => addToCart(p))}
              disabled={items.length === 0}
              className="btn btn-primary btn-sm"
            >
              Add all to cart
            </button>
            <button
              onClick={() => {
                deleteCollection(collection.id)
                setTab('wishlist')
              }}
              className="btn btn-outline btn-sm"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-[22px] font-semibold">{collection ? 'This collection is empty' : 'Your wishlist is empty'}</p>
          <p className="mt-2 text-neutral-500">
            {collection ? 'Open a product and choose “Save to collection”.' : 'Tap the heart on any product to save it here.'}
          </p>
          <Link to="/shop" className="btn btn-primary mt-6">
            Browse the shop
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-[25px] gap-y-[45px] sm:grid-cols-2 xl:grid-cols-4">
          {items.map((p) => (
            <div key={p.id}>
              <ProductCard product={p} />
              {collection && (
                <button onClick={() => toggleInCollection(collection.id, p.id)} className="mt-3 pl-1 text-[13px] text-neutral-500 underline">
                  Remove from collection
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
