// components/ui/RankingTable.tsx
import Link from 'next/link'
import type { RankingRow } from '@/lib/rankings'

interface RankingTableProps {
  rows: RankingRow[]
  title: string
  unit: string
  emoji: string
  formatValue?: (v: number) => string
  colorClass?: string
}

function formatDefault(v: number, unit: string): string {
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

export default function RankingTable({
  rows,
  title,
  unit,
  emoji,
  formatValue,
  colorClass = 'text-blue-600',
}: RankingTableProps) {
  if (!rows.length) {
    return (
      <div className="text-center py-16 text-gray-400">
        <div className="text-4xl mb-3">📊</div>
        <p className="text-sm">No data yet. Run <code className="bg-gray-100 px-1 rounded">npm run fetch:all</code> to load data.</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">
              Rank
            </th>
            <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              City
            </th>
            <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">
              Country
            </th>
            <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {emoji} {title}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((row) => (
            <tr key={row.city.id} className="table-row-hover group">
              <td className="py-3 px-4">
                <span className={`rank-badge ${row.rank <= 3 ? 'top-3' : ''}`}>
                  {row.rank}
                </span>
              </td>
              <td className="py-3 px-4">
                <Link
                  href={`/cities/${row.city.slug}`}
                  className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors"
                >
                  {row.city.name}
                </Link>
              </td>
              <td className="py-3 px-4 text-gray-500 hidden md:table-cell">
                {row.city.country}
              </td>
              <td className={`py-3 px-4 text-right font-bold tabular-nums ${colorClass}`}>
                {formatValue
                  ? formatValue(row.value)
                  : formatDefault(row.value, unit)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
