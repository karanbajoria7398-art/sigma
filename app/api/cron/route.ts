// app/api/cron/route.ts
// Called daily by Vercel Cron Jobs to refresh all live data.
// Protected by CRON_SECRET environment variable.
//
// Set up in vercel.json:
// {
//   "crons": [{ "path": "/api/cron", "schedule": "0 6 * * *" }]
// }

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const maxDuration = 300 // 5 minutes max

export async function GET(req: NextRequest) {
  // Verify the request is from our cron (or us)
  const secret = req.headers.get('x-cron-secret') || req.nextUrl.searchParams.get('secret')
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const startTime = Date.now()
  const results: Record<string, any> = {}

  try {
    const cities = await prisma.city.findMany({
      select: { id: true, latitude: true, longitude: true, name: true, population: true },
    })

    if (cities.length === 0) {
      return NextResponse.json({ error: 'No cities in database. Run db:seed first.' }, { status: 500 })
    }

    // ── WEATHER ───────────────────────────────────────────────────────────────
    const weatherMetric   = await prisma.metric.findUnique({ where: { name: 'temperature' } })
    const rainfallMetric  = await prisma.metric.findUnique({ where: { name: 'rainfall' } })

    if (weatherMetric && rainfallMetric) {
      const batchSize = 100
      let tempCount = 0, rainCount = 0

      for (let i = 0; i < cities.length; i += batchSize) {
        const batch = cities.slice(i, i + batchSize)
        const lats = batch.map(c => c.latitude).join(',')
        const lons = batch.map(c => c.longitude).join(',')

        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m&hourly=precipitation&past_hours=24&forecast_hours=0&timezone=UTC`

        const res = await fetch(url, { next: { revalidate: 0 } })
        if (!res.ok) continue

        const data = await res.json()
        const arr: any[] = Array.isArray(data) ? data : [data]

        const tempSnapshots: any[] = []
        const rainSnapshots: any[] = []

        arr.forEach((d, idx) => {
          const city = batch[idx]
          const temp = d?.current?.temperature_2m
          const hourly: number[] = d?.hourly?.precipitation ?? []
          const rain = hourly.reduce((s: number, v: number) => s + (v || 0), 0)

          if (typeof temp === 'number') {
            tempSnapshots.push({ cityId: city.id, metricId: weatherMetric.id, value: temp })
            tempCount++
          }
          rainSnapshots.push({ cityId: city.id, metricId: rainfallMetric.id, value: rain })
          rainCount++
        })

        await prisma.cityMetricSnapshot.createMany({ data: tempSnapshots })
        await prisma.cityMetricSnapshot.createMany({ data: rainSnapshots })
      }

      results.weather = { temperature: tempCount, rainfall: rainCount }
    }

    // ── AQI ───────────────────────────────────────────────────────────────────
    const aqiMetric = await prisma.metric.findUnique({ where: { name: 'aqi' } })
    const token = process.env.WAQI_API_KEY || 'demo'

    if (aqiMetric) {
      let aqiCount = 0
      const aqiSnapshots: any[] = []

      // Process in small concurrent batches
      const concurrency = 5
      for (let i = 0; i < cities.length; i += concurrency) {
        const batch = cities.slice(i, i + concurrency)
        const promises = batch.map(city =>
          fetch(`https://api.waqi.info/feed/geo:${city.latitude};${city.longitude}/?token=${token}`)
            .then(r => r.json())
            .then(data => {
              const aqi = data?.status === 'ok' && typeof data?.data?.aqi === 'number'
                ? data.data.aqi : null
              if (aqi !== null) {
                aqiSnapshots.push({ cityId: city.id, metricId: aqiMetric.id, value: aqi })
                aqiCount++
              }
            })
            .catch(() => null)
        )
        await Promise.all(promises)
      }

      if (aqiSnapshots.length > 0) {
        await prisma.cityMetricSnapshot.createMany({ data: aqiSnapshots })
      }
      results.aqi = { count: aqiCount }
    }

    // ── POPULATION (snapshot from static data) ────────────────────────────────
    const popMetric = await prisma.metric.findUnique({ where: { name: 'population' } })
    if (popMetric) {
      await prisma.cityMetricSnapshot.createMany({
        data: cities.map(c => ({ cityId: c.id, metricId: popMetric.id, value: c.population })),
      })
      results.population = { count: cities.length }
    }

    // ── COMPUTE RANKINGS ──────────────────────────────────────────────────────
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const metrics = await prisma.metric.findMany()
    for (const metric of metrics) {
      const snapshots = await prisma.$queryRaw<Array<{ city_id: number; value: number }>>`
        SELECT DISTINCT ON (city_id) city_id, value
        FROM city_metric_snapshots
        WHERE metric_id = ${metric.id}
        ORDER BY city_id, recorded_at DESC
      `

      if (snapshots.length === 0) continue

      const sorted = [...snapshots].sort((a, b) => b.value - a.value)

      await prisma.rankingCache.deleteMany({
        where: { metricId: metric.id, rankingDate: today },
      })

      await prisma.rankingCache.createMany({
        data: sorted.map((s, idx) => ({
          metricId: metric.id,
          cityId: s.city_id,
          rank: idx + 1,
          value: s.value,
          rankingDate: today,
        })),
      })
    }

    results.rankings = 'updated'
    results.duration = `${((Date.now() - startTime) / 1000).toFixed(1)}s`

    return NextResponse.json({ success: true, ...results })

  } catch (error) {
    console.error('Cron error:', error)
    return NextResponse.json(
      { error: String(error), duration: `${((Date.now() - startTime) / 1000).toFixed(1)}s` },
      { status: 500 }
    )
  }
}
