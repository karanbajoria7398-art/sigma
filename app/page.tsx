// app/page.tsx
// Homepage — server-side rendered, reads from ranking_cache
import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/ui/Navbar'
import RankingTable from '@/components/ui/RankingTable'
import { getRanking } from '@/lib/rankings'
import type { RankingSlug } from '@/lib/metrics'

export const metadata: Metadata = {
  title: 'TERRA — Live World City Rankings 2025',
  description:
    'Real-time global city rankings: hottest, coldest, most polluted, fastest internet, highest GDP. Live data for 800+ cities worldwide updated daily.',
}

// Revalidate every hour
export const revalidate = 3600

interface LeaderboardProps {
  slug: RankingSlug
  title: string
  emoji: string
  unit: string
  colorClass: string
  href: string
}

const LEADERBOARDS: LeaderboardProps[] = [
  { slug: 'hottest-cities',          title: 'Hottest Cities',           emoji: '🔥', unit: '°C',   colorClass: 'text-red-600',    href: '/rankings/hottest-cities' },
  { slug: 'coldest-cities',          title: 'Coldest Cities',           emoji: '🧊', unit: '°C',   colorClass: 'text-blue-600',   href: '/rankings/coldest-cities' },
  { slug: 'most-polluted-cities',    title: 'Most Polluted',            emoji: '🏭', unit: 'AQI',  colorClass: 'text-amber-600',  href: '/rankings/most-polluted-cities' },
  { slug: 'cleanest-air-cities',     title: 'Cleanest Air',             emoji: '🌿', unit: 'AQI',  colorClass: 'text-green-600',  href: '/rankings/cleanest-air-cities' },
  { slug: 'fastest-internet-cities', title: 'Fastest Internet',         emoji: '⚡', unit: 'Mbps', colorClass: 'text-teal-600',   href: '/rankings/fastest-internet-cities' },
  { slug: 'most-populated-cities',   title: 'Most Populated',           emoji: '👥', unit: 'ppl',  colorClass: 'text-purple-600', href: '/rankings/most-populated-cities' },
  { slug: 'city-gdp-rankings',       title: 'Highest GDP',              emoji: '💰', unit: 'B USD',colorClass: 'text-indigo-600', href: '/rankings/city-gdp-rankings' },
  { slug: 'most-rainfall',           title: 'Most Rainfall (24h)',      emoji: '🌧️', unit: 'mm',   colorClass: 'text-sky-600',    href: '/rankings/most-rainfall' },
]

export default async function HomePage() {
  // Fetch all leaderboards in parallel
  const allData = await Promise.all(
    LEADERBOARDS.map(lb => getRanking(lb.slug, 10))
  )

  return (
    <>
      <Navbar />

      {/* Hero */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 tracking-tight">
            World City Rankings
          </h1>
          <p className="mt-4 text-lg text-gray-500 max-w-2xl mx-auto">
            Live rankings for 800+ cities worldwide — temperature, air quality,
            internet speed, population, GDP and more. Updated daily.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm text-gray-500">
            <span className="bg-gray-100 px-3 py-1 rounded-full">🌍 800+ Cities</span>
            <span className="bg-gray-100 px-3 py-1 rounded-full">📊 8 Metrics</span>
            <span className="bg-gray-100 px-3 py-1 rounded-full">🔄 Daily Updates</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

        {/* Structured data for SEO */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'TERRA World City Rankings',
              url: process.env.NEXT_PUBLIC_SITE_URL,
              description: 'Live global city rankings across temperature, air quality, internet speed, population and GDP',
            }),
          }}
        />

        {/* Leaderboard grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {LEADERBOARDS.map((lb, i) => {
            const rows = allData[i]
            return (
              <section key={lb.slug} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                  <h2 className="text-base font-semibold text-gray-900">
                    {lb.emoji} Top 10 {lb.title}
                  </h2>
                  <Link
                    href={lb.href}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    See Top 100 →
                  </Link>
                </div>
                <RankingTable
                  rows={rows}
                  title={lb.title}
                  unit={lb.unit}
                  emoji={lb.emoji}
                  colorClass={lb.colorClass}
                />
              </section>
            )
          })}
        </div>

        {/* SEO text section */}
        <section className="mt-16 prose prose-gray max-w-none">
          <h2 className="text-2xl font-bold text-gray-900">About TERRA City Rankings</h2>
          <p className="text-gray-600 mt-3 leading-relaxed">
            TERRA tracks over 800 major cities worldwide, ranking them across key environmental,
            demographic and economic metrics. Whether you want to find the{' '}
            <Link href="/rankings/hottest-cities" className="text-blue-600 hover:underline">
              top 10 hottest cities in the world today
            </Link>
            , discover{' '}
            <Link href="/rankings/most-polluted-cities" className="text-blue-600 hover:underline">
              which cities have the worst air quality
            </Link>
            , or see{' '}
            <Link href="/rankings/city-gdp-rankings" className="text-blue-600 hover:underline">
              the richest cities by metropolitan GDP
            </Link>
            , our rankings are updated daily using real data from open APIs.
          </p>
        </section>
      </main>

      <footer className="border-t border-gray-200 mt-12 py-8 text-center text-sm text-gray-400">
        <p>
          Data sources: Open-Meteo · WAQI · GeoNames · Brookings Global Metro Monitor
        </p>
        <p className="mt-1">© 2025 TERRA Rankings</p>
      </footer>
    </>
  )
}
