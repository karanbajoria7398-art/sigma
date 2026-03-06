// scripts/fetch-all.ts
// Fetches all live data and stores in DB + updates ranking_cache
// Run with: npm run fetch:all
// Or triggered automatically via /api/cron endpoint (called by Vercel Cron)

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

async function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}

// ─── OPEN-METEO WEATHER (Temperature + Rainfall) ─────────────────────────────

async function fetchWeather(cities: Array<{ id: number; lat: number; lon: number }>) {
  console.log(`\n🌡️  Fetching weather for ${cities.length} cities...`)
  const batches = chunk(cities, 100) // Open-Meteo supports up to 300 locations

  const results: Array<{ cityId: number; temp: number | null; rain: number }> = []

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i]
    const lats = batch.map(c => c.lat).join(',')
    const lons = batch.map(c => c.lon).join(',')

    const url = `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lats}&longitude=${lons}` +
      `&current=temperature_2m` +
      `&hourly=precipitation` +
      `&past_hours=24&forecast_hours=0` +
      `&timezone=UTC`

    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()

      // API returns array for multiple locations, object for single
      const arr: any[] = Array.isArray(data) ? data : [data]

      arr.forEach((d, idx) => {
        const city = batch[idx]
        const temp = d?.current?.temperature_2m ?? null
        const hourly: number[] = d?.hourly?.precipitation ?? []
        const rain = hourly.reduce((s: number, v: number) => s + (v || 0), 0)
        results.push({ cityId: city.id, temp, rain })
      })

      process.stdout.write(`  Weather batch ${i + 1}/${batches.length} ✓\r`)
      if (i < batches.length - 1) await sleep(200) // rate limit buffer
    } catch (e) {
      console.error(`  Weather batch ${i + 1} failed:`, e)
      batch.forEach(c => results.push({ cityId: c.id, temp: null, rain: 0 }))
    }
  }

  console.log(`\n  ✓ ${results.length} weather records fetched`)
  return results
}

// ─── WAQI AIR QUALITY ─────────────────────────────────────────────────────────

async function fetchAQI(cities: Array<{ id: number; lat: number; lon: number; name: string }>) {
  console.log(`\n🏭 Fetching air quality for ${cities.length} cities...`)
  const token = process.env.WAQI_API_KEY || 'demo'
  const results: Array<{ cityId: number; aqi: number | null }> = []

  // WAQI doesn't support batch — fetch in parallel with a concurrency limit
  const concurrency = 10
  const batches = chunk(cities, concurrency)

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i]
    const promises = batch.map(async (city) => {
      const url = `https://api.waqi.info/feed/geo:${city.lat};${city.lon}/?token=${token}`
      try {
        const res = await fetch(url)
        const data = await res.json()
        const aqi = data?.status === 'ok' ? (data?.data?.aqi ?? null) : null
        return { cityId: city.id, aqi: typeof aqi === 'number' ? aqi : null }
      } catch {
        return { cityId: city.id, aqi: null }
      }
    })

    const batchResults = await Promise.all(promises)
    results.push(...batchResults)
    process.stdout.write(`  AQI batch ${i + 1}/${batches.length} ✓\r`)
    await sleep(100)
  }

  console.log(`\n  ✓ ${results.filter(r => r.aqi !== null).length}/${results.length} AQI readings`)
  return results
}

// ─── STORE SNAPSHOTS ──────────────────────────────────────────────────────────

async function storeSnapshots(
  metricName: string,
  data: Array<{ cityId: number; value: number | null }>
) {
  const metric = await prisma.metric.findUnique({ where: { name: metricName } })
  if (!metric) { console.error(`Metric not found: ${metricName}`); return }

  const validData = data.filter(d => d.value !== null && !isNaN(d.value as number))

  await prisma.cityMetricSnapshot.createMany({
    data: validData.map(d => ({
      cityId: d.cityId,
      metricId: metric.id,
      value: d.value as number,
    })),
    skipDuplicates: false,
  })

  console.log(`  ✓ ${validData.length} ${metricName} snapshots stored`)
  return metric
}

// ─── COMPUTE RANKINGS ─────────────────────────────────────────────────────────

async function computeRankings() {
  console.log('\n📊 Computing rankings...')
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const metrics = await prisma.metric.findMany()

  for (const metric of metrics) {
    // Get latest snapshot per city for this metric
    const snapshots = await prisma.$queryRaw<
      Array<{ city_id: number; value: number }>
    >`
      SELECT DISTINCT ON (city_id) city_id, value
      FROM city_metric_snapshots
      WHERE metric_id = ${metric.id}
      ORDER BY city_id, recorded_at DESC
    `

    if (snapshots.length === 0) continue

    // Sort to determine rank
    // For AQI: higher = more polluted (rank 1 = worst)
    // For temperature: we'll store raw and let the query decide hot vs cold
    // For population/speed/gdp: higher = better ranked
    const sorted = [...snapshots].sort((a, b) => b.value - a.value)

    // Delete today's existing rankings for this metric
    await prisma.rankingCache.deleteMany({
      where: { metricId: metric.id, rankingDate: today },
    })

    // Insert new rankings
    await prisma.rankingCache.createMany({
      data: sorted.map((s, idx) => ({
        metricId: metric.id,
        cityId: s.city_id,
        rank: idx + 1,
        value: s.value,
        rankingDate: today,
      })),
    })

    console.log(`  ✓ ${metric.name}: ${sorted.length} cities ranked`)
  }
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🌍 TERRA — Fetching all live data\n')
  console.log('Started at:', new Date().toISOString())

  // Load all cities
  const cities = await prisma.city.findMany({
    select: { id: true, latitude: true, longitude: true, name: true, population: true },
  })
  console.log(`Loaded ${cities.length} cities from database`)

  if (cities.length === 0) {
    console.error('No cities found! Run: npm run db:seed first')
    process.exit(1)
  }

  const cityGeoData = cities.map(c => ({
    id: c.id, lat: c.latitude, lon: c.longitude, name: c.name,
  }))

  // 1. Fetch and store weather (temperature + rainfall)
  const weatherData = await fetchWeather(cityGeoData)
  await storeSnapshots('temperature', weatherData.map(d => ({ cityId: d.cityId, value: d.temp })))
  await storeSnapshots('rainfall', weatherData.map(d => ({ cityId: d.cityId, value: d.rain })))

  // 2. Fetch and store AQI
  const aqiData = await fetchAQI(cityGeoData)
  await storeSnapshots('aqi', aqiData.map(d => ({ cityId: d.cityId, value: d.aqi })))

  // 3. Store population (already in cities table — create snapshots for ranking)
  await storeSnapshots('population', cities.map(c => ({ cityId: c.id, value: c.population })))

  // 4. Compute and cache all rankings
  await computeRankings()

  console.log('\n✅ All done! Rankings updated at:', new Date().toISOString())
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
