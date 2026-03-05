import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'

const subscribeFn = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: { email: string; name?: string } }) => {
    const { db } = await import('../../lib/db')
    const { getResend, FROM_EMAIL } = await import('../../lib/newsletter')
    const crypto = await import('crypto')

    const existing = db
      .query<{ id: number; confirmed: number }, [string]>(
        `SELECT id, confirmed FROM subscribers WHERE email = ?`,
      )
      .get(data.email)

    if (existing?.confirmed) {
      return { status: 'already_subscribed' as const }
    }

    const confirmToken = crypto.randomBytes(32).toString('hex')
    const unsubscribeToken = crypto.randomBytes(32).toString('hex')

    if (existing) {
      db.run(
        `UPDATE subscribers SET confirm_token = ?, name = ?, unsubscribed_at = NULL WHERE id = ?`,
        [confirmToken, data.name ?? null, existing.id],
      )
    } else {
      db.run(
        `INSERT INTO subscribers (email, name, confirm_token, unsubscribe_token)
         VALUES (?, ?, ?, ?)`,
        [data.email, data.name ?? null, confirmToken, unsubscribeToken],
      )
    }

    // Send confirmation email
    const baseUrl = process.env.BASE_URL ?? 'http://localhost:48301'
    const confirmUrl = `${baseUrl}/newsletter/bestaetigen?token=${confirmToken}`

    try {
      const resend = getResend()
      await resend.emails.send({
        from: FROM_EMAIL,
        to: data.email,
        subject: 'Nottulner Newsletter - Anmeldung bestätigen',
        html: `
          <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
            <h2 style="color: #1e3a2f;">Nottulner Newsletter</h2>
            <p>Hallo${data.name ? ` ${data.name}` : ``},</p>
            <p>bitte bestätige deine Anmeldung zum Nottulner Newsletter:</p>
            <p><a href="${confirmUrl}" style="display: inline-block; background: #1e3a2f; color: white; padding: 10px 24px; text-decoration: none; border-radius: 2px;">Anmeldung bestätigen</a></p>
            <p style="color: #888; font-size: 13px;">Falls du dich nicht angemeldet hast, ignoriere diese E-Mail einfach.</p>
          </div>
        `,
      })
    } catch (e) {
      console.error('Resend error:', e)
      // In dev without RESEND_API_KEY, still save the subscriber
    }

    return { status: 'confirmation_sent' as const }
  },
)

export const Route = createFileRoute('/newsletter/')({
  component: NewsletterPage,
})

function NewsletterPage() {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'already' | 'error'>('idle')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setStatus('loading')
    try {
      const result = await subscribeFn({ data: { email, name: name || undefined } })
      setStatus(result.status === 'already_subscribed' ? 'already' : 'sent')
    } catch {
      setStatus('error')
    }
  }

  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      <div className="max-w-lg mx-auto">
        <h1 className="headline-display text-3xl sm:text-4xl mb-3">
          Nottuln diese Woche
        </h1>
        <p className="text-[var(--nottulner-ink-soft)] mb-8 leading-relaxed">
          Jeden Freitag die wichtigsten Nachrichten aus Nottuln und Umgebung.
          Rat & Ausschüsse, Lokales, Faktencheck - kompakt in deinem Postfach. Kostenlos.
        </p>

        {status === 'sent' ? (
          <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-6">
            <p className="font-semibold text-[var(--nottulner-green)] mb-1">Fast geschafft!</p>
            <p className="text-sm text-[var(--nottulner-ink-soft)]">
              Wir haben dir eine E-Mail geschickt. Klicke auf den Link, um deine Anmeldung zu bestätigen.
            </p>
          </div>
        ) : status === 'already' ? (
          <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-6">
            <p className="font-semibold text-[var(--nottulner-ink)] mb-1">Bereits angemeldet</p>
            <p className="text-sm text-[var(--nottulner-ink-soft)]">
              Diese E-Mail-Adresse ist bereits für den Newsletter registriert.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-6">
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[var(--nottulner-ink)] mb-1">
                E-Mail-Adresse *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="deine@email.de"
                className="w-full px-3 py-2 border border-[var(--nottulner-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nottulner-green)] transition-colors"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-[var(--nottulner-ink)] mb-1">
                Name <span className="font-normal text-[var(--nottulner-ink-muted)]">(optional)</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vorname"
                className="w-full px-3 py-2 border border-[var(--nottulner-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nottulner-green)] transition-colors"
              />
            </div>
            {status === 'error' && (
              <p className="text-sm text-[var(--nottulner-accent)] mb-3">
                Es gab einen Fehler. Bitte versuche es erneut.
              </p>
            )}
            <button
              type="submit"
              disabled={status === 'loading'}
              className="w-full bg-[var(--nottulner-green)] text-white text-sm font-semibold py-2.5 rounded-sm hover:bg-[var(--nottulner-green-light)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {status === 'loading' ? 'Wird verarbeitet...' : 'Newsletter abonnieren'}
            </button>
            <p className="text-xs text-[var(--nottulner-ink-muted)] mt-3">
              Kein Spam. Jederzeit abmeldbar. Deine Daten bleiben in Deutschland.
            </p>
          </form>
        )}
      </div>
    </main>
  )
}
