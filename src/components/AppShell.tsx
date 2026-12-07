'use client'

import { Suspense, useEffect, type ReactNode } from 'react'
import Footer from './Footer'
import Header from './Header'
import HelpWidget from './HelpWidget'
import Toasts from './Toasts'
import { AuthProvider } from '../context/AuthContext'
import { StoreProvider, useStore } from '../context/StoreContext'
import { useLocation } from '../lib/router'

function AmbientBackdrop() {
  const { path } = useLocation()
  if (path === '/' || path === '/login' || path === '/signup') return null
  return <div aria-hidden="true" className="nb-site-aura pointer-events-none fixed inset-0 -z-10" />
}

function AnnouncementBar() {
  const { adminSettings } = useStore()
  if (!adminSettings.maintenanceBanner.trim()) return null
  return (
    <div className="bg-ink px-4 py-2 text-center text-[13px] font-medium text-white dark:bg-white dark:text-ink">
      {adminSettings.maintenanceBanner}
    </div>
  )
}

function ScrollToTop() {
  const { path } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [path])
  return null
}

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <StoreProvider>
        <div className="relative isolate min-h-screen overflow-x-clip bg-white font-sans text-ink dark:bg-[#0b0b0b] dark:text-white">
          <Suspense fallback={null}>
            <ScrollToTop />
            <AmbientBackdrop />
            <AnnouncementBar />
            <Header />
          </Suspense>
          <main>
            <Suspense fallback={<div className="wrap py-28 text-center text-neutral-500">Loading…</div>}>
              {children}
            </Suspense>
          </main>
          <Footer />
          <HelpWidget />
          <Toasts />
        </div>
      </StoreProvider>
    </AuthProvider>
  )
}
