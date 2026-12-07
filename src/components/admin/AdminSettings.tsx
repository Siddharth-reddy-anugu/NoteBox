'use client'

import { RotateCcw, Shield, Store } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { ALL_ADMIN_MODULES, DEFAULT_ADMIN_SETTINGS } from '../../data/adminDefaults'
import { fetchSupabaseProfiles, updateSupabaseProfileRole } from '../../lib/supabaseDb'
import type { AdminModuleKey, Role } from '../../types'

export default function AdminSettings() {
  const { localUsers, setUserRole, mode } = useAuth()
  const { adminSettings, saveAdminSettings, resetAdminSettings, toast } = useStore()
  const [draft, setDraft] = useState(adminSettings)
  const [team, setTeam] = useState(localUsers)

  useEffect(() => {
    if (mode !== 'supabase') return
    fetchSupabaseProfiles().then((list) => {
      if (list) setTeam(list)
    })
  }, [mode])

  const saveGeneral = (e: FormEvent) => {
    e.preventDefault()
    saveAdminSettings(draft)
    toast('Admin settings saved')
  }

  const togglePermission = (roleId: string, mod: AdminModuleKey) => {
    const updated = {
      ...draft,
      roles: draft.roles.map((r) =>
        r.id !== roleId ? r : { ...r, permissions: { ...r.permissions, [mod]: !r.permissions[mod] } },
      ),
    }
    setDraft(updated)
    saveAdminSettings(updated)
  }

  const changeAccountRole = async (id: string, role: Role) => {
    if (mode === 'supabase') {
      const err = await updateSupabaseProfileRole(id, role)
      if (err) {
        toast(`Failed to update role: ${err}`, 'error')
        return
      }
      setTeam((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)))
    } else {
      setUserRole(id, role)
      setTeam(localUsers())
    }
    toast(`Account role updated to ${role}`)
  }

  return (
    <div className="flex flex-col gap-8">
      <form onSubmit={saveGeneral} className="panel">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Store className="h-5 w-5" />
            <div>
              <h2 className="text-[20px] font-bold">Store configuration</h2>
              <p className="text-[13px] text-neutral-500">Shipping thresholds, alerts, and storewide announcement bar</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                resetAdminSettings()
                setDraft(DEFAULT_ADMIN_SETTINGS)
                toast('Settings restored to defaults')
              }}
              className="btn btn-outline btn-sm"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Save settings
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="st-name">
              Store name
            </label>
            <input
              id="st-name"
              value={draft.storeName}
              onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="st-free">
              Free shipping over ($)
            </label>
            <input
              id="st-free"
              type="number"
              min={0}
              value={draft.freeShippingOver}
              onChange={(e) => setDraft({ ...draft, freeShippingOver: Math.max(0, Number(e.target.value)) })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="st-flat">
              Flat shipping rate ($)
            </label>
            <input
              id="st-flat"
              type="number"
              min={0}
              step="0.5"
              value={draft.flatShipping}
              onChange={(e) => setDraft({ ...draft, flatShipping: Math.max(0, Number(e.target.value)) })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="st-low">
              Low-stock alert threshold
            </label>
            <input
              id="st-low"
              type="number"
              min={1}
              value={draft.lowStockThreshold}
              onChange={(e) => setDraft({ ...draft, lowStockThreshold: Math.max(1, Number(e.target.value)) })}
              className="input"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="label" htmlFor="st-banner">
              Site-wide announcement banner (optional — leave blank to hide)
            </label>
            <input
              id="st-banner"
              value={draft.maintenanceBanner}
              onChange={(e) => setDraft({ ...draft, maintenanceBanner: e.target.value })}
              placeholder="e.g. Free shipping on orders over $50 with code WELCOME15"
              className="input"
            />
          </div>
        </div>
      </form>

      {/* Role permissions matrix */}
      <section className="panel">
        <div className="mb-5 flex items-center gap-2.5">
          <Shield className="h-5 w-5" />
          <div>
            <h2 className="text-[20px] font-bold">Role permissions matrix</h2>
            <p className="text-[13px] text-neutral-500">Configure which admin portal modules each team role can access</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 dark:border-neutral-800">
                <th className="py-3 pr-4">Module</th>
                {draft.roles.map((r) => (
                  <th key={r.id} className="px-3 py-3 text-center font-semibold text-ink dark:text-white">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ALL_ADMIN_MODULES.map((m) => (
                <tr key={m.id} className="border-b border-neutral-100 dark:border-neutral-800/70">
                  <td className="py-3 pr-4 font-medium">{m.label}</td>
                  {draft.roles.map((r) => (
                    <td key={r.id} className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={!!r.permissions[m.id]}
                        onChange={() => togglePermission(r.id, m.id)}
                        aria-label={`${r.name} access to ${m.label}`}
                        className="h-4 w-4 cursor-pointer accent-ink"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Team & account access */}
      <section className="panel">
        <h2 className="mb-1 text-[20px] font-bold">Account access ({team.length})</h2>
        <p className="mb-5 text-[13px] text-neutral-500">
          {mode === 'local'
            ? 'Promote or demote registered local accounts between user and admin.'
            : 'Supabase role assignments are managed via Supabase app metadata.'}
        </p>

        {team.length === 0 ? (
          <p className="text-[14px] text-neutral-500">No local accounts found.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {team.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 px-4 py-3 text-[14px] dark:border-neutral-800"
              >
                <div>
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-[12px] text-neutral-500">{u.email}</p>
                </div>
                <select
                  value={u.role}
                  onChange={(e) => void changeAccountRole(u.id, e.target.value as Role)}
                  aria-label={`Role for ${u.email}`}
                  className="rounded-full border border-neutral-300 bg-transparent px-3.5 py-1.5 text-[13px] capitalize dark:border-neutral-700"
                >
                  <option value="user" className="text-ink">
                    user
                  </option>
                  <option value="delivery" className="text-ink">
                    delivery
                  </option>
                  <option value="admin" className="text-ink">
                    admin
                  </option>
                </select>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
