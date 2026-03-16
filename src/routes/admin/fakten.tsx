import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  getAllActiveFacts,
  getFactStats,
  addFact,
  updateFact,
  deactivateFact,
  activateFact,
} from '../../lib/facts.server'
import { validateFactInput, sanitizeText } from '../../lib/validation'
import type { VerifiedFact } from '../../lib/types'

// Server Functions
const getFactsData = createServerFn({ method: 'GET' }).handler(async () => {
  const facts = getAllActiveFacts()
  const stats = getFactStats()
  return { facts, stats }
})

const addFactAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const topic = sanitizeText(data.get('topic') as string, 50)
    const keywordsRaw = sanitizeText(data.get('keywords') as string, 500)
    const keywords = keywordsRaw.split(',').map((k) => k.trim()).filter((k) => k.length > 0)
    const fact = sanitizeText(data.get('fact') as string, 2000)
    const source = sanitizeText(data.get('source') as string, 500)
    const verified_date = data.get('verified_date') as string

    // Validate input
    const validation = validateFactInput({ topic, keywords: keywordsRaw, fact, source, verified_date })
    if (!validation.valid) {
      return { success: false, errors: validation.errors }
    }

    const id = addFact({ topic, keywords, fact, source, verified_date })
    return { success: true, id }
  },
)

const updateFactAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    const topic = sanitizeText(data.get('topic') as string, 50)
    const keywordsRaw = sanitizeText(data.get('keywords') as string, 500)
    const keywords = keywordsRaw.split(',').map((k) => k.trim()).filter((k) => k.length > 0)
    const fact = sanitizeText(data.get('fact') as string, 2000)
    const source = sanitizeText(data.get('source') as string, 500)
    const verified_date = data.get('verified_date') as string

    // Validate input
    const validation = validateFactInput({ topic, keywords: keywordsRaw, fact, source, verified_date })
    if (!validation.valid) {
      return { success: false, errors: validation.errors }
    }

    updateFact(id, { topic, keywords, fact, source, verified_date })
    return { success: true }
  },
)

const toggleFactAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    const active = data.get('active') === 'true'

    if (active) {
      deactivateFact(id)
    } else {
      activateFact(id)
    }

    return { success: true }
  },
)

export const Route = createFileRoute('/admin/fakten')({
  component: FaktenPage,
  loader: async () => getFactsData(),
})

function FaktenPage() {
  const { facts, stats } = Route.useLoaderData()
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingFact, setEditingFact] = useState<VerifiedFact | null>(null)
  const [filterTopic, setFilterTopic] = useState<string>('all')

  const filteredFacts = filterTopic === 'all' ? facts : facts.filter((f) => f.topic === filterTopic)

  return (
    <div className="min-h-screen bg-[var(--nn-bg)] p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-serif text-3xl font-bold text-[var(--nn-ink)]">
              Verifizierte Fakten
            </h1>
            <p className="text-sm text-[var(--nn-ink-muted)] mt-1">
              Fakten-Datenbank für Kontext-Anreicherung
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-[var(--nn-green)] text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
          >
            {showAddForm ? 'Abbrechen' : '+ Neuer Fakt'}
          </button>
        </div>

        {/* Stats */}
        <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4 mb-6">
          <h2 className="text-sm font-semibold text-[var(--nn-ink)] mb-2">Statistik</h2>
          <div className="flex gap-4 flex-wrap">
            {stats.map((s) => (
              <div key={s.topic} className="text-sm">
                <span className="font-medium text-[var(--nn-green)]">{s.topic}</span>:{' '}
                <span className="text-[var(--nn-ink-muted)]">{s.count}</span>
              </div>
            ))}
            <div className="text-sm">
              <span className="font-medium text-[var(--nn-green)]">Gesamt</span>:{' '}
              <span className="text-[var(--nn-ink-muted)]">{facts.length}</span>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="mb-4">
          <label className="text-sm font-semibold text-[var(--nn-ink)] mr-2">Filter:</label>
          <select
            value={filterTopic}
            onChange={(e) => setFilterTopic(e.target.value)}
            className="px-3 py-1.5 border border-[var(--nn-rule)] rounded-sm text-sm"
          >
            <option value="all">Alle Themen</option>
            {stats.map((s) => (
              <option key={s.topic} value={s.topic}>
                {s.topic} ({s.count})
              </option>
            ))}
          </select>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-[var(--nn-ink)] mb-4">Neuen Fakt anlegen</h2>
            <form action={addFactAction.url} method="POST">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Thema
                  </label>
                  <input
                    type="text"
                    name="topic"
                    placeholder="z.B. windkraft, nottuln, nrw"
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Keywords (kommagetrennt)
                  </label>
                  <input
                    type="text"
                    name="keywords"
                    placeholder="z.B. windkraft, windrad, windenergie"
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                  <p className="text-xs text-[var(--nn-ink-muted)] mt-1">
                    Diese Keywords triggern den Fakt bei Artikel-Erstellung
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Fakt
                  </label>
                  <textarea
                    name="fact"
                    rows={4}
                    placeholder="Der verifizierte Fakt..."
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Quelle
                  </label>
                  <input
                    type="text"
                    name="source"
                    placeholder="z.B. Gemeinde Nottuln, Baugesetzbuch §35, WN 2024-03-15"
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Verifiziert am
                  </label>
                  <input
                    type="date"
                    name="verified_date"
                    className="px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="bg-[var(--nn-green)] text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
                >
                  Fakt speichern
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Form */}
        {editingFact && (
          <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[var(--nn-ink)]">Fakt bearbeiten</h2>
              <button
                onClick={() => setEditingFact(null)}
                className="text-sm text-[var(--nn-ink-muted)] hover:text-[var(--nn-ink)]"
              >
                Abbrechen
              </button>
            </div>
            <form action={updateFactAction.url} method="POST">
              <input type="hidden" name="id" value={editingFact.id} />
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Thema
                  </label>
                  <input
                    type="text"
                    name="topic"
                    defaultValue={editingFact.topic}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Keywords (kommagetrennt)
                  </label>
                  <input
                    type="text"
                    name="keywords"
                    defaultValue={editingFact.keywords.join(', ')}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Fakt
                  </label>
                  <textarea
                    name="fact"
                    rows={4}
                    defaultValue={editingFact.fact}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Quelle
                  </label>
                  <input
                    type="text"
                    name="source"
                    defaultValue={editingFact.source}
                    className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                    Verifiziert am
                  </label>
                  <input
                    type="date"
                    name="verified_date"
                    defaultValue={editingFact.verified_date}
                    className="px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="bg-[var(--nn-green)] text-white px-4 py-2 rounded-sm text-sm font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
                >
                  Änderungen speichern
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Facts List */}
        <div className="space-y-4">
          {filteredFacts.map((fact) => (
            <div
              key={fact.id}
              className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="inline-block px-2 py-0.5 bg-[var(--nn-green)] text-white text-xs font-semibold rounded-sm">
                    {fact.topic}
                  </span>
                  <span className="text-xs text-[var(--nn-ink-muted)]">
                    ID: {fact.id} • {fact.verified_date}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingFact(fact)}
                    className="text-sm text-[var(--nn-green)] hover:underline"
                  >
                    Bearbeiten
                  </button>
                  <form action={toggleFactAction.url} method="POST" className="inline">
                    <input type="hidden" name="id" value={fact.id} />
                    <input type="hidden" name="active" value={fact.active ? 'true' : 'false'} />
                    <button
                      type="submit"
                      className="text-sm text-[var(--nn-ink-muted)] hover:text-red-600"
                    >
                      {fact.active ? 'Deaktivieren' : 'Aktivieren'}
                    </button>
                  </form>
                </div>
              </div>

              <p className="text-sm text-[var(--nn-ink)] mb-2">{fact.fact}</p>

              <div className="text-xs text-[var(--nn-ink-muted)]">
                <p className="mb-1">
                  <strong>Keywords:</strong> {fact.keywords.join(', ')}
                </p>
                <p>
                  <strong>Quelle:</strong> {fact.source}
                </p>
              </div>
            </div>
          ))}

          {filteredFacts.length === 0 && (
            <div className="text-center py-12 text-[var(--nn-ink-muted)]">
              <p>Keine Fakten gefunden.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
