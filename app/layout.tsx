// app/layout.tsx
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' })

export const metadata: Metadata = {
  title: {
    default: 'TERRA — World City Rankings | Live Global Data',
    template: '%s | TERRA Rankings',
  },
  description:
    'Live global city rankings: hottest cities, most polluted, fastest internet, highest GDP. Real-time data for 800+ cities worldwide.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://terra-rankings.com'),
  openGraph: {
    type: 'website',
    siteName: 'TERRA World City Rankings',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1 },
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-gray-50 text-gray-900 antialiased">
        {children}
      </body>
    </html>
  )
}
