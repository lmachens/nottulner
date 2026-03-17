import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getCookie, setCookie } from '@tanstack/react-start/server'
import { useState } from 'react'

const SESSION_COOKIE = 'nn_session'
const SESSION_SECRET = 'nn_admin_token_2026'

const loginAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const password = data.get('password') as string
    const adminPassword = process.env.ADMIN_PASSWORD

    if (!adminPassword) {
      throw new Error('ADMIN_PASSWORD nicht konfiguriert')
    }

    if (password !== adminPassword) {
      return { success: false, error: 'Falsches Passwort' }
    }

    setCookie(SESSION_COOKIE, SESSION_SECRET, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })

    throw redirect({ to: '/admin' })
  },
)

export const Route = createFileRoute('/admin/login')({
  component: LoginPage,
})

function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const formData = new FormData(e.currentTarget)

    try {
      const result = await loginAction({ data: formData })
      if (result && 'error' in result) {
        setError(result.error)
        setLoading(false)
      }
    } catch (err: any) {
      // TanStack Router redirects throw a Response object with redirect info
      // This is expected behavior, not an actual error
      if (
        err?.options?.isSerializedRedirect ||
        err?.type === 'redirect' ||
        err?.message?.includes('redirect') ||
        err?.redirect
      ) {
        // Redirect is happening - this is good, manually navigate
        window.location.href = '/admin'
        return
      }
      console.error('Login error:', err)
      setError('Ein Fehler ist aufgetreten')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--nn-bg)]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-[var(--nn-green)]">nottuln.news</h1>
          <p className="text-sm text-[var(--nn-ink-muted)] mt-1">Admin-Bereich</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-6"
        >
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-sm text-sm text-red-700">
              {error}
            </div>
          )}

          <label htmlFor="password" className="block text-sm font-semibold text-[var(--nn-ink)] mb-2">
            Passwort
          </label>
          <input
            type="password"
            id="password"
            name="password"
            className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)] transition-colors"
            placeholder="Admin-Passwort eingeben"
            autoFocus
            required
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 bg-[var(--nn-green)] text-white text-sm font-semibold py-2.5 rounded-sm hover:bg-[var(--nn-green-light)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Anmelden...' : 'Anmelden'}
          </button>
        </form>
      </div>
    </div>
  )
}
