import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  getAllPersons,
  getPersonStats,
  updatePerson,
  deletePerson,
  getMentionsForPerson,
} from '../../lib/persons.server'
import type { PersonWithMentions } from '../../lib/types'

// Server Functions
const getPersonsData = createServerFn({ method: 'GET' }).handler(async () => {
  const persons = getAllPersons()
  const stats = getPersonStats()
  return { persons, stats }
})

const updatePersonAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    const name = (data.get('name') as string)?.trim()
    const role = (data.get('role') as string)?.trim() || undefined
    const party = (data.get('party') as string)?.trim() || undefined
    const organization = (data.get('organization') as string)?.trim() || undefined
    const notes = (data.get('notes') as string)?.trim() || undefined

    if (!name) {
      return { success: false, error: 'Name ist erforderlich' }
    }

    updatePerson(id, { name, role, party, organization, notes })
    return { success: true }
  }
)

const deletePersonAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = parseInt(data.get('id') as string)
    deletePerson(id)
    return { success: true }
  }
)

const getPersonMentions = createServerFn({ method: 'GET' }).handler(
  async ({ personId }: { personId: number }) => {
    return getMentionsForPerson(personId, 20)
  }
)

export const Route = createFileRoute('/admin/personen')({
  component: PersonenPage,
  loader: async () => getPersonsData(),
})

function PersonenPage() {
  const { persons, stats } = Route.useLoaderData()
  const [editingPerson, setEditingPerson] = useState<PersonWithMentions | null>(null)
  const [viewingPerson, setViewingPerson] = useState<PersonWithMentions | null>(null)
  const [filterRole, setFilterRole] = useState<string>('all')
  const [filterParty, setFilterParty] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Filter persons
  let filteredPersons = persons
  if (filterRole !== 'all') {
    filteredPersons = filteredPersons.filter((p) => p.role === filterRole)
  }
  if (filterParty !== 'all') {
    filteredPersons = filteredPersons.filter((p) => p.party === filterParty)
  }
  if (searchQuery) {
    const query = searchQuery.toLowerCase()
    filteredPersons = filteredPersons.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.role?.toLowerCase().includes(query) ||
        p.organization?.toLowerCase().includes(query)
    )
  }

  return (
    <div className="min-h-screen bg-[var(--nn-bg)] p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-serif text-3xl font-bold text-[var(--nn-ink)]">Personen</h1>
          <p className="text-sm text-[var(--nn-ink-muted)] mt-1">
            Alle erwähnten Personen und Akteure
          </p>
        </div>

        {/* Stats */}
        <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4 mb-6">
          <h2 className="text-sm font-semibold text-[var(--nn-ink)] mb-3">Statistik</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Gesamt</p>
              <p className="text-2xl font-bold text-[var(--nn-green)]">{stats.total}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Nach Rolle</p>
              <div className="space-y-0.5">
                {stats.byRole.slice(0, 3).map((r) => (
                  <div key={r.role} className="text-xs">
                    <span className="font-medium">{r.role || '(keine)'}</span>:{' '}
                    <span className="text-[var(--nn-ink-muted)]">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Nach Partei</p>
              <div className="space-y-0.5">
                {stats.byParty.slice(0, 3).map((p) => (
                  <div key={p.party} className="text-xs">
                    <span className="font-medium">{p.party || '(keine)'}</span>:{' '}
                    <span className="text-[var(--nn-ink-muted)]">{p.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--nn-ink)] mb-1">
                Suche
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name, Rolle, Organisation..."
                className="w-full px-3 py-1.5 border border-[var(--nn-rule)] rounded-sm text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--nn-ink)] mb-1">
                Rolle
              </label>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="w-full px-3 py-1.5 border border-[var(--nn-rule)] rounded-sm text-sm"
              >
                <option value="all">Alle Rollen</option>
                {stats.byRole.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.role || '(keine)'} ({r.count})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--nn-ink)] mb-1">
                Partei
              </label>
              <select
                value={filterParty}
                onChange={(e) => setFilterParty(e.target.value)}
                className="w-full px-3 py-1.5 border border-[var(--nn-rule)] rounded-sm text-sm"
              >
                <option value="all">Alle Parteien</option>
                {stats.byParty.map((p) => (
                  <option key={p.party} value={p.party}>
                    {p.party || '(keine)'} ({p.count})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Edit Form Modal */}
        {editingPerson && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-sm max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-[var(--nn-ink)]">
                    Person bearbeiten
                  </h2>
                  <button
                    onClick={() => setEditingPerson(null)}
                    className="text-sm text-[var(--nn-ink-muted)] hover:text-[var(--nn-ink)]"
                  >
                    Abbrechen
                  </button>
                </div>
                <form action={updatePersonAction.url} method="POST" onSubmit={() => setEditingPerson(null)}>
                  <input type="hidden" name="id" value={editingPerson.id} />
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Name *
                      </label>
                      <input
                        type="text"
                        name="name"
                        defaultValue={editingPerson.name}
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Rolle
                      </label>
                      <input
                        type="text"
                        name="role"
                        defaultValue={editingPerson.role || ''}
                        placeholder="z.B. Bürgermeister, Fraktionsvorsitzende"
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Partei
                      </label>
                      <input
                        type="text"
                        name="party"
                        defaultValue={editingPerson.party || ''}
                        placeholder="z.B. CDU, SPD, Grüne, UBG"
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Organisation
                      </label>
                      <input
                        type="text"
                        name="organization"
                        defaultValue={editingPerson.organization || ''}
                        placeholder="z.B. Gemeinde Nottuln, GW Nottuln"
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-1">
                        Notizen
                      </label>
                      <textarea
                        name="notes"
                        defaultValue={editingPerson.notes || ''}
                        rows={3}
                        placeholder="Interne Notizen..."
                        className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm"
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
            </div>
          </div>
        )}

        {/* Person Detail Modal */}
        {viewingPerson && (
          <PersonDetailModal person={viewingPerson} onClose={() => setViewingPerson(null)} />
        )}

        {/* Persons List */}
        <div className="space-y-3">
          {filteredPersons.map((person) => (
            <div
              key={person.id}
              className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4 hover:border-[var(--nn-green)] transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-[var(--nn-ink)]">{person.name}</h3>
                    {person.party && (
                      <span className="inline-block px-2 py-0.5 bg-[var(--nn-green)] text-white text-xs font-semibold rounded-sm">
                        {person.party}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-[var(--nn-ink-muted)] space-y-0.5">
                    {person.role && <p>Rolle: {person.role}</p>}
                    {person.organization && <p>Organisation: {person.organization}</p>}
                    <p>
                      <span className="font-medium text-[var(--nn-green)]">
                        {person.mention_count}
                      </span>{' '}
                      Erwähnungen • Zuletzt: {new Date(person.last_mentioned).toLocaleDateString('de-DE')}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setViewingPerson(person)}
                    className="text-sm text-[var(--nn-green)] hover:underline"
                  >
                    Details
                  </button>
                  <button
                    onClick={() => setEditingPerson(person)}
                    className="text-sm text-[var(--nn-green)] hover:underline"
                  >
                    Bearbeiten
                  </button>
                  <form action={deletePersonAction.url} method="POST" className="inline">
                    <input type="hidden" name="id" value={person.id} />
                    <button
                      type="submit"
                      onClick={(e) => {
                        if (!confirm(`Person "${person.name}" wirklich löschen?`)) {
                          e.preventDefault()
                        }
                      }}
                      className="text-sm text-[var(--nn-ink-muted)] hover:text-red-600"
                    >
                      Löschen
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ))}

          {filteredPersons.length === 0 && (
            <div className="text-center py-12 text-[var(--nn-ink-muted)]">
              <p>Keine Personen gefunden.</p>
            </div>
          )}
        </div>

        {/* Result Count */}
        {filteredPersons.length > 0 && filteredPersons.length !== persons.length && (
          <p className="text-center text-sm text-[var(--nn-ink-muted)] mt-4">
            {filteredPersons.length} von {persons.length} Personen
          </p>
        )}
      </div>
    </div>
  )
}

function PersonDetailModal({
  person,
  onClose,
}: {
  person: PersonWithMentions
  onClose: () => void
}) {
  const [mentions, setMentions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Load mentions when modal opens
  useState(() => {
    getPersonMentions({ personId: person.id! })
      .then((data) => {
        setMentions(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load mentions:', err)
        setLoading(false)
      })
  })

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-sm max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-serif font-bold text-[var(--nn-ink)]">{person.name}</h2>
            <button
              onClick={onClose}
              className="text-sm text-[var(--nn-ink-muted)] hover:text-[var(--nn-ink)]"
            >
              Schließen
            </button>
          </div>

          {/* Person Info */}
          <div className="bg-[var(--nn-bg)] border border-[var(--nn-rule-light)] rounded-sm p-4 mb-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              {person.role && (
                <div>
                  <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Rolle</p>
                  <p className="font-medium">{person.role}</p>
                </div>
              )}
              {person.party && (
                <div>
                  <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Partei</p>
                  <p className="font-medium">{person.party}</p>
                </div>
              )}
              {person.organization && (
                <div>
                  <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Organisation</p>
                  <p className="font-medium">{person.organization}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Erwähnungen</p>
                <p className="font-medium text-[var(--nn-green)]">{person.mention_count}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Erste Erwähnung</p>
                <p className="font-medium">
                  {new Date(person.first_mentioned).toLocaleDateString('de-DE')}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Letzte Erwähnung</p>
                <p className="font-medium">
                  {new Date(person.last_mentioned).toLocaleDateString('de-DE')}
                </p>
              </div>
            </div>
            {person.notes && (
              <div className="mt-4 pt-4 border-t border-[var(--nn-rule-light)]">
                <p className="text-xs text-[var(--nn-ink-muted)] mb-1">Notizen</p>
                <p className="text-sm">{person.notes}</p>
              </div>
            )}
          </div>

          {/* Mentions */}
          <div>
            <h3 className="font-semibold text-[var(--nn-ink)] mb-3">
              Erwähnungen ({person.mention_count})
            </h3>
            {loading ? (
              <p className="text-sm text-[var(--nn-ink-muted)]">Lädt...</p>
            ) : mentions.length === 0 ? (
              <p className="text-sm text-[var(--nn-ink-muted)]">Keine Erwähnungen gefunden.</p>
            ) : (
              <div className="space-y-3">
                {mentions.slice(0, 20).map((mention) => (
                  <div
                    key={mention.id}
                    className="border border-[var(--nn-rule-light)] rounded-sm p-3 text-sm"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span className="inline-block px-2 py-0.5 bg-[var(--nn-ink)] text-white text-xs rounded-sm">
                        {mention.mention_type}
                      </span>
                      <span className="text-xs text-[var(--nn-ink-muted)]">
                        {new Date(mention.mentioned_at).toLocaleDateString('de-DE')}
                      </span>
                    </div>
                    {mention.quote && (
                      <p className="italic text-[var(--nn-ink-muted)] mb-2">"{mention.quote}"</p>
                    )}
                    {mention.context && <p className="text-sm">{mention.context}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
