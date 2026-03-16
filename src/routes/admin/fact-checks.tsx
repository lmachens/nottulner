import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  getAllFactChecks,
  getFactCheckById,
  createFactCheck,
  updateFactCheck,
  publishFactCheck,
  getFactCheckStats,
} from '../../lib/factcheck.server'
import type { FactCheckVerdict } from '../../lib/types'

// Server Functions
const getFactChecksData = createServerFn({ method: 'GET' }).handler(async () => {
  const all = getAllFactChecks()
  const stats = getFactCheckStats()
  return { factChecks: all, stats }
})

const createFactCheckAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const claim = data.get('claim') as string
    const verdict = data.get('verdict') as FactCheckVerdict
    const explanation = data.get('explanation') as string
    const context = data.get('context') as string
    const sources = data.get('sources') as string
    const confidence = parseInt(data.get('confidence') as string) || 100

    const id = createFactCheck({
      claim,
      verdict,
      explanation,
      context: context || undefined,
      sources: sources || undefined,
      confidence,
      status: 'review',
    })

    return { success: true, id }
  }
)

const updateFactCheckAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    const verdict = data.get('verdict') as FactCheckVerdict
    const explanation = data.get('explanation') as string
    const context = data.get('context') as string
    const sources = data.get('sources') as string
    const confidence = parseInt(data.get('confidence') as string)
    const reviewer_notes = data.get('reviewer_notes') as string

    updateFactCheck(id, {
      verdict,
      explanation,
      context: context || undefined,
      sources: sources || undefined,
      confidence,
      reviewer_notes: reviewer_notes || undefined,
    })

    return { success: true }
  }
)

const publishFactCheckAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    publishFactCheck(id)
    return { success: true }
  }
)

const updateStatusAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    const status = data.get('status') as any
    updateFactCheck(id, { status })
    return { success: true }
  }
)

export const Route = createFileRoute('/admin/fact-checks')({
  component: FactChecksPage,
  loader: async () => getFactChecksData(),
})

function FactChecksPage() {
  const { factChecks, stats } = Route.useLoaderData()
  const [filter, setFilter] = useState<string>('all')
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingCheck, setEditingCheck] = useState<any | null>(null)

  const filteredChecks =
    filter === 'all' ? factChecks : factChecks.filter((fc: any) => fc.status === filter)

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

  const getVerdictIcon = (verdict: string) => {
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
        return '•'
    }
  }

  return (
    <div className="min-h-screen bg-[var(--nn-bg)] p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-serif text-3xl font-bold text-[var(--nn-ink)]">Faktenchecks</h1>
            <p className="text-sm text-[var(--nn-ink-muted)] mt-1">
              Verwaltung aller Faktenchecks und Veröffentlichungen
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-[var(--nn-green)] text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
          >
            {showAddForm ? 'Abbrechen' : '+ Neuer Faktencheck'}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          {stats.map((s: any) => (
            <div key={s.verdict} className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
              <div className={`inline-block px-3 py-1 rounded-sm border ${getVerdictColor(s.verdict)} mb-2`}>
                {getVerdictIcon(s.verdict)} {s.verdict}
              </div>
              <div className="text-2xl font-bold text-[var(--nn-green)]">{s.count}</div>
            </div>
          ))}
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-6 mb-6">
            <h2 className="font-serif text-xl font-bold text-[var(--nn-ink)] mb-4">
              Neuen Faktencheck anlegen
            </h2>
            <form action={createFactCheckAction.url} method="POST">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Behauptung *
                  </label>
                  <textarea
                    name="claim"
                    rows={2}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    placeholder="Die zu überprüfende Behauptung..."
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                      Bewertung *
                    </label>
                    <select
                      name="verdict"
                      className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                      required
                    >
                      <option value="richtig">✓ Richtig</option>
                      <option value="falsch">✗ Falsch</option>
                      <option value="teilweise-richtig">≈ Teilweise richtig</option>
                      <option value="unbelegt">? Unbelegt</option>
                      <option value="veraltet">⏱ Veraltet</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                      Konfidenz (0-100)
                    </label>
                    <input
                      type="number"
                      name="confidence"
                      min="0"
                      max="100"
                      defaultValue="100"
                      className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Erklärung *
                  </label>
                  <textarea
                    name="explanation"
                    rows={4}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    placeholder="Detaillierte Erklärung warum diese Bewertung zutrifft..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Kontext (optional)
                  </label>
                  <textarea
                    name="context"
                    rows={2}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    placeholder="Zusätzlicher Kontext oder Hintergrund..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Quellen (JSON, optional)
                  </label>
                  <textarea
                    name="sources"
                    rows={3}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm font-mono"
                    placeholder={'[{"title": "...", "url": "...", "date": "..."}]'}
                  />
                </div>

                <button
                  type="submit"
                  className="bg-[var(--nn-green)] text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
                >
                  Faktencheck anlegen
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Filter */}
        <div className="mb-4 flex gap-2">
          {['all', 'detected', 'review', 'verified', 'published', 'archived'].map((status) => (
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

        {/* Fact Checks List */}
        <div className="space-y-4">
          {filteredChecks.map((fc: any) => (
            <div
              key={fc.id}
              className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 text-sm font-bold rounded-sm border ${getVerdictColor(fc.verdict)}`}>
                    {getVerdictIcon(fc.verdict)} {fc.verdict}
                  </span>
                  <span className="text-xs text-[var(--nn-ink-muted)]">
                    ID: {fc.id} • {fc.status}
                  </span>
                  {fc.confidence && fc.confidence < 100 && (
                    <span className="text-xs text-yellow-600">Konfidenz: {fc.confidence}%</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingCheck(fc)}
                    className="text-sm text-[var(--nn-green)] hover:underline"
                  >
                    Bearbeiten
                  </button>
                  {fc.status === 'verified' && (
                    <form action={publishFactCheckAction.url} method="POST" className="inline">
                      <input type="hidden" name="id" value={fc.id} />
                      <button
                        type="submit"
                        className="text-sm text-blue-600 hover:underline font-semibold"
                      >
                        Veröffentlichen
                      </button>
                    </form>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                  BEHAUPTUNG
                </div>
                <div className="text-sm font-medium text-[var(--nn-ink)]">{fc.claim}</div>
              </div>

              <div className="mb-3">
                <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                  ERKLÄRUNG
                </div>
                <div className="text-sm text-[var(--nn-ink)]">{fc.explanation}</div>
              </div>

              {fc.context && (
                <div className="mb-3">
                  <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                    KONTEXT
                  </div>
                  <div className="text-sm text-[var(--nn-ink-muted)] italic">{fc.context}</div>
                </div>
              )}

              {fc.sources && (
                <div className="mb-3">
                  <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                    QUELLEN
                  </div>
                  <div className="text-xs font-mono bg-gray-50 p-2 rounded-sm overflow-x-auto">
                    {fc.sources}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-3 border-t border-[var(--nn-rule-light)]">
                {fc.status === 'review' && (
                  <form action={updateStatusAction.url} method="POST" className="inline">
                    <input type="hidden" name="id" value={fc.id} />
                    <input type="hidden" name="status" value="verified" />
                    <button
                      type="submit"
                      className="text-xs px-3 py-1.5 bg-blue-50 text-blue-700 rounded-sm hover:bg-blue-100 font-semibold"
                    >
                      Als verifiziert markieren
                    </button>
                  </form>
                )}

                {fc.status === 'published' && fc.published_at && (
                  <span className="text-xs text-green-700 px-3 py-1.5 bg-green-50 rounded-sm">
                    ✓ Veröffentlicht: {new Date(fc.published_at).toLocaleDateString('de-DE')}
                  </span>
                )}

                <form action={updateStatusAction.url} method="POST" className="inline">
                  <input type="hidden" name="id" value={fc.id} />
                  <input type="hidden" name="status" value="archived" />
                  <button
                    type="submit"
                    className="text-xs px-3 py-1.5 bg-gray-50 text-gray-700 rounded-sm hover:bg-gray-100"
                  >
                    Archivieren
                  </button>
                </form>
              </div>
            </div>
          ))}

          {filteredChecks.length === 0 && (
            <div className="text-center py-12 text-[var(--nn-ink-muted)]">
              <p>Keine Faktenchecks gefunden.</p>
            </div>
          )}
        </div>

        {/* Edit Modal */}
        {editingCheck && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setEditingCheck(null)}
          >
            <div
              className="bg-white rounded-sm max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-xl font-bold text-[var(--nn-ink)]">
                  Faktencheck bearbeiten
                </h2>
                <button
                  onClick={() => setEditingCheck(null)}
                  className="text-[var(--nn-ink-muted)] hover:text-[var(--nn-ink)] text-xl"
                >
                  ✕
                </button>
              </div>

              <form action={updateFactCheckAction.url} method="POST">
                <input type="hidden" name="id" value={editingCheck.id} />

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Bewertung
                      </label>
                      <select
                        name="verdict"
                        defaultValue={editingCheck.verdict}
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                        required
                      >
                        <option value="richtig">✓ Richtig</option>
                        <option value="falsch">✗ Falsch</option>
                        <option value="teilweise-richtig">≈ Teilweise richtig</option>
                        <option value="unbelegt">? Unbelegt</option>
                        <option value="veraltet">⏱ Veraltet</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Konfidenz
                      </label>
                      <input
                        type="number"
                        name="confidence"
                        min="0"
                        max="100"
                        defaultValue={editingCheck.confidence || 100}
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                      Erklärung
                    </label>
                    <textarea
                      name="explanation"
                      rows={4}
                      defaultValue={editingCheck.explanation}
                      className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                      Kontext
                    </label>
                    <textarea
                      name="context"
                      rows={2}
                      defaultValue={editingCheck.context || ''}
                      className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                      Quellen (JSON)
                    </label>
                    <textarea
                      name="sources"
                      rows={3}
                      defaultValue={editingCheck.sources || ''}
                      className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                      Reviewer-Notizen (intern)
                    </label>
                    <textarea
                      name="reviewer_notes"
                      rows={2}
                      defaultValue={editingCheck.reviewer_notes || ''}
                      className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                      placeholder="Interne Notizen für Review-Prozess..."
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[var(--nn-green)] text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
                  >
                    Änderungen speichern
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
