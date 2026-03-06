// lib/rankings.ts
// All ranking queries — pages import from here, never query DB directly

import { prisma } from './prisma'
import type { RankingSlug } from './metrics'
import { RANKING_SLUGS } from './metrics'

export interface RankingRow {
  rank: number
  city: {
    id: number
    name: string
    country: string
    countryCode: string
    slug: string
    population: number
    latitude: number
    longitude: number
  }
  value: number
  unit: string
}

/**
 * Get top N cities for a given ranking slug.
 * Reads from the pre-computed ranking_cache table — very fast.
 */
export async function getRanking(
  slug: RankingSlug,
  limit: 10 | 50 | 100 = 100
): Promise<RankingRow[]> {
  const config = RANKING_SLUGS[slug]

  // Find the metric in DB
  const metric = await prisma.metric.findUnique({
    where: { name: config.metric },
  })
  if (!metric) return []

  // Get today's ranking (or most recent)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const rows = await prisma.rankingCache.findMany({
    where: {
      metricId: metric.id,
      rankingDate: { lte: today },
    },
    orderBy: [{ rankingDate: 'desc' }, { rank: 'asc' }],
    take: limit,
    include: { city: true },
  })

  return rows.map((r) => ({
    rank: r.rank,
    value: r.value,
    unit: metric.unit,
    city: {
      id: r.city.id,
      name: r.city.name,
      country: r.city.country,
      countryCode: r.city.countryCode,
      slug: r.city.slug,
      population: r.city.population,
      latitude: r.city.latitude,
      longitude: r.city.longitude,
    },
  }))
}

/**
 * Get all metrics for a single city (for city detail pages)
 */
export async function getCityMetrics(citySlug: string) {
  const city = await prisma.city.findUnique({
    where: { slug: citySlug },
    include: {
      snapshots: {
        orderBy: { recordedAt: 'desc' },
        distinct: ['metricId'],
        include: { metric: true },
      },
      rankings: {
        orderBy: { rankingDate: 'desc' },
        distinct: ['metricId'],
        include: { metric: true },
      },
    },
  })
  return city
}

/**
 * Get all cities for sitemap generation
 */
export async function getAllCitySlugs(): Promise<string[]> {
  const cities = await prisma.city.findMany({ select: { slug: true } })
  return cities.map((c) => c.slug)
}
