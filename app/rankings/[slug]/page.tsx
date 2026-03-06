// app/rankings/[slug]/page.tsx
// Handles all ranking pages: /rankings/hottest-cities, /rankings/coldest-cities, etc.
// Server-side rendered with ISR (revalidates every hour)

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/ui/Navbar'
import RankingTable from '@/components/ui/RankingTable'
import { getRanking } from '@/lib/rankings'
import { RANKING_SLUGS, type RankingSlug } from '@/lib/metrics'

export const revalidate = 3600 // Revalidate every hour

// Tell Next.js which slugs exist (for static generation)
export function generateStaticParams() {
  return Object.keys(RANKING_SLUGS).map(slug => ({ slug }))
}

// Dynamic SEO metadata per ranking page
export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const config = RANKING_SLUGS[params.slug as RankingSlug]
  if (!config) return {}

  const title = `${config.title} — Top 100 World Cities 2025`
  const description = `Live rankings of the world's ${config.title.toLowerCase()}. Top 10, 50 and 100 cities ranked by real-time data. Updated daily.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
    alternates: {
      canonical: `/rankings/${params.slug}`,
    },
  }
}

const LIMIT_OPTIONS = [10, 50, 100] as const

// Label and color for each slug
const SLUG_UI: Record<string, { emoji: string; colorClass: string; unit: string }> = {
  'hottest-cities':          { emoji: '🔥', colorClass: 'text-red-600',    unit: '°C'   },
  'coldest-cities':          { emoji: '🧊', colorClass: 'text-blue-600',   unit: '°C'   },
  'most-polluted-cities':    { emoji: '🏭', colorClass: 'text-amber-600',  unit: 'AQI'  },
  'cleanest-air-cities':     { emoji: '🌿', colorClass: 'text-green-600',  unit: 'AQI'  },
  'most-rainfall':           { emoji: '🌧️', colorClass: 'text-sky-600',    unit: 'mm'   },
  'most-populated-cities':   { emoji: '👥', colorClass: 'text-purple-600', unit: 'ppl'  },
  'fastest-internet-cities': { emoji: '⚡', colorClass: 'text-teal-600',   unit: 'Mbps' },
  'fastest-mobile-internet': { emoji: '📱', colorClass: 'text-teal-500',   unit: 'Mbps' },
  'city-gdp-rankings':       { emoji: '💰', colorClass: 'text-indigo-600', unit: 'B USD'},
}

export default async function RankingPage({
  params,
  searchParams,
}: {
  params: { slug: string }
  searchParams: { limit?: string }
}) {
  const slug = params.slug as RankingSlug
  const config = RANKING_SLUGS[slug]
  if (!config) notFound()

  const limitParam = parseInt(searchParams.limit || '100')
  const limit = LIMIT_OPTIONS.includes(limitParam as any)
    ? (limitParam as 10 | 50 | 100)
    : 100

  const rows = await getRanking(slug, limit)
  const ui = SLUG_UI[slug] || { emoji: '📊', colorClass: 'text-gray-700', unit: '' }

  const schemaData = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Top ${limit} ${config.title}`,
    description: `Live rankings of the world's ${config.title.toLowerCase()}`,
    numberOfItems: rows.length,
    itemListElement: rows.slice(0, 10).map((row, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `${row.city.name}, ${row.city.country}`,
      url: `${process.env.NEXT_PUBLIC_SITE_URL}/cities/${row.city.slug}`,
    })),
  }

  return (
    <>
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
      />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Breadcrumb */}
        <nav className="text-sm text-gray-500 mb-6">
          <Link href="/" className="hover:text-gray-700">Home</Link>
          {' / '}
          <Link href="/rankings" className="hover:text-gray-700">Rankings</Link>
          {' / '}
          <span className="text-gray-900">{config.title}</span>
        </nav>

        {/* Page header */}
        <header className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">
            {ui.emoji} Top {limit} {config.title}
          </h1>
          <p className="mt-3 text-gray-500 text-lg">
            Live world city rankings updated daily. Click any city for full details.
          </p>
        </header>

        {/* Limit selector */}
        <div className="flex items-center gap-2 mb-6">
          <span className="text-sm text-gray-500">Show:</span>
          {LIMIT_OPTIONS.map(n => (
            <Link
              key={n}
              href={`/rankings/${slug}?limit=${n}`}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                limit === n
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Top {n}
            </Link>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <RankingTable
            rows={rows}
            title={config.title}
            unit={ui.unit}
            emoji={ui.emoji}
            colorClass={ui.colorClass}
          />
        </div>

        {/* SEO footer text */}
        <section className="mt-12 text-sm text-gray-500 leading-relaxed">
          <h2 className="text-lg font-semibold text-gray-700 mb-2">
            About This Ranking
          </h2>
          <p>
            This ranking shows the {config.title.toLowerCase()} among the 800+ major cities
            tracked by TERRA. Data is sourced from open APIs and updated daily.
            Rankings are pre-computed and cached for fast page loads.
          </p>
        </section>

      </main>

      <footer className="border-t border-gray-200 mt-12 py-8 text-center text-sm text-gray-400">
        <p>Data sources: Open-Meteo · WAQI · GeoNames · Brookings</p>
      </footer>
    </>
  )
}
