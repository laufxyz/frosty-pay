'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  {
    href: '/dashboard',
    label: 'Início',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <path
          d="M3 9.5L11 3l8 6.5V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5Z"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={active ? '0.15' : '0'}
          strokeLinejoin="round"
        />
        <path
          d="M8 20v-7h6v7"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    href: '/agenda',
    label: 'Agenda',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect
          x="3" y="5" width="16" height="14" rx="2"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={active ? '0.15' : '0'}
        />
        <path
          d="M7 3v4M15 3v4M3 9h16"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          strokeLinecap="round"
        />
        <circle cx="11" cy="14" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    href: '/cobrancas',
    label: 'Cobranças',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect
          x="2" y="6" width="18" height="12" rx="2"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={active ? '0.15' : '0'}
        />
        <path
          d="M2 10h18"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          strokeLinecap="round"
        />
        <circle cx="7" cy="14.5" r="1" fill="currentColor" />
        <circle cx="11" cy="14.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    href: '/loja',
    label: 'Loja',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <circle
          cx="11" cy="11" r="9"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={active ? '0.15' : '0'}
        />
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1" strokeOpacity={active ? '0.4' : '0.2'} fill="none" />
        <path
          d="M11 7.5v.8M11 13.7v.8M8.8 10a1.8 1.8 0 0 1 1.8-1.8h.8a1.4 1.4 0 0 1 0 2.8h-.8a1.4 1.4 0 0 0 0 2.8h.8a1.8 1.8 0 0 1 1.8 1.8"
          stroke="currentColor"
          strokeWidth={active ? '1.8' : '1.4'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: '/configuracoes/servicos',
    label: 'Config.',
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <circle
          cx="11" cy="11" r="3"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          fill={active ? 'currentColor' : 'none'}
          fillOpacity={active ? '0.15' : '0'}
        />
        <path
          d="M11 2v2M11 18v2M2 11h2M18 11h2M4.22 4.22l1.42 1.42M16.36 16.36l1.42 1.42M4.22 17.78l1.42-1.42M16.36 5.64l1.42-1.42"
          stroke="currentColor"
          strokeWidth={active ? '2' : '1.5'}
          strokeLinecap="round"
        />
      </svg>
    ),
  },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40">
      {/* Blur gradient fade above nav */}
      <div className="h-6 bg-gradient-to-t from-[#0A0A0A] to-transparent pointer-events-none" />

      <div className="bg-[#0A0A0A]/95 backdrop-blur-md border-t border-white/[0.06] px-2 pb-safe">
        <ul className="flex items-center justify-around">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href)

            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  className={`flex flex-col items-center gap-1 py-3 transition-colors ${
                    active ? 'text-[#3B82F6]' : 'text-gray-600 hover:text-gray-400'
                  }`}
                >
                  {item.icon(active)}
                  <span
                    className={`text-[10px] font-semibold tracking-wide transition-colors ${
                      active ? 'text-[#3B82F6]' : 'text-gray-600'
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
