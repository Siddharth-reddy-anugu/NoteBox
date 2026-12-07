import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="wrap py-32 text-center">
      <p className="text-[64px] font-bold">404</p>
      <p className="mt-2 text-neutral-500">We could not find that page.</p>
      <Link href="/" className="btn btn-primary mt-8">
        Back home
      </Link>
    </div>
  )
}
