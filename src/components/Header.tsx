import { Link } from '@tanstack/react-router'

const RUBRIKEN = [
  { category: 'wn', label: 'WN' },
  { category: 'rat', label: 'Rat' },
  { category: 'lokal', label: 'Lokal' },
  { category: 'faktencheck', label: 'Faktencheck' },
  { category: 'parteien', label: 'Parteien' },
]

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--nottulner-rule)] bg-[var(--nottulner-bg)]/95 backdrop-blur-sm">
      <div className="page-container">
        <div className="h-[3px] -mx-4 sm:-mx-0 bg-[var(--nottulner-green)]" />

        <nav className="flex items-center justify-between py-3 sm:py-4">
          <Link to="/" className="group flex items-baseline gap-2 no-underline">
            <span className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[var(--nottulner-green)]">
              Nottulner
            </span>
            <span className="hidden sm:inline text-xs font-medium tracking-widest uppercase text-[var(--nottulner-ink-muted)]">
              Lokalnachrichten
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5 text-sm font-semibold">
            <Link
              to="/"
              className="text-[var(--nottulner-ink-soft)] hover:text-[var(--nottulner-green)] transition-colors no-underline"
              activeOptions={{ exact: true }}
              activeProps={{ className: 'text-[var(--nottulner-green)] no-underline' }}
            >
              Aktuell
            </Link>
            {RUBRIKEN.map((r) => (
              <Link
                key={r.category}
                to="/rubrik/$category"
                params={{ category: r.category }}
                className="hidden lg:inline text-[var(--nottulner-ink-soft)] hover:text-[var(--nottulner-green)] transition-colors no-underline"
                activeProps={{ className: 'text-[var(--nottulner-green)] no-underline' }}
              >
                {r.label}
              </Link>
            ))}
            <Link
              to="/newsletter"
              className="text-[var(--nottulner-ink-soft)] hover:text-[var(--nottulner-green)] transition-colors no-underline"
              activeProps={{ className: 'text-[var(--nottulner-green)] no-underline' }}
            >
              Newsletter
            </Link>
          </div>
        </nav>
      </div>
    </header>
  )
}
