import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { db } from '../../lib/db.server'
import type { FactCheck } from '../../lib/types'

const getFactCheckById = createServerFn({ method: 'GET' }).handler(async (id: number) => {
  const factCheck = db
    .query<FactCheck>(
      `SELECT * FROM fact_checks WHERE id = ? AND status = 'published'`
    )
    .get(id)

  if (!factCheck) {
    throw notFound()
  }

  return factCheck
})

export const Route = createFileRoute('/faktencheck/$id')({
  component: FactCheckPage,
  loader: async ({ params }) => {
    const id = Number(params.id)
    if (isNaN(id)) {
      throw notFound()
    }
    const factCheck = await getFactCheckById(id)
    return { factCheck }
  },
  notFoundComponent: () => (
    <div className="page-container py-16 px-4 text-center">
      <h1 className="font-serif text-4xl font-bold text-[var(--nn-ink)] mb-2">404</h1>
      <p className="text-[var(--nn-ink-muted)] mb-6">Faktencheck nicht gefunden</p>
      <Link
        to="/faktenchecks"
        className="inline-block px-4 py-2 bg-[var(--nn-green)] text-white rounded-sm hover:bg-[var(--nn-green-light)] transition-colors no-underline"
      >
        Zu allen Faktenchecks
      </Link>
    </div>
  ),
})

function FactCheckPage() {
  const { factCheck } = Route.useLoaderData()

  const getVerdictEmoji = (verdict: string) => {
    switch (verdict) {
      case 'richtig':
        return '✓'
      case 'falsch':
        return '✗'
      case 'teilweise-richtig':
        return '≈'
      case 'unbelegt':
        return '?'
      case 'veraltet':
        return '⏱'
      default:
        return ''
    }
  }

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'richtig':
        return 'bg-green-100 text-green-800 border-green-300'
      case 'falsch':
        return 'bg-red-100 text-red-800 border-red-300'
      case 'teilweise-richtig':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      case 'unbelegt':
        return 'bg-gray-100 text-gray-800 border-gray-300'
      case 'veraltet':
        return 'bg-orange-100 text-orange-800 border-orange-300'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  const getVerdictLabel = (verdict: string) => {
    switch (verdict) {
      case 'richtig':
        return 'Richtig'
      case 'falsch':
        return 'Falsch'
      case 'teilweise-richtig':
        return 'Teilweise richtig'
      case 'unbelegt':
        return 'Unbelegt'
      case 'veraltet':
        return 'Veraltet'
      default:
        return verdict
    }
  }

  const sources = factCheck.sources ? JSON.parse(factCheck.sources) : []
  const publishedDate = factCheck.published_at
    ? new Date(factCheck.published_at).toLocaleDateString('de-DE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

  return (
    <main className="page-container py-16 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Back link */}
        <Link
          to="/faktenchecks"
          className="inline-flex items-center gap-2 text-sm text-[var(--nn-green)] hover:underline mb-6"
        >
          ← Zu allen Faktenchecks
        </Link>

        {/* Verdict badge */}
        <div className="mb-6">
          <span
            className={`inline-flex items-center gap-3 px-4 py-2 rounded-sm text-base font-semibold border ${getVerdictColor(factCheck.verdict)}`}
          >
            <span className="text-2xl">{getVerdictEmoji(factCheck.verdict)}</span>
            {getVerdictLabel(factCheck.verdict)}
          </span>
        </div>

        {/* Claim */}
        <h1 className="font-serif text-4xl font-bold text-[var(--nn-ink)] mb-6">
          "{factCheck.claim}"
        </h1>

        {/* Metadata */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--nn-ink-muted)] mb-8 pb-8 border-b border-[var(--nn-rule)]">
          {publishedDate && <span>Veröffentlicht: {publishedDate}</span>}
          {factCheck.confidence !== undefined && factCheck.confidence < 100 && (
            <span className="inline-flex items-center gap-1">
              Sicherheit: {factCheck.confidence}%
            </span>
          )}
          {factCheck.claim_source && <span>Quelle: {factCheck.claim_source}</span>}
          {factCheck.claim_date && (
            <span>
              Datum:{' '}
              {new Date(factCheck.claim_date).toLocaleDateString('de-DE', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          )}
        </div>

        {/* Main content */}
        <article className="prose prose-lg max-w-none">
          <h2 className="font-serif text-2xl font-bold text-[var(--nn-ink)] mb-4">Bewertung</h2>
          <div className="text-[var(--nn-ink)] leading-relaxed whitespace-pre-line mb-8">
            {factCheck.explanation}
          </div>

          {/* Context */}
          {factCheck.context && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[var(--nn-ink)] mb-4">Kontext</h2>
              <div className="bg-gray-50 border border-[var(--nn-rule)] rounded-sm p-6 mb-8">
                <p className="text-[var(--nn-ink-muted)] whitespace-pre-line">
                  {factCheck.context}
                </p>
              </div>
            </>
          )}

          {/* Sources */}
          {sources.length > 0 && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[var(--nn-ink)] mb-4">Quellen</h2>
              <ul className="space-y-2 mb-8">
                {sources.map((source: any, index: number) => (
                  <li key={index} className="text-sm">
                    {source.url ? (
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--nn-green)] hover:underline"
                      >
                        {source.title || source.url}
                      </a>
                    ) : (
                      <span className="text-[var(--nn-ink-muted)]">
                        {source.title || source}
                      </span>
                    )}
                    {source.accessed_at && (
                      <span className="text-[var(--nn-ink-muted)] ml-2">
                        (abgerufen:{' '}
                        {new Date(source.accessed_at).toLocaleDateString('de-DE', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                        )
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>

        {/* Call to action */}
        <div className="mt-12 bg-blue-50 border border-blue-200 rounded-sm p-6">
          <h3 className="font-semibold text-blue-900 mb-2">💡 Behauptung einreichen</h3>
          <p className="text-sm text-blue-800 mb-4">
            Sie haben eine Behauptung über Nottuln gehört, die überprüft werden sollte?
          </p>
          <Link
            to="/faktencheck-anfrage"
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-blue-700 transition-colors no-underline"
          >
            Faktencheck-Anfrage einreichen
          </Link>
        </div>

        {/* Share section */}
        <div className="mt-8 pt-8 border-t border-[var(--nn-rule)]">
          <h3 className="font-semibold text-[var(--nn-ink)] mb-3">Teilen</h3>
          <p className="text-sm text-[var(--nn-ink-muted)] mb-4">
            Helfen Sie mit, Fakten zu verbreiten. Teilen Sie diesen Faktencheck in Ihren
            Netzwerken.
          </p>
          <div className="flex gap-3">
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${getVerdictLabel(factCheck.verdict)}: "${factCheck.claim}"`)}&url=${encodeURIComponent(`https://nottuln.news/faktencheck/${factCheck.id}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-4 py-2 bg-[#1DA1F2] text-white rounded-sm text-sm hover:bg-[#1a8cd8] transition-colors no-underline"
            >
              Twitter
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://nottuln.news/faktencheck/${factCheck.id}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-4 py-2 bg-[#1877F2] text-white rounded-sm text-sm hover:bg-[#166fe5] transition-colors no-underline"
            >
              Facebook
            </a>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`https://nottuln.news/faktencheck/${factCheck.id}`)
                alert('Link kopiert!')
              }}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded-sm text-sm hover:bg-gray-300 transition-colors"
            >
              Link kopieren
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
