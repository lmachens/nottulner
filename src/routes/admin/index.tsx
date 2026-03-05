import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

interface ArticleRow {
  id: number
  slug: string
  title: string
  status: string
  category: string
  published_at: string | null
  updated_at: string | null
}

const getAdminArticles = createServerFn({ method: 'GET' }).handler(async () => {
  const { db } = await import('../../lib/db')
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
  return { drafts, published, counts }
})

const createArticleFn = createServerFn({ method: 'POST' }).handler(async () => {
  const { db } = await import('../../lib/db')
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
  const { drafts, published, counts } = Route.useLoaderData()
  const router = useRouter()

  const countMap = Object.fromEntries(counts.map((c) => [c.status, c.count]))

  const handleCreate = async () => {
    const { id } = await createArticleFn()
    router.navigate({ to: '/admin/review/$id', params: { id: String(id) } })
  }

  return (
    <div>
      {/* Header with create button */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-xl font-bold text-[var(--nottulner-ink)]">Dashboard</h1>
        <button
          onClick={handleCreate}
          className="text-sm font-semibold px-4 py-2 bg-[var(--nottulner-green)] text-white rounded-sm hover:bg-[var(--nottulner-green-light)] transition-colors cursor-pointer"
        >
          + Neuer Artikel
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Entwürfe', value: countMap.draft ?? 0, color: 'var(--nottulner-ink-muted)' },
          { label: 'In Review', value: countMap.review ?? 0, color: 'var(--cat-parteien)' },
          { label: 'Veröffentlicht', value: countMap.published ?? 0, color: 'var(--nottulner-green)' },
          { label: 'Gesamt', value: counts.reduce((s, c) => s + c.count, 0), color: 'var(--nottulner-ink)' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-4">
            <p className="text-xs font-semibold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-1">
              {stat.label}
            </p>
            <p className="text-2xl font-bold" style={{ color: stat.color }}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Drafts */}
      {drafts.length > 0 && (
        <section className="mb-10">
          <h2 className="text-sm font-bold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-3">
            Offene Entwürfe
          </h2>
          <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm divide-y divide-[var(--nottulner-rule-light)]">
            {drafts.map((article) => (
              <ArticleRow key={article.id} article={article} />
            ))}
          </div>
        </section>
      )}

      {/* Published */}
      <section>
        <h2 className="text-sm font-bold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-3">
          Veröffentlicht
        </h2>
        <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm divide-y divide-[var(--nottulner-rule-light)]">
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
      className="flex items-center gap-4 px-4 py-3 hover:bg-[var(--nottulner-sand)]/50 transition-colors no-underline"
    >
      <span
        className="category-badge shrink-0"
        data-category={article.category}
      >
        {CATEGORY_LABELS[article.category] ?? article.category}
      </span>
      <span className="flex-1 text-sm font-medium text-[var(--nottulner-ink)] truncate">
        {article.title}
      </span>
      <span className="hidden sm:inline text-xs text-[var(--nottulner-ink-muted)]">
        {formatDateShort(article.published_at ?? article.updated_at)}
      </span>
      <span
        className="text-xs font-medium px-2 py-0.5 rounded-sm"
        style={{
          background:
            article.status === 'published'
              ? 'color-mix(in oklab, var(--nottulner-green) 12%, white)'
              : 'color-mix(in oklab, var(--nottulner-ink-muted) 12%, white)',
          color:
            article.status === 'published'
              ? 'var(--nottulner-green)'
              : 'var(--nottulner-ink-muted)',
        }}
      >
        {STATUS_LABELS[article.status] ?? article.status}
      </span>
    </Link>
  )
}
