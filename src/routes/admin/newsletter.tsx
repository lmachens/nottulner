import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'

interface ArticleOption {
  id: number
  title: string
  category: string
  published_at: string | null
}

interface SubscriberStats {
  total: number
  confirmed: number
}

const getNewsletterData = createServerFn({ method: 'GET' }).handler(async () => {
  const { db } = await import('../../lib/db')
  const articles = db
    .query<ArticleOption, []>(
      `SELECT id, title, category, published_at FROM articles
       WHERE status = 'published' ORDER BY published_at DESC LIMIT 30`,
    )
    .all()
  const stats = db
    .query<SubscriberStats, []>(
      `SELECT
         COUNT(*) as total,
         COALESCE(SUM(CASE WHEN confirmed = 1 AND unsubscribed_at IS NULL THEN 1 ELSE 0 END), 0) as confirmed
       FROM subscribers`,
    )
    .get()!
  const lastNewsletter = db
    .query<{ subject: string; sent_at: string; recipient_count: number }, []>(
      `SELECT subject, sent_at, recipient_count FROM newsletters ORDER BY sent_at DESC LIMIT 1`,
    )
    .get()
  return { articles, stats, lastNewsletter }
})

const sendNewsletterFn = createServerFn({ method: 'POST' }).handler(
  async ({
    data,
  }: {
    data: { subject: string; articleIds: number[] }
  }) => {
    const { db } = await import('../../lib/db')
    const { getResend, FROM_EMAIL } = await import('../../lib/newsletter')

    // Get selected articles
    const placeholders = data.articleIds.map(() => '?').join(',')
    const articles = db
      .query<{ title: string; summary: string | null; slug: string }, number[]>(
        `SELECT title, summary, slug FROM articles WHERE id IN (${placeholders}) ORDER BY published_at DESC`,
      )
      .all(...data.articleIds)

    // Get confirmed subscribers
    const subscribers = db
      .query<{ email: string; unsubscribe_token: string }, []>(
        `SELECT email, unsubscribe_token FROM subscribers
         WHERE confirmed = 1 AND unsubscribed_at IS NULL`,
      )
      .all()

    if (subscribers.length === 0) {
      throw new Error('Keine bestätigten Abonnenten vorhanden')
    }

    const baseUrl = process.env.BASE_URL ?? 'http://localhost:48301'

    // Build newsletter HTML
    const articlesHtml = articles
      .map(
        (a) => `
        <tr><td style="padding: 16px 0; border-bottom: 1px solid #e8e3d8;">
          <a href="${baseUrl}/artikel/${a.slug}" style="color: #1e3a2f; text-decoration: none; font-weight: 600; font-size: 16px;">${a.title}</a>
          ${a.summary ? `<p style="color: #5c5c56; margin: 4px 0 0; font-size: 14px;">${a.summary}</p>` : ''}
        </td></tr>`,
      )
      .join('')

    const resend = getResend()

    // Send to each subscriber individually (for unsubscribe link)
    let sentCount = 0
    for (const sub of subscribers) {
      const unsubUrl = `${baseUrl}/newsletter/abmelden?token=${sub.unsubscribe_token}`
      try {
        await resend.emails.send({
          from: FROM_EMAIL,
          to: sub.email,
          subject: data.subject,
          html: `
            <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #1a1a18;">
              <div style="border-bottom: 3px solid #1e3a2f; padding-bottom: 12px; margin-bottom: 24px;">
                <h1 style="color: #1e3a2f; margin: 0; font-size: 24px;">Nottulner</h1>
                <p style="color: #8a8a82; margin: 4px 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em;">Lokalnachrichten für Nottuln</p>
              </div>
              <h2 style="font-size: 20px; margin: 0 0 16px;">${data.subject}</h2>
              <table style="width: 100%; border-collapse: collapse;">${articlesHtml}</table>
              <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #e8e3d8;">
                <p style="color: #8a8a82; font-size: 12px;">
                  <a href="${unsubUrl}" style="color: #8a8a82;">Newsletter abbestellen</a>
                </p>
              </div>
            </div>
          `,
        })
        sentCount++
      } catch (e) {
        console.error(`Failed to send to ${sub.email}:`, e)
      }
    }

    // Save to newsletters table
    db.run(
      `INSERT INTO newsletters (subject, content, article_ids, sent_at, recipient_count)
       VALUES (?, ?, ?, datetime('now'), ?)`,
      [data.subject, articlesHtml, JSON.stringify(data.articleIds), sentCount],
    )

    return { sentCount }
  },
)

export const Route = createFileRoute('/admin/newsletter')({
  loader: () => getNewsletterData(),
  component: NewsletterAdmin,
})

const CATEGORY_LABELS: Record<string, string> = {
  wn: 'WN',
  rat: 'Rat',
  faktencheck: 'Faktencheck',
  lokal: 'Lokal',
  parteien: 'Parteien',
}

function NewsletterAdmin() {
  const { articles, stats, lastNewsletter } = Route.useLoaderData()
  const [subject, setSubject] = useState(
    `Nottuln diese Woche - ${new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}`,
  )
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  const toggleArticle = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSend = async () => {
    if (selectedIds.size === 0) return
    if (!confirm(`Newsletter an ${stats.confirmed} Abonnenten senden?`)) return
    setSending(true)
    setResult(null)
    try {
      const res = await sendNewsletterFn({
        data: { subject, articleIds: Array.from(selectedIds) },
      })
      setResult(`Newsletter an ${res.sentCount} Empfänger gesendet.`)
    } catch (e) {
      setResult(`Fehler: ${e instanceof Error ? e.message : 'Unbekannt'}`)
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <h1 className="font-serif text-xl font-bold text-[var(--nottulner-ink)] mb-6">Newsletter</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-4">
          <p className="text-xs font-semibold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-1">
            Abonnenten
          </p>
          <p className="text-2xl font-bold text-[var(--nottulner-green)]">{stats.confirmed}</p>
        </div>
        <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-4">
          <p className="text-xs font-semibold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-1">
            Unbestätigt
          </p>
          <p className="text-2xl font-bold text-[var(--nottulner-ink-muted)]">{stats.total - stats.confirmed}</p>
        </div>
        {lastNewsletter && (
          <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-4">
            <p className="text-xs font-semibold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-1">
              Letzter Versand
            </p>
            <p className="text-sm font-medium text-[var(--nottulner-ink)]">{lastNewsletter.subject}</p>
            <p className="text-xs text-[var(--nottulner-ink-muted)]">
              {new Date(lastNewsletter.sent_at).toLocaleDateString('de-DE')} an {lastNewsletter.recipient_count} Empfänger
            </p>
          </div>
        )}
      </div>

      {/* Compose */}
      <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-6 mb-6">
        <label className="block text-xs font-bold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-2">
          Betreff
        </label>
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full px-3 py-2 border border-[var(--nottulner-rule)] rounded-sm text-sm font-semibold focus:outline-none focus:border-[var(--nottulner-green)] transition-colors mb-4"
        />

        <label className="block text-xs font-bold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-2">
          Artikel auswählen
        </label>
        <div className="border border-[var(--nottulner-rule-light)] rounded-sm divide-y divide-[var(--nottulner-rule-light)] max-h-80 overflow-y-auto">
          {articles.map((a) => (
            <label
              key={a.id}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--nottulner-sand)]/50 cursor-pointer transition-colors"
            >
              <input
                type="checkbox"
                checked={selectedIds.has(a.id)}
                onChange={() => toggleArticle(a.id)}
                className="accent-[var(--nottulner-green)]"
              />
              <span className="category-badge shrink-0" data-category={a.category}>
                {CATEGORY_LABELS[a.category] ?? a.category}
              </span>
              <span className="text-sm text-[var(--nottulner-ink)] truncate">{a.title}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Send */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSend}
          disabled={sending || selectedIds.size === 0}
          className="px-6 py-2.5 bg-[var(--nottulner-green)] text-white text-sm font-semibold rounded-sm hover:bg-[var(--nottulner-green-light)] disabled:opacity-50 transition-colors cursor-pointer"
        >
          {sending
            ? 'Wird gesendet...'
            : `Newsletter senden (${selectedIds.size} Artikel, ${stats.confirmed} Empfänger)`}
        </button>
        {result && (
          <span className="text-sm font-medium text-[var(--nottulner-green)]">{result}</span>
        )}
      </div>
    </div>
  )
}
