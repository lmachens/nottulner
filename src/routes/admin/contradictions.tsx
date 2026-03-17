import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  getAllContradictions,
  resolveContradiction,
  getUnresolvedContradictionsCount,
} from '../../lib/factcheck.server'
import { db } from '../../lib/db.server'
import type { Contradiction, ContradictionSeverity } from '../../lib/types'

interface ContradictionWithDetails extends Contradiction {
  claim1_text?: string
  claim2_text?: string
  fact_check_claim?: string
}

const getContradictionsAction = createServerFn({ method: 'GET' }).handler(
  async (resolved?: boolean) => {
    const contradictions = getAllContradictions(resolved) as Contradiction[]

    // Enrich with claim/fact-check details
    const enriched: ContradictionWithDetails[] = contradictions.map((c) => {
      const claim1 = c.claim1_id
        ? db.query<{ text: string }>('SELECT text FROM claims WHERE id = ?').get(c.claim1_id)
        : null

      const claim2 = c.claim2_id
        ? db.query<{ text: string }>('SELECT text FROM claims WHERE id = ?').get(c.claim2_id)
        : null

      const factCheck = c.fact_check_id
        ? db.query<{ claim: string }>('SELECT claim FROM fact_checks WHERE id = ?').get(c.fact_check_id)
        : null

      return {
        ...c,
        claim1_text: claim1?.text,
        claim2_text: claim2?.text,
        fact_check_claim: factCheck?.claim,
      }
    })

    return enriched
  }
)

const resolveAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = Number(data.get('id'))
    const resolution_notes = data.get('resolution_notes') as string

    resolveContradiction(id, resolution_notes)
    return { success: true }
  }
)

export const Route = createFileRoute('/admin/contradictions')({
  component: ContradictionsAdminPage,
  loader: async () => {
    const contradictions = await getContradictionsAction()
    return { contradictions }
  },
})

function ContradictionsAdminPage() {
  const { contradictions: initialContradictions } = Route.useLoaderData()
  const [filter, setFilter] = useState<'all' | 'unresolved' | 'resolved'>('unresolved')
  const [selectedContradiction, setSelectedContradiction] =
    useState<ContradictionWithDetails | null>(null)

  const filteredContradictions =
    filter === 'all'
      ? initialContradictions
      : initialContradictions.filter((c) =>
          filter === 'resolved' ? c.resolved : !c.resolved
        )

  const stats = {
    total: initialContradictions.length,
    unresolved: initialContradictions.filter((c) => !c.resolved).length,
    resolved: initialContradictions.filter((c) => c.resolved).length,
    critical: initialContradictions.filter((c) => c.severity === 'critical' && !c.resolved).length,
    high: initialContradictions.filter((c) => c.severity === 'high' && !c.resolved).length,
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800 border-red-300'
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-300'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-300'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'Kritisch'
      case 'high':
        return 'Hoch'
      case 'medium':
        return 'Mittel'
      case 'low':
        return 'Niedrig'
      default:
        return severity
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '🚨'
      case 'high':
        return '⚠️'
      case 'medium':
        return '⚡'
      case 'low':
        return 'ℹ️'
      default:
        return ''
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-3xl font-bold text-[var(--nn-ink)]">Widersprüche</h1>
      </div>

      <p className="text-[var(--nn-ink-muted)] mb-6">
        Automatisch erkannte Widersprüche zwischen Claims und verifizierten Fakten.
      </p>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-gray-50 border border-[var(--nn-rule)] rounded-sm p-4">
          <div className="text-2xl font-bold text-[var(--nn-ink)]">{stats.total}</div>
          <div className="text-xs text-[var(--nn-ink-muted)]">Gesamt</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-yellow-800">{stats.unresolved}</div>
          <div className="text-xs text-yellow-700">Offen</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-green-800">{stats.resolved}</div>
          <div className="text-xs text-green-700">Gelöst</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-red-800">{stats.critical}</div>
          <div className="text-xs text-red-700">Kritisch (offen)</div>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-orange-800">{stats.high}</div>
          <div className="text-xs text-orange-700">Hoch (offen)</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors ${
            filter === 'all'
              ? 'bg-[var(--nn-green)] text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Alle ({stats.total})
        </button>
        <button
          onClick={() => setFilter('unresolved')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors ${
            filter === 'unresolved'
              ? 'bg-yellow-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Offen ({stats.unresolved})
        </button>
        <button
          onClick={() => setFilter('resolved')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors ${
            filter === 'resolved'
              ? 'bg-green-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Gelöst ({stats.resolved})
        </button>
      </div>

      {/* Contradictions list */}
      {filteredContradictions.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 border border-[var(--nn-rule)] rounded-sm">
          <p className="text-[var(--nn-ink-muted)]">
            {filter === 'unresolved' && stats.unresolved === 0
              ? '🎉 Keine offenen Widersprüche!'
              : 'Keine Widersprüche gefunden.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredContradictions.map((contradiction) => {
            const detectedDate = contradiction.detected_at
              ? new Date(contradiction.detected_at).toLocaleDateString('de-DE', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : null

            const resolvedDate = contradiction.resolved_at
              ? new Date(contradiction.resolved_at).toLocaleDateString('de-DE', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })
              : null

            return (
              <div
                key={contradiction.id}
                className={`bg-white border rounded-sm p-4 ${
                  contradiction.resolved ? 'border-[var(--nn-rule)] opacity-75' : 'border-orange-300'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-sm text-xs font-semibold border ${getSeverityColor(contradiction.severity)}`}
                    >
                      <span>{getSeverityIcon(contradiction.severity)}</span>
                      {getSeverityLabel(contradiction.severity)}
                    </span>
                    {contradiction.resolved && (
                      <span className="inline-block px-2 py-1 rounded-sm text-xs font-semibold bg-green-100 text-green-800">
                        ✓ Gelöst
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--nn-ink-muted)]">{detectedDate}</div>
                </div>

                <div className="mb-4">
                  <h3 className="font-semibold text-[var(--nn-ink)] mb-2">Beschreibung</h3>
                  <p className="text-sm text-[var(--nn-ink-muted)]">{contradiction.description}</p>
                </div>

                {/* Claims involved */}
                {(contradiction.claim1_text || contradiction.claim2_text) && (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-2">
                      Betroffene Claims:
                    </h4>
                    {contradiction.claim1_text && (
                      <div className="bg-gray-50 border border-[var(--nn-rule)] rounded-sm p-3 mb-2">
                        <div className="text-xs text-[var(--nn-ink-muted)] mb-1">
                          Claim #{contradiction.claim1_id}:
                        </div>
                        <div className="text-sm text-[var(--nn-ink)]">
                          "{contradiction.claim1_text}"
                        </div>
                      </div>
                    )}
                    {contradiction.claim2_text && (
                      <div className="bg-gray-50 border border-[var(--nn-rule)] rounded-sm p-3 mb-2">
                        <div className="text-xs text-[var(--nn-ink-muted)] mb-1">
                          Claim #{contradiction.claim2_id}:
                        </div>
                        <div className="text-sm text-[var(--nn-ink)]">
                          "{contradiction.claim2_text}"
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Fact-check involved */}
                {contradiction.fact_check_claim && (
                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-2">
                      Faktencheck:
                    </h4>
                    <div className="bg-blue-50 border border-blue-200 rounded-sm p-3">
                      <div className="text-xs text-blue-700 mb-1">
                        Faktencheck #{contradiction.fact_check_id}:
                      </div>
                      <div className="text-sm text-blue-900">
                        "{contradiction.fact_check_claim}"
                      </div>
                    </div>
                  </div>
                )}

                {/* Resolution */}
                {contradiction.resolved && contradiction.resolution_notes && (
                  <div className="bg-green-50 border border-green-200 rounded-sm p-3 mb-4">
                    <div className="text-xs font-semibold text-green-800 mb-1">
                      Lösung ({resolvedDate}):
                    </div>
                    <div className="text-sm text-green-700">{contradiction.resolution_notes}</div>
                  </div>
                )}

                {/* Actions */}
                {!contradiction.resolved && (
                  <div className="flex gap-2 pt-4 border-t border-[var(--nn-rule)]">
                    <button
                      onClick={() => setSelectedContradiction(contradiction)}
                      className="px-3 py-1.5 bg-[var(--nn-green)] text-white rounded-sm text-sm hover:bg-[var(--nn-green-light)] transition-colors"
                    >
                      Als gelöst markieren
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Resolve Modal */}
      {selectedContradiction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-sm max-w-md w-full p-6">
            <h3 className="font-serif text-xl font-bold text-[var(--nn-ink)] mb-4">
              Widerspruch lösen
            </h3>
            <form action={resolveAction.url} method="POST">
              <input type="hidden" name="id" value={selectedContradiction.id} />

              <div className="bg-gray-50 border border-[var(--nn-rule)] rounded-sm p-3 mb-4">
                <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                  Beschreibung:
                </div>
                <div className="text-sm text-[var(--nn-ink)]">
                  {selectedContradiction.description}
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-2">
                  Lösungsnotiz *
                </label>
                <textarea
                  name="resolution_notes"
                  rows={4}
                  required
                  className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)]"
                  placeholder="Wie wurde dieser Widerspruch gelöst?"
                />
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedContradiction(null)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-sm text-sm hover:bg-gray-300 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[var(--nn-green)] text-white rounded-sm text-sm hover:bg-[var(--nn-green-light)] transition-colors"
                  onClick={() => setSelectedContradiction(null)}
                >
                  Als gelöst markieren
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
