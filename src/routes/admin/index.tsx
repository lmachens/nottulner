import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'

interface ArticleRow {
  id: number
  slug: string
  title: string
  status: string
  category: string
  published_at: string | null
  updated_at: string | null
}

interface CronLogRow {
  id: number
  job: string
  status: string
  details: string | null
  ran_at: string
}

const getAdminArticles = createServerFn({ method: 'GET' }).handler(async () => {
  const { db } = await import('../../lib/db.server')
  const drafts = db
    .query<ArticleRow, []>(
      `SELECT id, slug, title, status, category, published_at, updated_at
       FROM articles WHERE status IN ('draft', 'review')
       ORDER BY updated_at DESC`,
    )
    .all()
  const published = db
    .query<ArticleRow, []>(
      `SELECT id, slug, title, status, category, published_at, updated_at
       FROM articles WHERE status = 'published'
       ORDER BY published_at DESC LIMIT 20`,
    )
    .all()
  const counts = db
    .query<{ status: string; count: number }, []>(
      `SELECT status, COUNT(*) as count FROM articles GROUP BY status`,
    )
    .all()
  const cronLogs = db
    .query<CronLogRow, []>(
      `SELECT id, job, status, details, ran_at FROM cron_log ORDER BY ran_at DESC LIMIT 10`,
    )
    .all()
  return { drafts, published, counts, cronLogs }
})

const triggerCronFn = createServerFn({ method: 'POST' }).handler(
  async ({ data: job }: { data: string }) => {
    const scripts: Record<string, string> = {
      'wn-daily': 'cron/wn-daily.ts',
      'check-parties': 'cron/check-parties.ts',
      'sessionnet': 'cron/sessionnet.ts',
      'check-websites': 'cron/check-websites.ts',
    }
    const script = scripts[job]
    if (!script) throw new Error(`Unbekannter Job: ${job}`)

    // Im Hintergrund starten, nicht blockieren
    const proc = Bun.spawn(['bun', 'run', script], {
      stdout: 'ignore',
      stderr: 'ignore',
      env: { ...process.env, CLAUDECODE: undefined },
    })
    // Nicht auf Ergebnis warten - läuft im Hintergrund
    proc.unref()

    return { ok: true, job }
  },
)

const createArticleFn = createServerFn({ method: 'POST' }).handler(async () => {
  const { db } = await import('../../lib/db.server')
  const slug = `entwurf-${Date.now()}`
  db.run(
    `INSERT INTO articles (slug, title, content, summary, category, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [slug, 'Neuer Artikel', '', '', 'lokal', 'draft'],
  )
  const row = db.query<{ id: number }, [string]>(`SELECT id FROM articles WHERE slug = ?`).get(slug)
  return { id: row!.id }
})

export const Route = createFileRoute('/admin/')({
  loader: () => getAdminArticles(),
  component: AdminDashboard,
})

const CATEGORY_LABELS: Record<string, string> = {
  wn: 'WN',
  rat: 'Rat',
  faktencheck: 'Faktencheck',
  lokal: 'Lokal',
  parteien: 'Parteien',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Entwurf',
  review: 'Review',
  published: 'Veröffentlicht',
  archived: 'Archiviert',
}

function formatDateShort(dateStr: string | null): string {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  })
}

function AdminDashboard() {
  const { drafts, published, counts, cronLogs } = Route.useLoaderData()
  const router = useRouter()
  const [cronMsg, setCronMsg] = useState('')

  const countMap = Object.fromEntries(counts.map((c) => [c.status, c.count]))

  const handleCreate = async () => {
    const { id } = await createArticleFn()
    router.navigate({ to: '/admin/review/$id', params: { id: String(id) } })
  }

  const handleTriggerCron = async (job: string) => {
    setCronMsg(`${job} gestartet...`)
    try {
      await triggerCronFn({ data: job })
      setCronMsg(`${job} läuft im Hintergrund`)
      setTimeout(() => { setCronMsg(''); router.invalidate() }, 5000)
    } catch (e: any) {
      setCronMsg(`Fehler: ${e.message}`)
    }
  }

  return (
    <div>
      {/* Header with create button */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-xl font-bold text-[var(--nn-ink)]">Dashboard</h1>
        <button
          onClick={handleCreate}
          className="text-sm font-semibold px-4 py-2 bg-[var(--nn-green)] text-white rounded-sm hover:bg-[var(--nn-green-light)] transition-colors cursor-pointer"
        >
          + Neuer Artikel
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Entwürfe', value: countMap.draft ?? 0, color: 'var(--nn-ink-muted)' },
          { label: 'In Review', value: countMap.review ?? 0, color: 'var(--cat-parteien)' },
          { label: 'Veröffentlicht', value: countMap.published ?? 0, color: 'var(--nn-green)' },
          { label: 'Gesamt', value: counts.reduce((s, c) => s + c.count, 0), color: 'var(--nn-ink)' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
            <p className="text-xs font-semibold tracking-widest uppercase text-[var(--nn-ink-muted)] mb-1">
              {stat.label}
            </p>
            <p className="text-2xl font-bold" style={{ color: stat.color }}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Cron-Jobs */}
      <section className="mb-10">
        <h2 className="text-sm font-bold tracking-widest uppercase text-[var(--nn-ink-muted)] mb-3">
          Quellen-Jobs
        </h2>
        <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
          <div className="flex flex-wrap gap-2 mb-4">
            {[
              { job: 'wn-daily', label: 'WN Tagesüberblick' },
              { job: 'check-parties', label: 'Partei-News' },
              { job: 'sessionnet', label: 'SessionNet' },
              { job: 'check-websites', label: 'Website-Monitor' },
            ].map((cron) => (
              <button
                key={cron.job}
                onClick={() => handleTriggerCron(cron.job)}
                className="text-xs font-semibold px-3 py-1.5 bg-white border border-[var(--nn-rule)] rounded-sm hover:border-[var(--nn-green)] hover:text-[var(--nn-green)] transition-colors cursor-pointer"
              >
                {cron.label}
              </button>
            ))}
            {cronMsg && (
              <span className="text-xs text-[var(--nn-green)] font-medium self-center ml-2">
                {cronMsg}
              </span>
            )}
          </div>
          {cronLogs.length > 0 && (
            <div className="text-xs text-[var(--nn-ink-muted)] space-y-1">
              {cronLogs.map((log) => (
                <div key={log.id} className="flex gap-2">
                  <span className="text-[var(--nn-ink-muted)] shrink-0 tabular-nums">
                    {new Date(log.ran_at + 'Z').toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="font-medium shrink-0">{log.job}</span>
                  <span
                    className={log.status === 'ok' ? 'text-[var(--nn-green)]' : log.status === 'error' ? 'text-[var(--nn-accent)]' : 'text-[var(--nn-ink-muted)]'}
                  >
                    {log.status}
                  </span>
                  {log.details && <span className="truncate">{log.details}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Drafts */}
      {drafts.length > 0 && (
        <section className="mb-10">
          <h2 className="text-sm font-bold tracking-widest uppercase text-[var(--nn-ink-muted)] mb-3">
            Offene Entwürfe
          </h2>
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm divide-y divide-[var(--nn-rule-light)]">
            {drafts.map((article) => (
              <ArticleRow key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}

      {/* Published */}
      <section>
        <h2 className="text-sm font-bold tracking-widest uppercase text-[var(--nn-ink-muted)] mb-3">
          Veröffentlicht
        </h2>
        <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm divide-y divide-[var(--nn-rule-light)]">
          {published.map((article) => (
            <ArticleRow key={article.id} article={article} />
          ))}
        </div>
      </section>
    </div>
  )
}

function ArticleRow({ article }: { article: ArticleRow }) {
  return (
    <Link
      to="/admin/review/$id"
      params={{ id: String(article.id) }}
      className="flex items-center gap-4 px-4 py-3 hover:bg-[var(--nn-sand)]/50 transition-colors no-underline"
    >
      <span
        className="category-badge shrink-0"
        data-category={article.category}
      >
        {CATEGORY_LABELS[article.category] ?? article.category}
      </span>
      <span className="flex-1 text-sm font-medium text-[var(--nn-ink)] truncate">
        {article.title}
      </span>
      <span className="hidden sm:inline text-xs text-[var(--nn-ink-muted)]">
        {formatDateShort(article.published_at ?? article.updated_at)}
      </span>
      <span
        className="text-xs font-medium px-2 py-0.5 rounded-sm"
        style={{
          background:
            article.status === 'published'
              ? 'color-mix(in oklab, var(--nn-green) 12%, white)'
              : 'color-mix(in oklab, var(--nn-ink-muted) 12%, white)',
          color:
            article.status === 'published'
              ? 'var(--nn-green)'
              : 'var(--nn-ink-muted)',
        }}
      >
        {STATUS_LABELS[article.status] ?? article.status}
      </span>
    </Link>
  )
}
