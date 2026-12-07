'use client'

import { useStore } from '../context/StoreContext'

export default function Toasts() {
  const { toasts, dismissToast } = useStore()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismissToast(t.id)}
          className={`pointer-events-auto rounded-full px-6 py-3 text-[14px] font-medium shadow-xl ${
            t.tone === 'error' ? 'bg-red-600 text-white' : 'bg-ink text-white dark:bg-white dark:text-ink'
          }`}
        >
          {t.message}
        </button>
      ))}
    </div>
  )
}
