# NoteBox: online stationery store

React 19 + TypeScript + Vite + Tailwind v4. The look follows the DecoNest reference design: black and white, olive accent,
pill buttons, rounded cards and a left category sidebar.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

No environment variables are needed. Copy `.env.example` to `.env` only if you want Supabase login.

## What is included

| Area | Where |
| --- | --- |
| Landing page | `src/pages/Home.tsx` |
| Catalogue, search, filters, sorting | `src/pages/Shop.tsx` (filters live in the URL, so results can be shared) |
| Product detail, reviews, related items | `src/pages/ProductDetail.tsx` |
| Authentication | `src/context/AuthContext.tsx`, `src/pages/Auth.tsx` |
| Cart and coupons | `src/pages/Cart.tsx` |
| Checkout and order confirmation | `src/pages/Checkout.tsx`, `src/pages/OrderSuccess.tsx` |
| Custom Kit Builder | `src/pages/KitBuilder.tsx` |
| Smart Study Kit Generator | `src/pages/StudyKit.tsx`, `src/lib/studyKit.ts` |
| Mystery Stationery Box | `src/pages/MysteryBox.tsx`, `src/lib/mystery.ts` |
| Subscriptions | `src/pages/Subscriptions.tsx` |
| Wishlist and collections | `src/pages/Wishlist.tsx` |
| User dashboard | `src/pages/Dashboard.tsx` |
| Admin dashboard | `src/pages/Admin.tsx` |

Routing uses the URL hash (`/#/shop`), so it works on any static host without server rewrites.

## Landing page motion

| What | Where |
| --- | --- |
| 3D stationery models | `src/components/universe/models.tsx` |
| Object positions, pointer and scroll behaviour | `src/components/universe/StationeryScene.tsx` (edit `WIDE` and `NARROW`) |
| Lazy loading, WebGL fallback, off-screen pause | `src/components/universe/HeroUniverse.tsx` |
| Scroll reveals and card tilt (Framer Motion) | `src/components/universe/motion.tsx` |
| Intro and parallax (GSAP) | `src/lib/useHomeMotion.ts` |
| Illustrated SVG accents | `src/components/universe/Doodles.tsx` |

The system "reduce motion" setting turns off the animation.

## Accounts

- **Local mode (default):** accounts are stored in this browser. A demo admin exists:
  `admin@notebox.test` / `admin123`. Passwords are hashed with SHA-256, which is fine for a demo but not for production.
- **Supabase mode:** set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Sign up, log in and log out then use Supabase Auth.
  Add emails to `VITE_ADMIN_EMAILS` (comma separated), or set `app_metadata.role = "admin"` on the user in Supabase, to grant admin access.
  Turn off "Confirm email" in Supabase if you want instant sign-in during testing.

## Important: where data lives

Products, carts, orders, subscriptions, wishlists, collections and reviews are saved in the browser's `localStorage`.
Only authentication can use Supabase. That means:

- the admin dashboard shows orders placed **in the same browser**, not from other customers' devices;
- clearing site data resets the store (the admin "Reset catalogue" button restores the original products);
- payments are simulated. No card details are processed or stored.

To go live you would move the data in `src/context/StoreContext.tsx` to Supabase tables (with row-level security so users
only read their own orders) and add a real payment provider such as Stripe.

## Coupons

`NOTE10` (10%), `WELCOME15` (15%), `STUDY20` (20%). Free shipping over $50, otherwise $5.

## Product images

Photos load from Unsplash. If one fails to load, the card shows a tinted tile with a category icon instead. Replace the URLs in
`src/data/products.ts`, or edit images in the admin Products tab.
