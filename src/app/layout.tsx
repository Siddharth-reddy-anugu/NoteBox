import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import AppShell from '../components/AppShell'
import './globals.css'

export const metadata: Metadata = {
  title: 'NoteBox — Modern Stationery & Custom Kit Studio',
  description: 'Modern stationery and custom kits for students, makers and planners.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-white text-[#111111] antialiased selection:bg-[#111111] selection:text-white">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
