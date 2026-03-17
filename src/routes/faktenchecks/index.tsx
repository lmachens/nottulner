import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getAllFactChecks } from '../../lib/factcheck.server'
import type { FactCheck } from '../../lib/types'

const getPublishedFactChecks = createServerFn({ method: 'GET' }).handler(async () => {
  const factChecks = getAllFactChecks('published') as FactCheck[]
  return factChecks
})

export const Route = createFileRoute('/faktenchecks/')({
  component: FactChecksPage,
  loader: async () => {
    const factChecks = await getPublishedFactChecks()
    return { factChecks }
  },
})

function FactChecksPage() {
  const { factChecks } = Route.useLoaderData()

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

  const verdictStats = factChecks.reduce(
    (acc, fc) => {
      acc[fc.verdict] = (acc[fc.verdict] || 0) + 1
      return acc
    },
    {} as Record<string, number>
  )

  return (
    <main className="page-container py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-serif text-4xl font-bold text-[var(--nn-green)] mb-4">
          Faktenchecks
        </h1>

        <p className="text-lg text-[var(--nn-ink)] mb-8">
          Behauptungen über Nottuln auf dem Prüfstand. Wir überprüfen Fakten aus lokalen
          Medien, Sozialen Netzwerken und Leserbriefen.
        </p>

        {/* Stats overview */}
        <div className="bg-gray-50 border border-[var(--nn-rule)] rounded-sm p-6 mb-8">
          <h2 className="font-semibold text-[var(--nn-ink)] mb-4">Übersicht</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {Object.entries(verdictStats).map(([verdict, count]) => (
              <div key={verdict} className="text-center">
                <div
                  className={`inline-flex items-center justify-center w-12 h-12 rounded-full text-2xl mb-2 ${getVerdictColor(verdict)}`}
                >
                  {getVerdictEmoji(verdict)}
                </div>
                <div className="text-2xl font-bold text-[var(--nn-ink)]">{count}</div>
                <div className="text-xs text-[var(--nn-ink-muted)]">{getVerdictLabel(verdict)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Call to action */}
        <div className="bg-blue-50 border border-blue-200 rounded-sm p-6 mb-8">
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

        {/* Fact checks list */}
        {factChecks.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[var(--nn-ink-muted)]">Noch keine Faktenchecks veröffentlicht.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {factChecks.map((fc) => {
              const sources = fc.sources ? JSON.parse(fc.sources) : []
              const publishedDate = fc.published_at
                ? new Date(fc.published_at).toLocaleDateString('de-DE', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : null

              return (
                <article
                  key={fc.id}
                  className="bg-white border border-[var(--nn-rule)] rounded-sm overflow-hidden hover:shadow-lg transition-shadow"
                >
                  <Link
                    to={`/faktencheck/${fc.id}`}
                    className="block p-6 no-underline hover:bg-gray-50 transition-colors"
                  >
                    {/* Verdict badge */}
                    <div className="mb-4">
                      <span
                        className={`inline-flex items-center gap-2 px-3 py-1 rounded-sm text-sm font-semibold border ${getVerdictColor(fc.verdict)}`}
                      >
                        <span className="text-lg">{getVerdictEmoji(fc.verdict)}</span>
                        {getVerdictLabel(fc.verdict)}
                      </span>
                    </div>

                    {/* Claim */}
                    <h2 className="font-serif text-2xl font-bold text-[var(--nn-ink)] mb-3">
                      "{fc.claim}"
                    </h2>

                    {/* Explanation preview */}
                    <p className="text-[var(--nn-ink-muted)] mb-4 line-clamp-3">
                      {fc.explanation}
                    </p>

                    {/* Metadata */}
                    <div className="flex items-center gap-4 text-xs text-[var(--nn-ink-muted)]">
                      {publishedDate && <span>Veröffentlicht: {publishedDate}</span>}
                      {fc.confidence !== undefined && fc.confidence < 100 && (
                        <span>Sicherheit: {fc.confidence}%</span>
                      )}
                      {sources.length > 0 && <span>{sources.length} Quellen</span>}
                    </div>
                  </Link>
                </article>
              )
            })}
          </div>
        )}

        {/* FAQ */}
        <div className="mt-12 border-t border-[var(--nn-rule)] pt-8">
          <h2 className="font-serif text-2xl font-bold text-[var(--nn-ink)] mb-4">
            Häufige Fragen
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-[var(--nn-ink)] mb-2">
                Wie werden Faktenchecks erstellt?
              </h3>
              <p className="text-sm text-[var(--nn-ink-muted)]">
                Wir analysieren Behauptungen aus lokalen Medien, Sozialen Netzwerken und
                Leserbriefen. Jeder Faktencheck wird anhand von offiziellen Quellen,
                Dokumenten und Expertenaussagen überprüft.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[var(--nn-ink)] mb-2">
                Was bedeuten die verschiedenen Bewertungen?
              </h3>
              <p className="text-sm text-[var(--nn-ink-muted)] mb-2">
                <strong>Richtig:</strong> Die Behauptung stimmt mit den Fakten überein.
                <br />
                <strong>Falsch:</strong> Die Behauptung ist nachweislich falsch.
                <br />
                <strong>Teilweise richtig:</strong> Die Behauptung enthält wahre und falsche
                Elemente.
                <br />
                <strong>Unbelegt:</strong> Es gibt keine ausreichenden Belege für die Behauptung.
                <br />
                <strong>Veraltet:</strong> Die Behauptung war einmal richtig, ist aber nicht mehr
                aktuell.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[var(--nn-ink)] mb-2">
                Kann ich eine Behauptung zur Prüfung einreichen?
              </h3>
              <p className="text-sm text-[var(--nn-ink-muted)]">
                Ja! Nutzen Sie unser{' '}
                <Link to="/faktencheck-anfrage" className="text-[var(--nn-green)] hover:underline">
                  Einreichungsformular
                </Link>{' '}
                um Behauptungen über Nottuln zur Überprüfung vorzuschlagen.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
