# TERRA Rankings — Complete Setup Guide

## What You're Building

A production website that ranks 800+ cities worldwide by temperature, air quality,
internet speed, population, GDP and more. It runs on Next.js + PostgreSQL and
deploys to Vercel for free.

---

## Prerequisites (install these first)

1. **Node.js** — Download from https://nodejs.org (click the "LTS" button)
2. **Git** — Download from https://git-scm.com/downloads
3. A free account at **Neon.tech** (free PostgreSQL database)
4. A free account at **Vercel.com** (free hosting)
5. A free API key from **https://aqicn.org/api/** (air quality data)

---

## STEP 1 — Set up your database

1. Go to https://neon.tech and create a free account
2. Create a new project called "terra-rankings"
3. Click "Connection Details" and copy the connection string
   It looks like: `postgresql://user:pass@host.neon.tech/terra_db?sslmode=require`
4. Keep this string — you'll need it in Step 3

---

## STEP 2 — Get your Air Quality API key

1. Go to https://aqicn.org/api/
2. Enter your email and click "Send my Token"
3. Check your email and copy the token (it looks like: `abc123def456`)
4. Keep this — you'll need it in Step 3

---

## STEP 3 — Configure environment variables

1. In the project folder, find the file called `.env.example`
2. **Copy** that file and rename the copy to `.env.local`
3. Open `.env.local` in any text editor (Notepad works)
4. Fill in your values:

```
DATABASE_URL="postgresql://your-connection-string-here"
WAQI_API_KEY="your-aqicn-token-here"
CRON_SECRET="any-random-text-like-mySecret123"
NEXT_PUBLIC_SITE_URL="https://your-vercel-url.vercel.app"
```

5. Save the file

---

## STEP 4 — Install and run locally

Open your terminal (Command Prompt on Windows, Terminal on Mac) in the project folder:

```bash
# Install all dependencies (takes ~2 minutes)
npm install

# Create the database tables
npm run db:generate
npm run db:push

# Import 800+ cities from GeoNames (takes ~5 minutes)
npm run db:seed

# Fetch live data for the first time (takes ~3 minutes)
npm run fetch:all

# Start the website locally
npm run dev
```

Then open your browser and go to: **http://localhost:3000**

You should see the TERRA homepage with live rankings!

---

## STEP 5 — Deploy to Vercel (make it live on the internet)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy (follow the prompts)
vercel
```

When prompted:
- "Set up and deploy?" → Yes
- "Which scope?" → Your account
- "Link to existing project?" → No
- "Project name?" → terra-rankings
- "Directory?" → ./ (press Enter)

After deploying:
1. Go to https://vercel.com/dashboard
2. Click your project → Settings → Environment Variables
3. Add all 4 variables from your `.env.local` file
4. Go to Deployments → click the 3 dots → Redeploy

Your site is now live!

---

## STEP 6 — Set up automatic daily updates

Vercel will automatically call your `/api/cron` endpoint every day at 6am UTC
(this is configured in `vercel.json`). This keeps your rankings fresh.

To trigger a manual update at any time, visit:
```
https://your-site.vercel.app/api/cron?secret=your-cron-secret
```

---

## Project Structure Explained

```
terra/
├── app/                    ← Website pages
│   ├── page.tsx            ← Homepage (/)
│   ├── rankings/[slug]/    ← Ranking pages (/rankings/hottest-cities)
│   ├── cities/[slug]/      ← City pages (/cities/dubai)
│   ├── api/cron/           ← Daily data refresh endpoint
│   ├── sitemap.ts          ← Auto-generates sitemap.xml
│   └── robots.ts           ← Auto-generates robots.txt
│
├── components/             ← Reusable UI pieces
│   └── ui/
│       ├── RankingTable.tsx ← The rankings table shown everywhere
│       └── Navbar.tsx       ← Top navigation bar
│
├── lib/                    ← Shared logic
│   ├── prisma.ts           ← Database connection
│   ├── metrics.ts          ← Metric definitions (labels, units, URLs)
│   └── rankings.ts         ← Database query functions
│
├── scripts/                ← One-time and cron scripts
│   ├── seed-cities.ts      ← Imports GeoNames city data
│   └── fetch-all.ts        ← Fetches live data + computes rankings
│
├── prisma/
│   └── schema.prisma       ← Database table definitions
│
├── .env.local              ← Your secret keys (never commit this!)
├── vercel.json             ← Vercel deployment + cron config
└── package.json            ← Project dependencies
```

---

## Adding New Metrics Later

To add a new metric (e.g. "Cost of Living"):

1. Add it to `prisma/schema.prisma` metrics table
2. Add it to `lib/metrics.ts` METRICS object
3. Add fetching logic to `scripts/fetch-all.ts`
4. Run `npm run fetch:all` to populate data

---

## Common Issues

**"Cannot connect to database"**
→ Check your DATABASE_URL in .env.local is correct

**"No data showing on website"**
→ Run `npm run fetch:all` — the database has cities but no metric data yet

**"seed fails with download error"**
→ GeoNames server may be slow. Try again or check your internet connection.

**Rankings show 0 cities**
→ Run `npm run db:seed` first, then `npm run fetch:all`

---

## URLs your site will have

- `/` — Homepage with Top 10 across all metrics
- `/rankings/hottest-cities` — Top 10/50/100 hottest cities
- `/rankings/coldest-cities` — Top 10/50/100 coldest cities
- `/rankings/most-polluted-cities` — Most polluted by AQI
- `/rankings/cleanest-air-cities` — Cleanest air
- `/rankings/most-rainfall` — Highest 24h rainfall
- `/rankings/most-populated-cities` — Most populous
- `/rankings/fastest-internet-cities` — Fastest broadband
- `/rankings/city-gdp-rankings` — Highest GDP
- `/cities/dubai` — Dubai city page
- `/cities/london` — London city page
- `/sitemap.xml` — Auto-generated sitemap for Google
- `/robots.txt` — Search engine instructions
