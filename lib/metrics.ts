// lib/metrics.ts
// Single source of truth for all metric definitions

export type MetricKey =
  | 'temperature'
  | 'aqi'
  | 'rainfall'
  | 'population'
  | 'broadband_speed'
  | 'mobile_speed'
  | 'gdp'

export interface MetricDef {
  key: MetricKey
  label: string
  unit: string
  category: string
  slug: string          // used in URLs: /rankings/[slug]
  higherIsBetter: boolean
  emoji: string
  description: string
  pageTitle: string
  metaDescription: string
}

export const METRICS: Record<MetricKey, MetricDef> = {
  temperature: {
    key: 'temperature',
    label: 'Temperature',
    unit: '°C',
    category: 'weather',
    slug: 'hottest-cities',
    higherIsBetter: false, // "best" depends on context — we show both hot & cold
    emoji: '🔥',
    description: 'Current ambient temperature',
    pageTitle: 'Top 100 Hottest Cities in the World — Live Rankings',
    metaDescription:
      'Live rankings of the hottest cities in the world right now. Real-time temperature data for 800+ global cities updated hourly.',
  },
  aqi: {
    key: 'aqi',
    label: 'Air Quality Index',
    unit: 'AQI',
    category: 'air',
    slug: 'most-polluted-cities',
    higherIsBetter: false,
    emoji: '🏭',
    description: 'Air Quality Index (higher = more polluted)',
    pageTitle: 'Top 100 Most Polluted Cities in the World 2025',
    metaDescription:
      'Rankings of the most polluted cities in the world by AQI and PM2.5. Live air quality data for 800+ cities worldwide.',
  },
  rainfall: {
    key: 'rainfall',
    label: 'Rainfall (24h)',
    unit: 'mm',
    category: 'weather',
    slug: 'most-rainfall',
    higherIsBetter: false,
    emoji: '🌧️',
    description: 'Total precipitation in last 24 hours',
    pageTitle: 'Cities with Most Rainfall in the World — 24h Rankings',
    metaDescription:
      'Which cities are getting the most rain right now? Live 24-hour precipitation rankings for 800+ cities worldwide.',
  },
  population: {
    key: 'population',
    label: 'Population',
    unit: 'people',
    category: 'demographic',
    slug: 'most-populated-cities',
    higherIsBetter: true,
    emoji: '👥',
    description: 'City-proper population',
    pageTitle: 'Most Populated Cities in the World 2025 — Top 100',
    metaDescription:
      'The most populated cities in the world ranked by city-proper population. Top 100 cities by population in 2025.',
  },
  broadband_speed: {
    key: 'broadband_speed',
    label: 'Broadband Speed',
    unit: 'Mbps',
    category: 'internet',
    slug: 'fastest-internet-cities',
    higherIsBetter: true,
    emoji: '⚡',
    description: 'Median fixed broadband download speed',
    pageTitle: 'Fastest Internet Cities in the World 2025 — Broadband Rankings',
    metaDescription:
      'Which cities have the fastest internet? Rankings of cities by median broadband and mobile download speed in 2025.',
  },
  mobile_speed: {
    key: 'mobile_speed',
    label: 'Mobile Speed',
    unit: 'Mbps',
    category: 'internet',
    slug: 'fastest-mobile-internet',
    higherIsBetter: true,
    emoji: '📱',
    description: 'Median mobile download speed',
    pageTitle: 'Cities with Fastest Mobile Internet 2025',
    metaDescription:
      'Rankings of cities by fastest mobile internet speed. Median 4G/5G download speeds for major cities worldwide.',
  },
  gdp: {
    key: 'gdp',
    label: 'Metro GDP',
    unit: 'B USD',
    category: 'economy',
    slug: 'city-gdp-rankings',
    higherIsBetter: true,
    emoji: '💰',
    description: 'Metropolitan area GDP in billions USD',
    pageTitle: 'City GDP Rankings 2025 — Richest Cities by Metro GDP',
    metaDescription:
      'Rankings of the richest cities in the world by metropolitan GDP. Top 100 cities by economic output in 2025.',
  },
}

export const RANKING_SLUGS = {
  'hottest-cities':        { metric: 'temperature', order: 'desc', title: 'Hottest Cities' },
  'coldest-cities':        { metric: 'temperature', order: 'asc',  title: 'Coldest Cities' },
  'most-polluted-cities':  { metric: 'aqi',         order: 'desc', title: 'Most Polluted Cities' },
  'cleanest-air-cities':   { metric: 'aqi',         order: 'asc',  title: 'Cleanest Air Cities' },
  'most-rainfall':         { metric: 'rainfall',    order: 'desc', title: 'Most Rainfall' },
  'most-populated-cities': { metric: 'population',  order: 'desc', title: 'Most Populated Cities' },
  'fastest-internet-cities': { metric: 'broadband_speed', order: 'desc', title: 'Fastest Internet Cities' },
  'fastest-mobile-internet': { metric: 'mobile_speed',    order: 'desc', title: 'Fastest Mobile Internet' },
  'city-gdp-rankings':     { metric: 'gdp',         order: 'desc', title: 'City GDP Rankings' },
} as const

export type RankingSlug = keyof typeof RANKING_SLUGS
