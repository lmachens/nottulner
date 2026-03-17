import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  getAllClaims,
  updateClaim,
  getDetectedClaimsCount,
  createFactCheck,
  createFactCheckFromClaim,
} from '../../lib/factcheck.server'
import { checkForContradictions } from '../../lib/claim-detector.server'

// Server Functions
const getClaimsData = createServerFn({ method: 'GET' }).handler(async () => {
  const all = getAllClaims()
  const detectedCount = getDetectedClaimsCount()
  return { claims: all, detectedCount }
})

const updateClaimAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    const status = data.get('status') as string
    const priority = data.get('priority') ? parseInt(data.get('priority') as string) : undefined

    updateClaim(id, { status, priority })
    return { success: true }
  }
)

const createFactCheckFromClaim = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const claimId = parseInt(data.get('claimId') as string)
    const claimText = data.get('claimText') as string
    const verdict = data.get('verdict') as any
    const explanation = data.get('explanation') as string

    const factCheckId = createFactCheck({
      claim: claimText,
      verdict,
      explanation,
      status: 'review',
    })

    updateClaim(claimId, { status: 'fact_checked', assigned_fact_check_id: factCheckId })

    return { success: true, factCheckId }
  }
)

const checkContradictionsAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    const text = data.get('text') as string

    await checkForContradictions(id, text)
    return { success: true }
  }
)

const autoResearchFactCheckAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const claimId = parseInt(data.get('claimId') as string)

    try {
      const factCheckId = await createFactCheckFromClaim(claimId)
      return { success: true, factCheckId }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }
)

export const Route = createFileRoute('/admin/claims')({
  component: ClaimsPage,
  loader: async () => getClaimsData(),
})

function ClaimsPage() {
  const { claims, detectedCount } = Route.useLoaderData()
  const [filter, setFilter] = useState<string>('all')
  const [selectedClaim, setSelectedClaim] = useState<any | null>(null)

  const filteredClaims = filter === 'all' ? claims : claims.filter((c: any) => c.status === filter)

  const getClaimTypeColor = (type: string) => {
    switch (type) {
      case 'number':
        return 'bg-blue-100 text-blue-800'
      case 'fact':
        return 'bg-green-100 text-green-800'
      case 'quote':
        return 'bg-purple-100 text-purple-800'
      case 'prediction':
        return 'bg-yellow-100 text-yellow-800'
      case 'opinion':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPriorityColor = (priority: number) => {
    if (priority >= 4) return 'text-red-600'
    if (priority >= 3) return 'text-orange-600'
    return 'text-gray-600'
  }

  return (
    <div className="min-h-screen bg-[var(--nn-bg)] p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-serif text-3xl font-bold text-[var(--nn-ink)]">
            Claims-Verwaltung
          </h1>
          <p className="text-sm text-[var(--nn-ink-muted)] mt-1">
            Automatisch erkannte Behauptungen aus Artikeln
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
            <div className="text-2xl font-bold text-[var(--nn-green)]">{detectedCount}</div>
            <div className="text-sm text-[var(--nn-ink-muted)]">Neu erkannt</div>
          </div>
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
            <div className="text-2xl font-bold text-[var(--nn-green)]">
              {claims.filter((c: any) => c.status === 'assigned').length}
            </div>
            <div className="text-sm text-[var(--nn-ink-muted)]">Zugewiesen</div>
          </div>
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
            <div className="text-2xl font-bold text-[var(--nn-green)]">
              {claims.filter((c: any) => c.status === 'fact_checked').length}
            </div>
            <div className="text-sm text-[var(--nn-ink-muted)]">Geprüft</div>
          </div>
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
            <div className="text-2xl font-bold text-gray-400">
              {claims.filter((c: any) => c.status === 'dismissed').length}
            </div>
            <div className="text-sm text-[var(--nn-ink-muted)]">Abgelehnt</div>
          </div>
        </div>

        {/* Filter */}
        <div className="mb-4 flex gap-2">
          {['all', 'detected', 'assigned', 'fact_checked', 'dismissed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-3 py-1.5 text-sm rounded-sm transition-colors ${
                filter === status
                  ? 'bg-[var(--nn-green)] text-white'
                  : 'bg-white border border-[var(--nn-rule)] text-[var(--nn-ink)] hover:bg-gray-50'
              }`}
            >
              {status === 'all' ? 'Alle' : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {/* Claims List */}
        <div className="space-y-3">
          {filteredClaims.map((claim: any) => (
            <div
              key={claim.id}
              className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {claim.claim_type && (
                    <span
                      className={`px-2 py-0.5 text-xs font-semibold rounded-sm ${getClaimTypeColor(
                        claim.claim_type
                      )}`}
                    >
                      {claim.claim_type}
                    </span>
                  )}
                  <span className={`text-xs font-bold ${getPriorityColor(claim.priority)}`}>
                    P{claim.priority}
                  </span>
                  <span className="text-xs text-[var(--nn-ink-muted)]">
                    ID: {claim.id} • {new Date(claim.detected_at).toLocaleDateString('de-DE')}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedClaim(claim)}
                    className="text-sm text-[var(--nn-green)] hover:underline"
                  >
                    Details
                  </button>
                  {claim.source_article_id && (
                    <Link
                      to="/admin/review/$id"
                      params={{ id: claim.source_article_id.toString() }}
                      className="text-sm text-blue-600 hover:underline"
                    >
                      Artikel
                    </Link>
                  )}
                </div>
              </div>

              <p className="text-sm text-[var(--nn-ink)] font-medium mb-2">{claim.text}</p>

              {claim.context && (
                <p className="text-xs text-[var(--nn-ink-muted)] italic mb-3">
                  Kontext: {claim.context}
                </p>
              )}

              <div className="flex gap-2">
                <form action={updateClaimAction.url} method="POST" className="inline">
                  <input type="hidden" name="id" value={claim.id} />
                  <input type="hidden" name="status" value="assigned" />
                  <button
                    type="submit"
                    className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded-sm hover:bg-blue-100"
                    disabled={claim.status !== 'detected'}
                  >
                    Zuweisen
                  </button>
                </form>

                <form action={autoResearchFactCheckAction.url} method="POST" className="inline">
                  <input type="hidden" name="claimId" value={claim.id} />
                  <button
                    type="submit"
                    className="text-xs px-2 py-1 bg-green-50 text-green-700 rounded-sm hover:bg-green-100 font-semibold"
                    disabled={claim.status === 'fact_checked' || claim.status === 'dismissed'}
                    title="Automatische Recherche via Claude Code (10 Min)"
                  >
                    🔍 Recherchieren
                  </button>
                </form>

                <form action={checkContradictionsAction.url} method="POST" className="inline">
                  <input type="hidden" name="id" value={claim.id} />
                  <input type="hidden" name="text" value={claim.text} />
                  <button
                    type="submit"
                    className="text-xs px-2 py-1 bg-yellow-50 text-yellow-700 rounded-sm hover:bg-yellow-100"
                  >
                    Widersprüche prüfen
                  </button>
                </form>

                <form action={updateClaimAction.url} method="POST" className="inline">
                  <input type="hidden" name="id" value={claim.id} />
                  <input type="hidden" name="status" value="dismissed" />
                  <button
                    type="submit"
                    className="text-xs px-2 py-1 bg-gray-50 text-gray-700 rounded-sm hover:bg-gray-100"
                  >
                    Ablehnen
                  </button>
                </form>
              </div>
            </div>
          ))}

          {filteredClaims.length === 0 && (
            <div className="text-center py-12 text-[var(--nn-ink-muted)]">
              <p>Keine Claims gefunden.</p>
            </div>
          )}
        </div>

        {/* Detail Modal */}
        {selectedClaim && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedClaim(null)}
          >
            <div
              className="bg-white rounded-sm max-w-2xl w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-xl font-bold text-[var(--nn-ink)]">
                  Claim-Details
                </h2>
                <button
                  onClick={() => setSelectedClaim(null)}
                  className="text-[var(--nn-ink-muted)] hover:text-[var(--nn-ink)]"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                    Behauptung
                  </div>
                  <div className="text-sm text-[var(--nn-ink)]">{selectedClaim.text}</div>
                </div>

                {selectedClaim.context && (
                  <div>
                    <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                      Kontext
                    </div>
                    <div className="text-sm text-[var(--nn-ink)]">{selectedClaim.context}</div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                      Typ
                    </div>
                    <div className="text-sm text-[var(--nn-ink)]">
                      {selectedClaim.claim_type || 'Unbekannt'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                      Priorität
                    </div>
                    <div className="text-sm text-[var(--nn-ink)]">
                      {selectedClaim.priority} / 5
                    </div>
                  </div>
                </div>

                {selectedClaim.keywords && (
                  <div>
                    <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                      Keywords
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {JSON.parse(selectedClaim.keywords).map((kw: string, i: number) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded-sm"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-[var(--nn-rule-light)]">
                  <form action={createFactCheckFromClaim.url} method="POST">
                    <input type="hidden" name="claimId" value={selectedClaim.id} />
                    <input type="hidden" name="claimText" value={selectedClaim.text} />

                    <div className="mb-3">
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Bewertung
                      </label>
                      <select
                        name="verdict"
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                        required
                      >
                        <option value="richtig">Richtig</option>
                        <option value="falsch">Falsch</option>
                        <option value="teilweise-richtig">Teilweise richtig</option>
                        <option value="unbelegt">Unbelegt</option>
                        <option value="veraltet">Veraltet</option>
                      </select>
                    </div>

                    <div className="mb-3">
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Erklärung
                      </label>
                      <textarea
                        name="explanation"
                        rows={4}
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                        placeholder="Warum ist diese Behauptung richtig/falsch?"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-[var(--nn-green)] text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
                    >
                      Faktencheck erstellen
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
