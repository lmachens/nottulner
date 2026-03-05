import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { loginFn } from '../../lib/auth'

export const Route = createFileRoute('/admin/login')({
  component: LoginPage,
})

function LoginPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await loginFn({ data: password })
      router.navigate({ to: '/admin' })
    } catch {
      setError('Falsches Passwort')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--nottulner-bg)]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold text-[var(--nottulner-green)]">Nottulner</h1>
          <p className="text-sm text-[var(--nottulner-ink-muted)] mt-1">Admin-Bereich</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-6">
          <label className="block text-sm font-semibold text-[var(--nottulner-ink)] mb-2">
            Passwort
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--nottulner-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nottulner-green)] transition-colors"
            placeholder="Admin-Passwort eingeben"
            autoFocus
          />
          {error && (
            <p className="text-sm text-[var(--nottulner-accent)] mt-2">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 bg-[var(--nottulner-green)] text-white text-sm font-semibold py-2.5 rounded-sm hover:bg-[var(--nottulner-green-light)] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? 'Prüfe...' : 'Anmelden'}
          </button>
        </form>
      </div>
    </div>
  )
}
