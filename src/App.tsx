import { useEffect } from 'react'
import Footer from './components/Footer'
import Header from './components/Header'
import HelpWidget from './components/HelpWidget'
import Toasts from './components/Toasts'
import { AuthProvider } from './context/AuthContext'
import { StoreProvider, useStore } from './context/StoreContext'
import { matchRoute, useLocation, Link } from './lib/router'
import About from './views/About'
import Admin from './views/Admin'
import Auth from './views/Auth'
import Cart from './views/Cart'
import Checkout from './views/Checkout'
import Dashboard from './views/Dashboard'
import DeliveryDashboard from './views/DeliveryDashboard'
import Features from './views/Features'
import Home from './views/Home'
import KitBuilder from './views/KitBuilder'
import MysteryBox from './views/MysteryBox'
import OrderSuccess from './views/OrderSuccess'
import ProductDetail from './views/ProductDetail'
import Shop from './views/Shop'
import StudyKit from './views/StudyKit'
import Subscriptions from './views/Subscriptions'
import Support from './views/Support'
import Wishlist from './views/Wishlist'

function Routes() {
  const { path } = useLocation()

  // Scroll to top when moving between pages (not when only filters change).
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [path])

  const product = matchRoute('/product/:id', path)
  const order = matchRoute('/order/:id', path)

  if (path === '/') return <Home />
  if (path === '/about') return <About />
  if (path === '/features') return <Features />
  if (path === '/support') return <Support />
  if (path === '/shop') return <Shop />
  if (product) return <ProductDetail key={product.id} id={product.id} />
  if (path === '/cart') return <Cart />
  if (path === '/checkout') return <Checkout />
  if (order) return <OrderSuccess id={order.id} />
  if (path === '/login') return <Auth mode="login" />
  if (path === '/signup') return <Auth mode="signup" />
  if (path === '/kit-builder') return <KitBuilder />
  if (path === '/study-kit') return <StudyKit />
  if (path === '/mystery-box') return <MysteryBox />
  if (path === '/subscriptions') return <Subscriptions />
  if (path === '/wishlist') return <Wishlist />
  if (path === '/dashboard') return <Dashboard />
  if (path === '/delivery') return <DeliveryDashboard />
  if (path === '/admin') return <Admin />

  return (
    <div className="wrap py-32 text-center">
      <p className="text-[64px] font-bold">404</p>
      <p className="mt-2 text-neutral-500">We could not find that page.</p>
      <Link to="/" className="btn btn-primary mt-8">
        Back home
      </Link>
    </div>
  )
}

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

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <div className="relative isolate min-h-screen overflow-x-clip bg-white font-sans text-ink dark:bg-[#0b0b0b] dark:text-white">
          <AmbientBackdrop />
          <AnnouncementBar />
          <Header />
          <main>
            <Routes />
          </main>
          <Footer />
          <HelpWidget />
          <Toasts />
        </div>
      </StoreProvider>
    </AuthProvider>
  )
}
