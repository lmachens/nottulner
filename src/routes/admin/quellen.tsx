import { createFileRoute, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'

interface Source {
  id: number
  name: string
  type: string
  url: string
  active: number
  last_hash: string | null
}

interface CronLogEntry {
  id: number
  job: string
  status: string
  details: string | null
  ran_at: string
}

const getSourcesData = createServerFn({ method: 'GET' }).handler(async () => {
  const { db } = await import('../../lib/db')
  const sources = db.query<Source, []>(`SELECT * FROM sources ORDER BY name`).all()
  const logs = db
    .query<CronLogEntry, []>(`SELECT * FROM cron_log ORDER BY ran_at DESC LIMIT 20`)
    .all()
  return { sources, logs }
})

const addSourceFn = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: { name: string; type: string; url: string } }) => {
    const { db } = await import('../../lib/db')
    db.run(
      `INSERT INTO sources (name, type, url, check_interval) VALUES (?, ?, ?, ?)`,
      [data.name, data.type, data.url, 120],
    )
    return { ok: true }
  },
)

const toggleSourceFn = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: { id: number; active: boolean } }) => {
    const { db } = await import('../../lib/db')
    db.run(`UPDATE sources SET active = ? WHERE id = ?`, [data.active ? 1 : 0, data.id])
    return { ok: true }
  },
)

const deleteSourceFn = createServerFn({ method: 'POST' }).handler(
  async ({ data: id }: { data: number }) => {
    const { db } = await import('../../lib/db')
    db.run(`DELETE FROM sources WHERE id = ?`, [id])
    return { ok: true }
  },
)

export const Route = createFileRoute('/admin/quellen')({
  loader: () => getSourcesData(),
  component: QuellenPage,
})

function QuellenPage() {
  const { sources, logs } = Route.useLoaderData()
  const router = useRouter()
  const [name, setName] = useState('')
  const [type, setType] = useState('website')
  const [url, setUrl] = useState('')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !url) return
    await addSourceFn({ data: { name, type, url } })
    setName('')
    setUrl('')
    router.invalidate()
  }

  const handleToggle = async (id: number, active: boolean) => {
    await toggleSourceFn({ data: { id, active } })
    router.invalidate()
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Quelle wirklich löschen?')) return
    await deleteSourceFn({ data: id })
    router.invalidate()
  }

  return (
    <div>
      <h1 className="font-serif text-xl font-bold text-[var(--nottulner-ink)] mb-6">Quellen</h1>

      {/* Add source */}
      <form onSubmit={handleAdd} className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm p-4 mb-6">
        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--nottulner-ink-muted)] mb-1">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="z.B. CDU Nottuln"
              className="w-full px-3 py-2 border border-[var(--nottulner-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nottulner-green)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--nottulner-ink-muted)] mb-1">Typ</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-2 border border-[var(--nottulner-rule)] rounded-sm text-sm bg-white focus:outline-none focus:border-[var(--nottulner-green)]"
            >
              <option value="website">Website</option>
              <option value="rss">RSS</option>
              <option value="sessionnet">SessionNet</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--nottulner-ink-muted)] mb-1">URL</label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-[var(--nottulner-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nottulner-green)]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full px-4 py-2 bg-[var(--nottulner-green)] text-white text-sm font-semibold rounded-sm hover:bg-[var(--nottulner-green-light)] transition-colors cursor-pointer"
            >
              Hinzufügen
            </button>
          </div>
        </div>
      </form>

      {/* Sources list */}
      {sources.length > 0 ? (
        <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm divide-y divide-[var(--nottulner-rule-light)] mb-10">
          {sources.map((s) => (
            <div key={s.id} className="flex items-center gap-4 px-4 py-3">
              <button
                onClick={() => handleToggle(s.id, !s.active)}
                className={`w-2 h-2 rounded-full shrink-0 cursor-pointer ${s.active ? 'bg-[var(--nottulner-green)]' : 'bg-[var(--nottulner-ink-muted)]'}`}
                title={s.active ? 'Aktiv' : 'Inaktiv'}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--nottulner-ink)] truncate">{s.name}</p>
                <p className="text-xs text-[var(--nottulner-ink-muted)] truncate">{s.url}</p>
              </div>
              <span className="text-xs text-[var(--nottulner-ink-muted)] shrink-0">{s.type}</span>
              <button
                onClick={() => handleDelete(s.id)}
                className="text-xs text-[var(--nottulner-accent)] hover:underline cursor-pointer shrink-0"
              >
                Löschen
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--nottulner-ink-muted)] mb-10">Noch keine Quellen konfiguriert.</p>
      )}

      {/* Cron log */}
      <h2 className="text-sm font-bold tracking-widest uppercase text-[var(--nottulner-ink-muted)] mb-3">
        Letzte Cron-Einträge
      </h2>
      {logs.length > 0 ? (
        <div className="bg-white border border-[var(--nottulner-rule-light)] rounded-sm divide-y divide-[var(--nottulner-rule-light)]">
          {logs.map((log) => (
            <div key={log.id} className="flex items-start gap-3 px-4 py-2.5 text-xs">
              <span className="text-[var(--nottulner-ink-muted)] shrink-0 font-mono">
                {new Date(log.ran_at).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </span>
              <span className="font-semibold text-[var(--nottulner-ink)] shrink-0">{log.job}</span>
              <span
                className={`shrink-0 ${log.status === 'error' ? 'text-[var(--nottulner-accent)]' : 'text-[var(--nottulner-green)]'}`}
              >
                {log.status}
              </span>
              {log.details && (
                <span className="text-[var(--nottulner-ink-muted)] truncate">{log.details}</span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--nottulner-ink-muted)]">Noch keine Cron-Jobs ausgeführt.</p>
      )}
    </div>
  )
}
