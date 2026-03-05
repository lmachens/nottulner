import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const CATEGORY_LABELS: Record<string, string> = {
  wn: 'WN Überblick',
  rat: 'Rat & Ausschüsse',
  faktencheck: 'Faktencheck',
  lokal: 'Lokal & Leben',
  parteien: 'Parteien',
}

const VALID_CATEGORIES = Object.keys(CATEGORY_LABELS)

interface ArticleRow {
  id: number
  slug: string
  title: string
  summary: string | null
  category: string
  published_at: string | null
}

const getArticlesByCategory = createServerFn({ method: 'GET' }).handler(
  async ({ data: category }: { data: string }) => {
    if (!VALID_CATEGORIES.includes(category)) throw new Error('Ungültige Rubrik')
    const { db } = await import('../../lib/db')
    return db
      .query<ArticleRow, [string]>(
        `SELECT id, slug, title, summary, category, published_at
         FROM articles WHERE status = 'published' AND category = ?
         ORDER BY published_at DESC LIMIT 50`,
      )
      .all(category)
  },
)

export const Route = createFileRoute('/rubrik/$category')({
  loader: ({ params }) => getArticlesByCategory({ data: params.category }),
  component: CategoryPage,
  head: ({ params }) => ({
    meta: [
      { title: `${CATEGORY_LABELS[params.category] ?? params.category} - Nottulner` },
    ],
  }),
})

function formatDate(dateStr: string | null): string {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('de-DE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function CategoryPage() {
  const articles = Route.useLoaderData()
  const { category } = Route.useParams()
  const label = CATEGORY_LABELS[category] ?? category

  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      <div className="flex items-center gap-3 mb-6">
        <span className="category-badge" data-category={category}>{label}</span>
        <hr className="editorial-rule flex-1" />
      </div>

      {/* Category nav */}
      <div className="flex flex-wrap gap-2 mb-8">
        {VALID_CATEGORIES.map((cat) => (
          <Link
            key={cat}
            to="/rubrik/$category"
            params={{ category: cat }}
            className={`text-xs font-semibold px-3 py-1.5 rounded-sm no-underline transition-colors ${
              cat === category
                ? 'bg-[var(--nottulner-green)] text-white'
                : 'bg-white border border-[var(--nottulner-rule-light)] text-[var(--nottulner-ink-soft)] hover:border-[var(--nottulner-green)]'
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </Link>
        ))}
      </div>

      {articles.length === 0 ? (
        <p className="text-[var(--nottulner-ink-muted)]">Noch keine Artikel in dieser Rubrik.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {articles.map((article, i) => (
            <Link
              key={article.id}
              to="/artikel/$slug"
              params={{ slug: article.slug }}
              className="article-link block stagger-in"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <article className="article-card bg-white rounded-sm border border-[var(--nottulner-rule-light)] p-5 h-full flex flex-col">
                <span className="text-xs text-[var(--nottulner-ink-muted)] mb-2">
                  {formatDate(article.published_at)}
                </span>
                <h2 className="headline-article text-lg mb-2">{article.title}</h2>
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
      )}
    </main>
  )
}
