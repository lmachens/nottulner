import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const getLatestArticles = createServerFn({ method: 'GET' }).handler(async () => {
  const { db } = await import('../lib/db')
  return db
    .query<
      {
        id: number
        slug: string
        title: string
        summary: string | null
        category: string
        published_at: string | null
      },
      []
    >(
      `SELECT id, slug, title, summary, category, published_at
     FROM articles
     WHERE status = 'published'
     ORDER BY published_at DESC
     LIMIT 20`,
    )
    .all()
})

export const Route = createFileRoute('/')({
  loader: () => getLatestArticles(),
  component: HomePage,
})

const CATEGORY_LABELS: Record<string, string> = {
  wn: 'WN Überblick',
  rat: 'Rat & Ausschüsse',
  faktencheck: 'Faktencheck',
  lokal: 'Lokal & Leben',
  parteien: 'Parteien',
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function HomePage() {
  const articles = Route.useLoaderData()
  const [hero, ...rest] = articles

  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      {/* Date line */}
      <div className="flex items-center gap-3 mb-6">
        <span className="text-xs font-semibold tracking-widest uppercase text-[var(--nottulner-ink-muted)]">
          {new Date().toLocaleDateString('de-DE', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
        <hr className="editorial-rule flex-1" />
      </div>

      {/* Hero article */}
      {hero && (
        <Link
          to="/artikel/$slug"
          params={{ slug: hero.slug }}
          className="article-link block stagger-in"
        >
          <article className="article-card bg-white rounded-sm border border-[var(--nottulner-rule-light)] p-6 sm:p-10 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <span className="category-badge" data-category={hero.category}>
                {CATEGORY_LABELS[hero.category] ?? hero.category}
              </span>
              <span className="text-xs text-[var(--nottulner-ink-muted)]">
                {formatDate(hero.published_at)}
              </span>
            </div>
            <h1 className="headline-display text-2xl sm:text-4xl mb-4 max-w-3xl">
              {hero.title}
            </h1>
            {hero.summary && (
              <p className="text-base sm:text-lg text-[var(--nottulner-ink-soft)] max-w-2xl leading-relaxed">
                {hero.summary}
              </p>
            )}
            <span className="inline-block mt-5 text-sm font-semibold text-[var(--nottulner-green)] tracking-wide">
              Weiterlesen
            </span>
          </article>
        </Link>
      )}

      {/* Section divider */}
      {rest.length > 0 && (
        <div className="flex items-center gap-3 mb-6">
          <span className="text-xs font-bold tracking-widest uppercase text-[var(--nottulner-ink-muted)]">
            Weitere Meldungen
          </span>
          <hr className="editorial-rule flex-1" />
        </div>
      )}

      {/* Article grid */}
      <div className="grid gap-5 sm:grid-cols-2">
        {rest.map((article, i) => (
          <Link
            key={article.id}
            to="/artikel/$slug"
            params={{ slug: article.slug }}
            className="article-link block stagger-in"
            style={{ animationDelay: `${(i + 1) * 80}ms` }}
          >
            <article className="article-card bg-white rounded-sm border border-[var(--nottulner-rule-light)] p-5 h-full flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="category-badge"
                  data-category={article.category}
                >
                  {CATEGORY_LABELS[article.category] ?? article.category}
                </span>
                <span className="text-xs text-[var(--nottulner-ink-muted)]">
                  {formatDate(article.published_at)}
                </span>
              </div>
              <h2 className="headline-article text-lg mb-2">
                {article.title}
              </h2>
              {article.summary && (
                <p className="text-sm text-[var(--nottulner-ink-soft)] leading-relaxed flex-1">
                  {article.summary}
                </p>
              )}
              <span className="inline-block mt-3 text-xs font-semibold text-[var(--nottulner-green)] tracking-wide">
                Weiterlesen
              </span>
            </article>
          </Link>
        ))}
      </div>
    </main>
  )
}
