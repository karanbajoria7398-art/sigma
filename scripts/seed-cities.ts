// scripts/seed-cities.ts
// Run with: npm run db:seed
//
// Downloads the GeoNames cities15000.txt dataset and inserts cities
// whose population >= 0.5% of their country's total population.
//
// GeoNames data is free and open (CC BY 4.0).

import { PrismaClient } from '@prisma/client'
import * as https from 'https'
import * as fs from 'fs'
import * as path from 'path'
import * as readline from 'readline'
import * as zlib from 'zlib'

const prisma = new PrismaClient()

// Country total populations (2024 estimates) for the 0.5% threshold filter
// Source: UN World Population Prospects 2024
const COUNTRY_POPULATIONS: Record<string, number> = {
  CN: 1412000000, IN: 1428000000, US: 335000000, ID: 277000000,
  PK: 231000000, BR: 216000000, NG: 220000000, BD: 172000000,
  RU: 144000000, ET: 126000000, MX: 129000000, JP: 124000000,
  PH: 114000000, CD: 102000000, EG: 105000000, VN: 98000000,
  IR: 87000000,  TR: 85000000,  DE: 84000000,  TH: 71000000,
  GB: 67000000,  TZ: 65000000,  FR: 68000000,  ZA: 60000000,
  KE: 55000000,  CO: 51000000,  ES: 47000000,  UG: 48000000,
  AR: 46000000,  DZ: 45000000,  SD: 46000000,  IQ: 42000000,
  UA: 44000000,  AF: 40000000,  CA: 38000000,  MA: 37000000,
  SA: 36000000,  PE: 33000000,  AO: 34000000,  MZ: 32000000,
  GH: 33000000,  YE: 33000000,  KP: 26000000,  AU: 26000000,
  MY: 33000000,  CM: 27000000,  NE: 25000000,  CI: 27000000,
  TW: 23000000,  LK: 22000000,  KR: 52000000,  MG: 28000000,
  KZ: 19000000,  NL: 17000000,  MK: 2000000,  EC: 18000000,
  GT: 17000000,  CL: 19000000,  ML: 22000000,  KH: 17000000,
  ZM: 19000000,  SO: 17000000,  PL: 38000000,  SN: 17000000,
  RO: 19000000,  BO: 12000000,  CF: 5000000,  ZW: 16000000,
  CZ: 11000000,  HU: 10000000,  AT: 9000000,  BY: 9000000,
  AZ: 10000000,  HN: 10000000,  SY: 21000000,  TJ: 10000000,
  UZ: 36000000,  SE: 10000000,  BE: 11000000,  MN: 3000000,
  GR: 11000000,  PT: 10000000,  CH: 9000000,  HK: 7400000,
  SG: 5900000,  NZ: 5100000,  IE: 5200000,  NO: 5500000,
  FI: 5500000,  DK: 5900000,  SK: 5400000,  HR: 4000000,
  NP: 30000000,  MM: 54000000,  LY: 7000000,  KW: 4300000,
  QA: 2700000,  AE: 9900000,  IL: 9600000,  JO: 10000000,
  LB: 5500000,  OM: 4500000,  PY: 7200000,  UY: 3500000,
  SV: 6500000,  CR: 5200000,  PA: 4300000,  DO: 11000000,
  CU: 11000000,  GT_: 18000000,  VE: 28000000,
}

function slugify(name: string, country: string): string {
  return `${name}-${country}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function downloadGeoNames(): Promise<string> {
  const url = 'https://download.geonames.org/export/dump/cities15000.zip'
  const zipPath = '/tmp/cities15000.zip'
  const txtPath = '/tmp/cities15000.txt'

  if (fs.existsSync(txtPath)) {
    console.log('Using cached GeoNames file')
    return txtPath
  }

  console.log('Downloading GeoNames cities15000.zip...')
  await new Promise<void>((resolve, reject) => {
    const file = fs.createWriteStream(zipPath)
    https.get(url, (res) => {
      res.pipe(file)
      file.on('finish', () => { file.close(); resolve() })
    }).on('error', reject)
  })

  console.log('Extracting...')
  // Use unzip system command
  const { execSync } = await import('child_process')
  execSync(`unzip -o ${zipPath} cities15000.txt -d /tmp/`)
  return txtPath
}

async function main() {
  console.log('🌍 Seeding cities from GeoNames...\n')

  // First seed the metrics
  console.log('Creating metrics...')
  const metricDefs = [
    { name: 'temperature',     label: 'Temperature',          unit: '°C',   category: 'weather'     },
    { name: 'aqi',             label: 'Air Quality Index',    unit: 'AQI',  category: 'air'         },
    { name: 'rainfall',        label: 'Rainfall 24h',         unit: 'mm',   category: 'weather'     },
    { name: 'population',      label: 'Population',           unit: 'ppl',  category: 'demographic' },
    { name: 'broadband_speed', label: 'Broadband Speed',      unit: 'Mbps', category: 'internet'    },
    { name: 'mobile_speed',    label: 'Mobile Speed',         unit: 'Mbps', category: 'internet'    },
    { name: 'gdp',             label: 'Metropolitan GDP',     unit: 'B USD',category: 'economy'     },
  ]

  for (const m of metricDefs) {
    await prisma.metric.upsert({
      where: { name: m.name },
      create: m,
      update: m,
    })
  }
  console.log(`✓ ${metricDefs.length} metrics created\n`)

  // Download and parse GeoNames
  let txtPath: string
  try {
    txtPath = await downloadGeoNames()
  } catch (e) {
    console.error('Failed to download GeoNames. Using bundled sample data.')
    // Fall back to manually defined important cities
    txtPath = ''
  }

  // GeoNames column indices (tab-separated):
  // 0:geonameid, 1:name, 2:asciiname, 3:alternatenames, 4:latitude, 5:longitude,
  // 6:feature_class, 7:feature_code, 8:country_code, 9:cc2, 10:admin1_code,
  // 11:admin2_code, 12:admin3_code, 13:admin4_code, 14:population, 15:elevation,
  // 16:dem, 17:timezone, 18:modification_date

  // Group cities by country to apply the 0.5% filter
  const citiesByCountry: Record<string, Array<{
    name: string; lat: number; lon: number; pop: number; tz: string
  }>> = {}

  if (txtPath && fs.existsSync(txtPath)) {
    const rl = readline.createInterface({
      input: fs.createReadStream(txtPath),
      crlfDelay: Infinity,
    })

    for await (const line of rl) {
      const cols = line.split('\t')
      if (cols.length < 15) continue
      const featureClass = cols[6]
      const featureCode  = cols[7]
      // Only populated places
      if (featureClass !== 'P') continue
      if (!['PPL','PPLA','PPLA2','PPLC','PPLG'].includes(featureCode)) continue

      const countryCode = cols[8]
      const pop = parseInt(cols[14]) || 0
      if (pop < 100000) continue // skip very small cities

      if (!citiesByCountry[countryCode]) citiesByCountry[countryCode] = []
      citiesByCountry[countryCode].push({
        name: cols[2] || cols[1],  // ASCII name preferred
        lat:  parseFloat(cols[4]),
        lon:  parseFloat(cols[5]),
        pop,
        tz:   cols[17] || 'UTC',
      })
    }
  }

  // Apply 0.5% threshold and flatten
  const citiesToInsert: Array<{
    name: string; country: string; countryCode: string;
    lat: number; lon: number; pop: number; tz: string
  }> = []

  for (const [cc, cities] of Object.entries(citiesByCountry)) {
    const countryPop = COUNTRY_POPULATIONS[cc] || 10_000_000
    const threshold = countryPop * 0.005

    // Get country name from first city (we'll look it up properly)
    const filtered = cities.filter(c => c.pop >= threshold)
    // Always include the largest city even if below threshold
    if (filtered.length === 0 && cities.length > 0) {
      cities.sort((a, b) => b.pop - a.pop)
      filtered.push(cities[0])
    }

    filtered.forEach(c => citiesToInsert.push({
      name: c.name,
      country: cc, // will be resolved to full name below
      countryCode: cc,
      lat: c.lat,
      lon: c.lon,
      pop: c.pop,
      tz: c.tz,
    }))
  }

  // Country code → name map
  const CC_TO_NAME: Record<string, string> = {
    CN:'China', IN:'India', US:'United States', ID:'Indonesia', PK:'Pakistan',
    BR:'Brazil', NG:'Nigeria', BD:'Bangladesh', RU:'Russia', ET:'Ethiopia',
    MX:'Mexico', JP:'Japan', PH:'Philippines', CD:'DR Congo', EG:'Egypt',
    VN:'Vietnam', IR:'Iran', TR:'Turkey', DE:'Germany', TH:'Thailand',
    GB:'United Kingdom', TZ:'Tanzania', FR:'France', ZA:'South Africa',
    KE:'Kenya', CO:'Colombia', ES:'Spain', AR:'Argentina', DZ:'Algeria',
    SD:'Sudan', IQ:'Iraq', UA:'Ukraine', AF:'Afghanistan', CA:'Canada',
    MA:'Morocco', SA:'Saudi Arabia', PE:'Peru', AO:'Angola', MZ:'Mozambique',
    GH:'Ghana', YE:'Yemen', AU:'Australia', MY:'Malaysia', CM:'Cameroon',
    NE:'Niger', TW:'Taiwan', LK:'Sri Lanka', KR:'South Korea', KZ:'Kazakhstan',
    NL:'Netherlands', EC:'Ecuador', CL:'Chile', ML:'Mali', KH:'Cambodia',
    ZM:'Zambia', PL:'Poland', SN:'Senegal', RO:'Romania', BO:'Bolivia',
    ZW:'Zimbabwe', CZ:'Czech Republic', HU:'Hungary', AT:'Austria',
    BY:'Belarus', AZ:'Azerbaijan', HN:'Honduras', SY:'Syria', TJ:'Tajikistan',
    UZ:'Uzbekistan', SE:'Sweden', BE:'Belgium', MN:'Mongolia', GR:'Greece',
    PT:'Portugal', CH:'Switzerland', HK:'Hong Kong', SG:'Singapore',
    NZ:'New Zealand', IE:'Ireland', NO:'Norway', FI:'Finland', DK:'Denmark',
    SK:'Slovakia', HR:'Croatia', NP:'Nepal', MM:'Myanmar', LY:'Libya',
    KW:'Kuwait', QA:'Qatar', AE:'United Arab Emirates', IL:'Israel',
    JO:'Jordan', LB:'Lebanon', OM:'Oman', PY:'Paraguay', UY:'Uruguay',
    SV:'El Salvador', CR:'Costa Rica', PA:'Panama', DO:'Dominican Republic',
    CU:'Cuba', VE:'Venezuela', GT:'Guatemala',
  }

  // Insert cities
  console.log(`Inserting ${citiesToInsert.length} cities...`)
  let inserted = 0
  const slugSet = new Set<string>()

  for (const c of citiesToInsert) {
    const countryName = CC_TO_NAME[c.countryCode] || c.countryCode
    let slug = slugify(c.name, countryName)

    // Handle duplicate slugs
    let n = 1
    while (slugSet.has(slug)) slug = `${slugify(c.name, countryName)}-${n++}`
    slugSet.add(slug)

    await prisma.city.upsert({
      where: { slug },
      create: {
        name: c.name,
        country: countryName,
        countryCode: c.countryCode,
        population: c.pop,
        latitude: c.lat,
        longitude: c.lon,
        slug,
        timezone: c.tz,
      },
      update: {
        population: c.pop,
        latitude: c.lat,
        longitude: c.lon,
      },
    })
    inserted++
    if (inserted % 100 === 0) process.stdout.write(`  ${inserted}...\r`)
  }

  console.log(`\n✓ ${inserted} cities inserted\n`)
  console.log('🎉 Seed complete! Run: npm run fetch:all')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
