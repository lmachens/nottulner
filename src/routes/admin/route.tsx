import { createFileRoute, Outlet, Link, redirect, useRouter, useRouterState } from '@tanstack/react-router'
import { checkAuthFn, logoutFn } from '../../lib/auth'

export const Route = createFileRoute('/admin')({
  beforeLoad: async ({ location }) => {
    // Login-Seite nicht schützen
    if (location.pathname === '/admin/login') return

    try {
      await checkAuthFn()
    } catch {
      throw redirect({ to: '/admin/login' })
    }
  },
  component: AdminLayout,
})

function AdminLayout() {
  const router = useRouter()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isLogin = pathname === '/admin/login'

  const handleLogout = async () => {
    await logoutFn()
    router.navigate({ to: '/admin/login' })
  }

  if (isLogin) {
    return <Outlet />
  }

  return (
    <div className="min-h-screen bg-[var(--nottulner-bg)]">
      <header className="border-b-2 border-[var(--nottulner-green)] bg-[var(--nottulner-green)]">
        <div className="page-container flex items-center justify-between py-3">
          <div className="flex items-center gap-6">
            <Link to="/admin" className="font-serif text-xl font-bold text-white no-underline">
              Nottulner <span className="text-white/60 text-sm font-sans font-normal">Admin</span>
            </Link>
            <nav className="hidden sm:flex items-center gap-4 text-sm">
              <Link
                to="/admin"
                className="text-white/70 hover:text-white no-underline transition-colors"
                activeOptions={{ exact: true }}
                activeProps={{ className: 'text-white no-underline' }}
              >
                Dashboard
              </Link>
              <Link
                to="/admin/newsletter"
                className="text-white/70 hover:text-white no-underline transition-colors"
                activeProps={{ className: 'text-white no-underline' }}
              >
                Newsletter
              </Link>
              <Link
                to="/admin/quellen"
                className="text-white/70 hover:text-white no-underline transition-colors"
                activeProps={{ className: 'text-white no-underline' }}
              >
                Quellen
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-white/50 hover:text-white/80 text-xs no-underline transition-colors">
              Zur Seite
            </Link>
            <button
              onClick={handleLogout}
              className="text-xs text-white/50 hover:text-white/80 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded transition-colors cursor-pointer"
            >
              Abmelden
            </button>
          </div>
        </div>
      </header>
      <main className="page-container py-8 px-4 sm:px-0">
        <Outlet />
      </main>
    </div>
  )
}
