import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getPersonById, getMentionsForPerson } from '../../lib/persons.server'
import { db } from '../../lib/db.server'

const getPersonData = createServerFn({ method: 'GET' }).handler(async (ctx) => {
  const id = parseInt(ctx.params.id)
  const person = getPersonById(id)

  if (!person) {
    throw new Error('Person nicht gefunden')
  }

  const mentions = getMentionsForPerson(id)

  // Hole Artikel-Details für Mentions
  const mentionsWithArticles = mentions.map((mention: any) => {
    if (mention.article_id) {
      const article = db
        .query<{ id: number; slug: string; title: string; published_at: string | null }>(
          'SELECT id, slug, title, published_at FROM articles WHERE id = ?'
        )
        .get(mention.article_id)
      return { ...mention, article }
    }
    return mention
  })

  return { person, mentions: mentionsWithArticles }
})

export const Route = createFileRoute('/person/$id')({
  component: PersonPage,
  loader: async ({ params }) => getPersonData({ params }),
})

function PersonPage() {
  const { person, mentions } = Route.useLoaderData()

  const getMentionTypeLabel = (type: string) => {
    switch (type) {
      case 'statement':
        return 'Aussage'
      case 'quote':
        return 'Zitat'
      case 'subject':
        return 'Thema'
      case 'author':
        return 'Autor'
      case 'source':
        return 'Quelle'
      default:
        return type
    }
  }

  const getMentionTypeColor = (type: string) => {
    switch (type) {
      case 'statement':
        return 'bg-blue-100 text-blue-800'
      case 'quote':
        return 'bg-purple-100 text-purple-800'
      case 'subject':
        return 'bg-green-100 text-green-800'
      case 'author':
        return 'bg-yellow-100 text-yellow-800'
      case 'source':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-[var(--nn-bg)]">
      {/* Header */}
      <header className="border-b-2 border-[var(--nn-green)] bg-white">
        <div className="page-container py-6">
          <Link to="/" className="text-sm text-[var(--nn-green)] hover:underline mb-4 inline-block">
            ← Zurück zur Startseite
          </Link>
          <h1 className="font-serif text-4xl font-bold text-[var(--nn-ink)] mb-2">
            {person.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--nn-ink-muted)]">
            {person.role && <div>{person.role}</div>}
            {person.party && (
              <div className="px-2 py-0.5 bg-[var(--nn-green)] text-white rounded-sm font-semibold">
                {person.party}
              </div>
            )}
            {person.organization && <div>{person.organization}</div>}
          </div>
          <div className="mt-4 text-sm text-[var(--nn-ink-muted)]">
            {person.mention_count} Erwähnungen • Zuletzt:{' '}
            {new Date(person.last_mentioned).toLocaleDateString('de-DE')}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="page-container py-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-serif text-2xl font-bold text-[var(--nn-ink)] mb-6">
            Alle Erwähnungen ({mentions.length})
          </h2>

          <div className="space-y-6">
            {mentions.map((mention: any) => (
              <article
                key={mention.id}
                className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-6"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 text-xs font-semibold rounded-sm ${getMentionTypeColor(
                        mention.mention_type
                      )}`}
                    >
                      {getMentionTypeLabel(mention.mention_type)}
                    </span>
                    <span className="text-sm text-[var(--nn-ink-muted)]">
                      {new Date(mention.mentioned_at).toLocaleDateString('de-DE')}
                    </span>
                  </div>
                </div>

                {mention.quote && (
                  <blockquote className="border-l-4 border-[var(--nn-green)] pl-4 mb-4 italic text-[var(--nn-ink)]">
                    "{mention.quote}"
                  </blockquote>
                )}

                {mention.context && (
                  <p className="text-sm text-[var(--nn-ink-muted)] mb-4">{mention.context}</p>
                )}

                {mention.article && (
                  <Link
                    to="/artikel/$slug"
                    params={{ slug: mention.article.slug }}
                    className="inline-flex items-center gap-2 text-sm text-[var(--nn-green)] hover:underline"
                  >
                    📄 {mention.article.title}
                    {mention.article.published_at && (
                      <span className="text-[var(--nn-ink-muted)]">
                        • {new Date(mention.article.published_at).toLocaleDateString('de-DE')}
                      </span>
                    )}
                  </Link>
                )}
              </article>
            ))}

            {mentions.length === 0 && (
              <div className="text-center py-12 text-[var(--nn-ink-muted)]">
                <p>Keine Erwähnungen gefunden.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
