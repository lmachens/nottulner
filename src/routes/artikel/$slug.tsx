import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const getArticle = createServerFn({ method: 'GET' })
  .handler(async ({ data: slug }: { data: string }) => {
    const { db } = await import('../../lib/db')
    const article = db
      .query<
        {
          id: number
          slug: string
          title: string
          content: string
          summary: string | null
          category: string
          sources: string | null
          published_at: string | null
        },
        [string]
      >(
        `SELECT id, slug, title, content, summary, category, sources, published_at
       FROM articles WHERE slug = ? AND status = 'published'`,
      )
      .get(slug)
    if (!article) throw new Error('Artikel nicht gefunden')
    return article
  })

export const Route = createFileRoute('/artikel/$slug')({
  loader: ({ params }) => getArticle({ data: params.slug }),
  component: ArticlePage,
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title} - Nottulner` },
      ...(loaderData?.summary
        ? [{ name: 'description', content: loaderData.summary }]
        : []),
    ],
  }),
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

function renderMarkdown(content: string) {
  // Simple markdown: **bold**, paragraphs, line breaks
  return content.split('\n\n').map((block, i) => {
    const html = block
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br />')
    return (
      <p
        key={i}
        className="mb-4 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    )
  })
}

function ArticlePage() {
  const article = Route.useLoaderData()
  const sources: Array<{ url: string; title: string }> = article.sources
    ? JSON.parse(article.sources)
    : []

  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-sm text-[var(--nottulner-ink-muted)] hover:text-[var(--nottulner-green)] no-underline mb-6 transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="rotate-180">
          <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Zurück zur Übersicht
      </Link>

      <article className="max-w-2xl">
        <div className="flex items-center gap-3 mb-4">
          <span className="category-badge" data-category={article.category}>
            {CATEGORY_LABELS[article.category] ?? article.category}
          </span>
          <span className="text-xs text-[var(--nottulner-ink-muted)]">
            {formatDate(article.published_at)}
          </span>
        </div>

        <h1 className="headline-display text-3xl sm:text-4xl mb-6">
          {article.title}
        </h1>

        <hr className="editorial-rule-heavy mb-6 w-16" />

        <div className="text-base text-[var(--nottulner-ink)] leading-relaxed">
          {renderMarkdown(article.content)}
        </div>

        {sources.length > 0 && (
          <aside className="mt-10 pt-6 border-t border-[var(--nottulner-rule)]">
            <p className="text-xs font-bold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-3">
              Quellen
            </p>
            <ul className="space-y-1">
              {sources.map((s, i) => (
                <li key={i} className="text-sm">
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--nottulner-green)] hover:underline"
                  >
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </article>
    </main>
  )
}
