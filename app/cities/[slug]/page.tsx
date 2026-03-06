// app/cities/[slug]/page.tsx
// Individual city pages: /cities/dubai, /cities/london, etc.
// Server-rendered with ISR

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/ui/Navbar'
import { getCityMetrics, getAllCitySlugs } from '@/lib/rankings'

export const revalidate = 3600

// Pre-generate the most important city pages at build time
export async function generateStaticParams() {
  const slugs = await getAllCitySlugs()
  return slugs.map(slug => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string }
}): Promise<Metadata> {
  const city = await getCityMetrics(params.slug)
  if (!city) return {}

  return {
    title: `${city.name}, ${city.country} — City Rankings & Live Data`,
    description: `Live data for ${city.name}, ${city.country}: temperature, air quality, internet speed, population and economic data. See where ${city.name} ranks globally.`,
    openGraph: {
      title: `${city.name} City Rankings`,
      description: `Temperature, AQI, internet speed, population and GDP data for ${city.name}, ${city.country}.`,
    },
    alternates: { canonical: `/cities/${params.slug}` },
  }
}

function MetricCard({
  label,
  value,
  unit,
  emoji,
  rank,
  colorClass = 'text-gray-900',
}: {
  label: string
  value: number | null
  unit: string
  emoji: string
  rank?: number
  colorClass?: string
}) {
  function fmt(v: number): string {
    if (unit === '°C') return `${v.toFixed(1)}°C`
    if (unit === 'mm') return `${v.toFixed(1)} mm`
    if (unit === 'AQI') return v.toFixed(0)
    if (unit === 'Mbps') return `${v.toFixed(0)} Mbps`
    if (unit === 'B USD') return `$${v.toFixed(0)}B`
    if (unit === 'ppl') {
      if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`
      return `${(v / 1_000).toFixed(0)}K`
    }
    return String(v)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-2xl mb-1">{emoji}</div>
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            {label}
          </div>
          <div className={`text-2xl font-bold ${colorClass}`}>
            {value !== null ? fmt(value) : '—'}
          </div>
        </div>
        {rank !== undefined && (
          <div className="text-right">
            <div className="text-xs text-gray-400">Global rank</div>
            <div className="text-lg font-bold text-gray-700">#{rank}</div>
          </div>
        )}
      </div>
    </div>
  )
}

export default async function CityPage({ params }: { params: { slug: string } }) {
  const city = await getCityMetrics(params.slug)
  if (!city) notFound()

  // Build a map of metric name → latest value and rank
  const metricValues: Record<string, number> = {}
  const metricRanks: Record<string, number> = {}

  city.snapshots.forEach(s => {
    metricValues[s.metric.name] = s.value
  })
  city.rankings.forEach(r => {
    metricRanks[r.metric.name] = r.rank
  })

  const schemaData = {
    '@context': 'https://schema.org',
    '@type': 'City',
    name: city.name,
    containedInPlace: { '@type': 'Country', name: city.country },
    population: city.population,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: city.latitude,
      longitude: city.longitude,
    },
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
          <Link href="/cities" className="hover:text-gray-700">Cities</Link>
          {' / '}
          <span className="text-gray-900">{city.name}</span>
        </nav>

        {/* City header */}
        <header className="mb-10">
          <h1 className="text-4xl font-bold text-gray-900">{city.name}</h1>
          <p className="mt-1 text-xl text-gray-500">{city.country}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm text-gray-500">
            <span>📍 {city.latitude.toFixed(2)}°, {city.longitude.toFixed(2)}°</span>
            <span>👥 Population: {(city.population / 1_000_000).toFixed(2)}M</span>
          </div>
        </header>

        {/* Metrics grid */}
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Live Data & Rankings</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Temperature"
              value={metricValues['temperature'] ?? null}
              unit="°C"
              emoji="🌡️"
              rank={metricRanks['temperature']}
              colorClass="text-red-600"
            />
            <MetricCard
              label="Air Quality"
              value={metricValues['aqi'] ?? null}
              unit="AQI"
              emoji="🌬️"
              rank={metricRanks['aqi']}
              colorClass="text-amber-600"
            />
            <MetricCard
              label="Rainfall 24h"
              value={metricValues['rainfall'] ?? null}
              unit="mm"
              emoji="🌧️"
              rank={metricRanks['rainfall']}
              colorClass="text-sky-600"
            />
            <MetricCard
              label="Population"
              value={metricValues['population'] ?? city.population}
              unit="ppl"
              emoji="👥"
              rank={metricRanks['population']}
              colorClass="text-purple-600"
            />
            <MetricCard
              label="Broadband"
              value={metricValues['broadband_speed'] ?? null}
              unit="Mbps"
              emoji="⚡"
              rank={metricRanks['broadband_speed']}
              colorClass="text-teal-600"
            />
            <MetricCard
              label="Mobile Speed"
              value={metricValues['mobile_speed'] ?? null}
              unit="Mbps"
              emoji="📱"
              rank={metricRanks['mobile_speed']}
              colorClass="text-teal-500"
            />
            <MetricCard
              label="Metro GDP"
              value={metricValues['gdp'] ?? null}
              unit="B USD"
              emoji="💰"
              rank={metricRanks['gdp']}
              colorClass="text-indigo-600"
            />
          </div>
        </section>

        {/* Related rankings */}
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Global Rankings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Hottest Cities',    href: '/rankings/hottest-cities',          emoji: '🔥' },
              { label: 'Most Polluted',     href: '/rankings/most-polluted-cities',    emoji: '🏭' },
              { label: 'Fastest Internet',  href: '/rankings/fastest-internet-cities', emoji: '⚡' },
              { label: 'Highest GDP',       href: '/rankings/city-gdp-rankings',       emoji: '💰' },
            ].map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-3 p-4 bg-white rounded-lg border border-gray-200 
                           hover:border-blue-300 hover:shadow-sm transition-all"
              >
                <span className="text-xl">{link.emoji}</span>
                <span className="text-sm font-medium text-gray-700">{link.label}</span>
                <span className="ml-auto text-gray-400">→</span>
              </Link>
            ))}
          </div>
        </section>

      </main>

      <footer className="border-t border-gray-200 mt-12 py-8 text-center text-sm text-gray-400">
        <p>Data sources: Open-Meteo · WAQI · GeoNames</p>
      </footer>
    </>
  )
}
