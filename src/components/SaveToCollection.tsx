'use client'

import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import Modal from './Modal'

interface Props {
  productId: string
  open: boolean
  onClose: () => void
}

export default function SaveToCollection({ productId, open, onClose }: Props) {
  const { collections, createCollection, toggleInCollection } = useStore()
  const [name, setName] = useState('')

  const create = () => {
    if (!name.trim()) return
    const id = createCollection(name)
    toggleInCollection(id, productId)
    setName('')
  }

  return (
    <Modal open={open} onClose={onClose} title="Save to collection">
      {collections.length === 0 ? (
        <p className="mb-5 text-neutral-500">You have no collections yet. Create one below, such as “Back to school”.</p>
      ) : (
        <ul className="mb-5 flex flex-col gap-2">
          {collections.map((c) => {
            const inside = c.productIds.includes(productId)
            return (
              <li key={c.id}>
                <button
                  onClick={() => toggleInCollection(c.id, productId)}
                  className="flex w-full items-center justify-between rounded-full border border-neutral-200 px-5 py-3 text-left hover:border-ink dark:border-neutral-700 dark:hover:border-white"
                >
                  <span className="font-medium">{c.name}</span>
                  <span className="flex items-center gap-2 text-[13px] text-neutral-500">
                    {c.productIds.length} items
                    {inside && <Check className="h-4 w-4 text-green-600" />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          create()
        }}
        className="flex gap-3"
      >
        <input className="input" placeholder="New collection name" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn btn-primary shrink-0 !px-5" aria-label="Create collection">
          <Plus className="h-5 w-5" />
        </button>
      </form>
    </Modal>
  )
}
