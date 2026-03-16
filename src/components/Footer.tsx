import { Link } from '@tanstack/react-router'

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-20 border-t-2 border-[var(--nn-green)] bg-[var(--nn-green)] text-white/80">
      <div className="page-container py-10 sm:py-14">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-8">
          <div>
            <p className="font-serif text-xl font-bold text-white mb-1">nottuln<span className="text-white/60">.</span>news</p>
            <p className="text-sm text-white/60 max-w-xs">
              Lokalnachrichten für Nottuln und Umgebung. Faktengeprüft, unabhängig, frei zugänglich.
            </p>
          </div>

          <div className="text-sm space-y-1">
            <p className="font-semibold text-white/90 mb-2">Info</p>
            <Link to="/ueber-uns" className="block text-white/50 hover:text-white/80 no-underline transition-colors">
              Über uns
            </Link>
            <Link to="/impressum" className="block text-white/50 hover:text-white/80 no-underline transition-colors">
              Impressum
            </Link>
            <Link to="/datenschutz" className="block text-white/50 hover:text-white/80 no-underline transition-colors">
              Datenschutz
            </Link>
          </div>
        </div>

        <hr className="my-8 border-white/15" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p className="text-xs text-white/40">
            &copy; {year} nottuln.news. Alle Rechte vorbehalten.
          </p>
        </div>
      </div>
    </footer>
  )
}
