// components/ui/Navbar.tsx
import Link from 'next/link'

const NAV_LINKS = [
  { href: '/rankings/hottest-cities',        label: '🔥 Hottest'    },
  { href: '/rankings/coldest-cities',        label: '🧊 Coldest'    },
  { href: '/rankings/most-polluted-cities',  label: '🏭 Pollution'  },
  { href: '/rankings/most-populated-cities', label: '👥 Population' },
  { href: '/rankings/fastest-internet-cities', label: '⚡ Internet'  },
  { href: '/rankings/city-gdp-rankings',     label: '💰 GDP'        },
]

export default function Navbar() {
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="font-bold text-xl tracking-tight text-gray-900">
            TERRA
            <span className="ml-2 text-xs font-normal text-gray-400 tracking-widest uppercase">
              Rankings
            </span>
          </Link>

          {/* Nav links — hidden on mobile */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3 py-1.5 rounded-md text-sm text-gray-600 hover:text-gray-900 
                           hover:bg-gray-100 transition-colors whitespace-nowrap"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  )
}
