'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { DEFAULT_DELIVERY_PARTNERS, DEMO_DELIVERY_PARTNER } from '../data/adminDefaults'
import { hasGoogleClientId, signInWithGooglePopup } from '../lib/googleAuth'
import { readLocal, writeLocal } from '../lib/storage'
import { authMode, supabase } from '../lib/supabase'
import { ensureSupabaseProfile, fetchSupabaseRole, provisionSupabaseDeliveryAuth } from '../lib/supabaseDb'
import { sha256, uid } from '../lib/utils'
import type { Role, User } from '../types'

interface LocalUser extends User {
  hash: string
}

export interface AuthResult {
  error?: string
  info?: string
}

export interface DeliveryCredentialInput {
  partnerId: string
  name: string
  email: string
  password: string
}

interface AuthCtx {
  user: User | null
  loading: boolean
  mode: 'supabase' | 'local'
  login: (email: string, password: string) => Promise<AuthResult>
  loginWithGoogle: () => Promise<AuthResult>
  signup: (name: string, email: string, password: string) => Promise<AuthResult>
  logout: () => Promise<void>
  updateName: (name: string) => Promise<void>
  /** Accounts known to this browser (local mode only). */
  localUsers: () => User[]
  /** Update a local account's role (local mode only). */
  setUserRole: (id: string, role: Role) => void
  /** Provision or update credentials for a delivery partner account. */
  createDeliveryAccount: (input: DeliveryCredentialInput) => Promise<{ authUserId?: string; error?: string }>
  /** Remove local credentials when a delivery partner is deleted. */
  removeDeliveryAccount: (email: string) => void
}

const USERS_KEY = 'nb_users'
const SESSION_KEY = 'nb_session'

export const DEMO_ADMIN = { email: 'admin@notebox.test', password: 'admin123' }

const ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? '')
  .split(',')
  .map((s: string) => s.trim().toLowerCase())
  .filter(Boolean)

const roleFor = (email: string): Role => (ADMIN_EMAILS.includes(email.toLowerCase()) ? 'admin' : 'user')

function fromSupabase(u: SupabaseUser): User {
  const email = u.email ?? ''
  const meta = (u.user_metadata ?? {}) as { name?: string; role?: string; partner_id?: string }
  const appRole = (u.app_metadata ?? {}) as { role?: string }
  let role: Role = roleFor(email)
  if (appRole.role === 'admin' || meta.role === 'admin') role = 'admin'
  else if (appRole.role === 'delivery' || meta.role === 'delivery') role = 'delivery'
  return {
    id: u.id,
    email,
    name: meta.name || email.split('@')[0] || 'Friend',
    role,
    partnerId: meta.partner_id,
  }
}

async function resolveSupabaseUser(u: SupabaseUser): Promise<User> {
  const base = fromSupabase(u)
  const db = (await ensureSupabaseProfile(base.name)) ?? (await fetchSupabaseRole(u.id, base.email))
  if (!db) return base
  return {
    ...base,
    role: base.role === 'admin' ? 'admin' : (db.role ?? base.role),
    partnerId: db.partnerId ?? base.partnerId,
  }
}

const strip = (u: LocalUser): User => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  partnerId: u.partnerId,
})

async function seedLocalAccounts() {
  const users = readLocal<LocalUser[]>(USERS_KEY, [])
  let changed = false

  if (!users.some((u) => u.email === DEMO_ADMIN.email)) {
    users.push({
      id: 'u_admin',
      email: DEMO_ADMIN.email,
      name: 'Store Admin',
      role: 'admin',
      hash: await sha256(DEMO_ADMIN.password),
    })
    changed = true
  }

  for (const partner of DEFAULT_DELIVERY_PARTNERS) {
    const mail = partner.email.toLowerCase()
    if (!users.some((u) => u.email === mail)) {
      users.push({
        id: `u_${partner.id}`,
        email: mail,
        name: partner.name,
        role: 'delivery',
        partnerId: partner.id,
        hash: await sha256(DEMO_DELIVERY_PARTNER.password),
      })
      changed = true
    }
  }

  if (changed) writeLocal(USERS_KEY, users)
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    if (supabase) {
      const hadOAuthCode = new URLSearchParams(window.location.search).has('code')
      supabase.auth.getSession().then(async ({ data }) => {
        if (cancelled) return
        const resolved = data.session ? await resolveSupabaseUser(data.session.user) : null
        setUser(resolved)
        setLoading(false)
        if (hadOAuthCode && resolved) {
          window.history.replaceState({}, '', window.location.pathname)
          window.location.replace(resolved.role === 'delivery' ? '/delivery' : '/shop')
        }
      })
      const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
        const resolved = session ? await resolveSupabaseUser(session.user) : null
        if (!cancelled) {
          setUser(resolved)
          if (event === 'SIGNED_IN' && resolved && new URLSearchParams(window.location.search).has('code')) {
            window.history.replaceState({}, '', window.location.pathname)
            window.location.replace(resolved.role === 'delivery' ? '/delivery' : '/shop')
          }
        }
      })
      return () => {
        cancelled = true
        sub.subscription.unsubscribe()
      }
    }

    ;(async () => {
      await seedLocalAccounts()
      const id = readLocal<string | null>(SESSION_KEY, null)
      const found = readLocal<LocalUser[]>(USERS_KEY, []).find((u) => u.id === id)
      if (cancelled) return
      setUser(found ? strip(found) : null)
      setLoading(false)
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const mail = email.trim().toLowerCase()
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: mail, password })
      if (error) return { error: error.message }
      if (data.session?.user) {
        const resolved = await resolveSupabaseUser(data.session.user)
        setUser(resolved)
      }
      return {}
    }
    const hash = await sha256(password)
    const found = readLocal<LocalUser[]>(USERS_KEY, []).find((u) => u.email === mail)
    if (!found || found.hash !== hash) return { error: 'Incorrect email or password.' }
    writeLocal(SESSION_KEY, found.id)
    setUser(strip(found))
    return {}
  }, [])

  const loginWithGoogle = useCallback(async (): Promise<AuthResult> => {
    if (supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + '/',
          queryParams: { prompt: 'select_account' },
        },
      })
      return error ? { error: error.message } : {}
    }

    if (hasGoogleClientId) {
      try {
        const profile = await signInWithGooglePopup()
        const users = readLocal<LocalUser[]>(USERS_KEY, [])
        let found = users.find((u) => u.email.toLowerCase() === profile.email)
        if (!found) {
          found = {
            id: uid('u'),
            email: profile.email,
            name: profile.name,
            role: roleFor(profile.email),
            hash: await sha256(profile.sub),
          }
          writeLocal(USERS_KEY, [...users, found])
        } else if (found.name !== profile.name && found.role === 'user') {
          found = { ...found, name: profile.name }
          writeLocal(
            USERS_KEY,
            users.map((u) => (u.id === found!.id ? found! : u)),
          )
        }
        writeLocal(SESSION_KEY, found.id)
        setUser(strip(found))
        return {}
      } catch (err) {
        return { error: err instanceof Error ? err.message : 'Google sign-in failed.' }
      }
    }

    return {
      error:
        'Google Sign-In needs a real OAuth key: add NEXT_PUBLIC_GOOGLE_CLIENT_ID (from Google Cloud Console) or NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the dev server.',
    }
  }, [])

  const signup = useCallback(async (name: string, email: string, password: string): Promise<AuthResult> => {
    const mail = email.trim().toLowerCase()
    const cleanName = name.trim()
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: mail,
        password,
        options: { data: { name: cleanName, role: 'user' } },
      })
      if (error) return { error: error.message }
      if (!data.session) return { info: 'Check your inbox to confirm your email, then log in.' }
      const resolved = await resolveSupabaseUser(data.session.user)
      setUser(resolved)
      return {}
    }
    const users = readLocal<LocalUser[]>(USERS_KEY, [])
    if (users.some((u) => u.email === mail)) return { error: 'An account with this email already exists.' }
    const created: LocalUser = {
      id: uid('u'),
      email: mail,
      name: cleanName,
      role: roleFor(mail),
      hash: await sha256(password),
    }
    writeLocal(USERS_KEY, [...users, created])
    writeLocal(SESSION_KEY, created.id)
    setUser(strip(created))
    return {}
  }, [])

  const logout = useCallback(async () => {
    if (supabase) await supabase.auth.signOut()
    else {
      writeLocal(SESSION_KEY, null)
      setUser(null)
    }
  }, [])

  const updateName = useCallback(
    async (name: string) => {
      const clean = name.trim()
      if (!user || !clean) return
      if (supabase) {
        await supabase.auth.updateUser({ data: { name: clean } })
      } else {
        const users = readLocal<LocalUser[]>(USERS_KEY, []).map((u) => (u.id === user.id ? { ...u, name: clean } : u))
        writeLocal(USERS_KEY, users)
      }
      setUser({ ...user, name: clean })
    },
    [user],
  )

  const localUsers = useCallback(() => readLocal<LocalUser[]>(USERS_KEY, []).map(strip), [])

  const setUserRole = useCallback(
    (id: string, role: Role) => {
      if (supabase) return
      const users = readLocal<LocalUser[]>(USERS_KEY, []).map((u) => (u.id === id ? { ...u, role } : u))
      writeLocal(USERS_KEY, users)
      if (user?.id === id) setUser({ ...user, role })
    },
    [user],
  )

  const createDeliveryAccount = useCallback(
    async (input: DeliveryCredentialInput): Promise<{ authUserId?: string; error?: string }> => {
      const mail = input.email.trim().toLowerCase()
      const cleanName = input.name.trim()
      if (supabase) {
        return provisionSupabaseDeliveryAuth({
          partnerId: input.partnerId,
          name: cleanName,
          email: mail,
          password: input.password,
        })
      }

      const users = readLocal<LocalUser[]>(USERS_KEY, [])
      const existingByPartner = users.find((u) => u.partnerId === input.partnerId)
      const existingByEmail = users.find((u) => u.email === mail)

      if (existingByEmail && existingByEmail.partnerId !== input.partnerId) {
        return { error: 'Another account already uses that email address.' }
      }

      const hash = input.password ? await sha256(input.password) : existingByPartner?.hash
      if (!hash) return { error: 'Password is required for a new delivery partner.' }

      if (existingByPartner) {
        const updated = users.map((u) =>
          u.partnerId === input.partnerId
            ? { ...u, email: mail, name: cleanName, role: 'delivery' as Role, hash }
            : u,
        )
        writeLocal(USERS_KEY, updated)
        return { authUserId: existingByPartner.id }
      }

      const created: LocalUser = {
        id: `u_${input.partnerId}`,
        email: mail,
        name: cleanName,
        role: 'delivery',
        partnerId: input.partnerId,
        hash,
      }
      writeLocal(USERS_KEY, [...users, created])
      return { authUserId: created.id }
    },
    [],
  )

  const removeDeliveryAccount = useCallback((email: string) => {
    if (supabase) return
    const mail = email.trim().toLowerCase()
    const users = readLocal<LocalUser[]>(USERS_KEY, []).filter((u) => !(u.role === 'delivery' && u.email === mail))
    writeLocal(USERS_KEY, users)
  }, [])

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      loading,
      mode: authMode,
      login,
      loginWithGoogle,
      signup,
      logout,
      updateName,
      localUsers,
      setUserRole,
      createDeliveryAccount,
      removeDeliveryAccount,
    }),
    [
      user,
      loading,
      login,
      loginWithGoogle,
      signup,
      logout,
      updateName,
      localUsers,
      setUserRole,
      createDeliveryAccount,
      removeDeliveryAccount,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
