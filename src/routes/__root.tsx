import { HeadContent, Outlet, Scripts, createRootRoute, useRouterState, Link } from '@tanstack/react-router'
import Footer from '../components/Footer'
import Header from '../components/Header'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'nottuln.news - Lokalnachrichten. Faktengeprüft.' },
      { name: 'description', content: 'Faktengeprüfte Lokalnachrichten für Nottuln und Umgebung. Rat, Parteien, Faktencheck, Lokales.' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'alternate', type: 'application/rss+xml', title: 'nottuln.news RSS', href: '/api/feed' },
    ],
  }),
  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <head>
        <HeadContent />
      </head>
      <body className="font-sans antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function RootComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isAdmin = pathname.startsWith('/admin')

  if (isAdmin) {
    return <Outlet />
  }

  return (
    <>
      <Header />
      <Outlet />
      <Footer />
    </>
  )
}

function NotFoundComponent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isAdmin = pathname.startsWith('/admin')

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--nn-bg)]">
        <header className="border-b-2 border-[var(--nn-green)] bg-[var(--nn-green)]">
          <div className="page-container flex items-center justify-between py-3">
            <Link to="/admin" className="font-serif text-xl font-bold text-white no-underline">
              nottuln.news <span className="text-white/60 text-sm font-sans font-normal">Admin</span>
            </Link>
          </div>
        </header>
        <main className="page-container py-16 px-4 flex items-center justify-center">
          <div className="text-center">
            <h1 className="font-serif text-4xl font-bold text-[var(--nn-ink)] mb-2">404</h1>
            <p className="text-[var(--nn-ink-muted)] mb-6">Seite nicht gefunden</p>
            <Link
              to="/admin"
              className="inline-block px-4 py-2 bg-[var(--nn-green)] text-white rounded-sm hover:bg-[var(--nn-green-light)] transition-colors no-underline"
            >
              Zum Dashboard
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <>
      <Header />
      <main className="page-container py-16 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="font-serif text-6xl font-bold text-[var(--nn-green)] mb-4">404</h1>
          <p className="text-xl text-[var(--nn-ink)] mb-2">Seite nicht gefunden</p>
          <p className="text-[var(--nn-ink-muted)] mb-8">
            Die Seite, die Sie suchen, existiert nicht oder wurde verschoben.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-3 bg-[var(--nn-green)] text-white rounded-sm hover:bg-[var(--nn-green-light)] transition-colors no-underline font-semibold"
          >
            Zur Startseite
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}

function ErrorComponent({ error }: { error: Error }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isAdmin = pathname.startsWith('/admin')

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--nn-bg)]">
        <header className="border-b-2 border-[var(--nn-green)] bg-[var(--nn-green)]">
          <div className="page-container flex items-center justify-between py-3">
            <Link to="/admin" className="font-serif text-xl font-bold text-white no-underline">
              nottuln.news <span className="text-white/60 text-sm font-sans font-normal">Admin</span>
            </Link>
          </div>
        </header>
        <main className="page-container py-16 px-4 flex items-center justify-center">
          <div className="max-w-lg text-center">
            <h1 className="font-serif text-4xl font-bold text-red-600 mb-2">Fehler</h1>
            <p className="text-[var(--nn-ink-muted)] mb-4">Ein unerwarteter Fehler ist aufgetreten</p>
            <details className="text-left bg-white border border-[var(--nn-rule-light)] rounded-sm p-4 mb-6">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--nn-ink)] mb-2">
                Fehlerdetails
              </summary>
              <pre className="text-xs text-[var(--nn-ink-muted)] overflow-auto">
                {error.message}
              </pre>
            </details>
            <Link
              to="/admin"
              className="inline-block px-4 py-2 bg-[var(--nn-green)] text-white rounded-sm hover:bg-[var(--nn-green-light)] transition-colors no-underline"
            >
              Zum Dashboard
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <>
      <Header />
      <main className="page-container py-16 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="font-serif text-6xl font-bold text-red-600 mb-4">Fehler</h1>
          <p className="text-xl text-[var(--nn-ink)] mb-2">Ein unerwarteter Fehler ist aufgetreten</p>
          <p className="text-[var(--nn-ink-muted)] mb-8">
            Bitte versuchen Sie es später erneut oder kehren Sie zur Startseite zurück.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-3 bg-[var(--nn-green)] text-white rounded-sm hover:bg-[var(--nn-green-light)] transition-colors no-underline font-semibold"
          >
            Zur Startseite
          </Link>
        </div>
      </main>
      <Footer />
    </>
  )
}
