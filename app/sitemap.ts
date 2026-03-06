// app/sitemap.ts
// Auto-generates /sitemap.xml — critical for Google indexing

import { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { RANKING_SLUGS } from '@/lib/metrics'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://terra-rankings.com'
  const now = new Date()

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
  ]

  // Ranking pages
  const rankingPages: MetadataRoute.Sitemap = Object.keys(RANKING_SLUGS).map(slug => ({
    url: `${baseUrl}/rankings/${slug}`,
    lastModified: now,
    changeFrequency: 'daily' as const,
    priority: 0.9,
  }))

  // City pages
  let cityPages: MetadataRoute.Sitemap = []
  try {
    const cities = await prisma.city.findMany({ select: { slug: true, name: true } })
    cityPages = cities.map(city => ({
      url: `${baseUrl}/cities/${city.slug}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    }))
  } catch {
    // DB might not be available at build time — that's OK
  }

  return [...staticPages, ...rankingPages, ...cityPages]
}
