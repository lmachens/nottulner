import { createFileRoute, useRouter } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState, useCallback } from 'react'

interface FullArticle {
  id: number
  slug: string
  title: string
  content: string
  summary: string | null
  category: string
  status: string
  sources: string | null
  ai_model: string | null
  ai_prompt: string | null
  published_at: string | null
  fact_check: string | null
}

const getArticleForReview = createServerFn({ method: 'GET' }).handler(
  async ({ data: id }: { data: string }) => {
    const { db } = await import('../../../lib/db.server')
    const article = db
      .query<FullArticle, [number]>(
        `SELECT id, slug, title, content, summary, category, status, sources, ai_model, ai_prompt, published_at, fact_check
         FROM articles WHERE id = ?`,
      )
      .get(Number(id))
    if (!article) throw new Error('Artikel nicht gefunden')
    return article
  },
)

const saveArticleFn = createServerFn({ method: 'POST' }).handler(
  async ({
    data,
  }: {
    data: {
      id: number
      title: string
      slug: string
      content: string
      summary: string
      category: string
    }
  }) => {
    const { db } = await import('../../../lib/db.server')
    db.run(
      `UPDATE articles SET title = ?, slug = ?, content = ?, summary = ?, category = ?, updated_at = datetime('now') WHERE id = ?`,
      [data.title, data.slug, data.content, data.summary, data.category, data.id],
    )
    return { ok: true }
  },
)

const publishArticleFn = createServerFn({ method: 'POST' }).handler(
  async ({ data: id }: { data: number }) => {
    const { db } = await import('../../../lib/db.server')
    db.run(
      `UPDATE articles SET status = 'published', published_at = COALESCE(published_at, datetime('now')), updated_at = datetime('now') WHERE id = ?`,
      [id],
    )
    return { ok: true }
  },
)

const deleteArticleFn = createServerFn({ method: 'POST' }).handler(
  async ({ data: id }: { data: number }) => {
    const { db } = await import('../../../lib/db.server')
    db.run(`DELETE FROM articles WHERE id = ?`, [id])
    return { ok: true }
  },
)

const unpublishArticleFn = createServerFn({ method: 'POST' }).handler(
  async ({ data: id }: { data: number }) => {
    const { db } = await import('../../../lib/db.server')
    db.run(
      `UPDATE articles SET status = 'draft', updated_at = datetime('now') WHERE id = ?`,
      [id],
    )
    return { ok: true }
  },
)

const aiEditFn = createServerFn({ method: 'POST' }).handler(
  async ({
    data,
  }: {
    data: { content: string; prompt: string }
  }) => {
    const Anthropic = (await import('@anthropic-ai/sdk')).default
    const client = new Anthropic()
    const { editPrompt } = await import('../../../lib/prompts')
    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: editPrompt(data.content, data.prompt),
        },
      ],
    })
    const textBlock = message.content.find((b) => b.type === 'text')
    return { content: textBlock?.text ?? data.content }
  },
)

const factCheckFn = createServerFn({ method: 'POST' }).handler(
  async ({
    data,
  }: {
    data: { id: number; title: string; content: string; sources: string | null }
  }) => {
    const { runFactCheck } = await import('../../../lib/verified-facts')
    const result = await runFactCheck(data.title, data.content, data.sources)
    const { db } = await import('../../../lib/db.server')
    db.run(`UPDATE articles SET fact_check = ? WHERE id = ?`, [result.result, data.id])
    return result
  },
)

export const Route = createFileRoute('/admin/review/$id')({
  loader: ({ params }) => getArticleForReview({ data: params.id }),
  component: ReviewPage,
})

const CATEGORIES = [
  { value: 'wn', label: 'WN Überblick' },
  { value: 'rat', label: 'Rat & Ausschüsse' },
  { value: 'faktencheck', label: 'Faktencheck' },
  { value: 'lokal', label: 'Lokal & Leben' },
  { value: 'parteien', label: 'Parteien' },
]

function ReviewPage() {
  const article = Route.useLoaderData()
  const router = useRouter()

  const [title, setTitle] = useState(article.title)
  const [slug, setSlug] = useState(article.slug)
  const [content, setContent] = useState(article.content)
  const [summary, setSummary] = useState(article.summary ?? '')
  const [category, setCategory] = useState(article.category)

  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [factCheckResult, setFactCheckResult] = useState(article.fact_check ?? '')
  const [factCheckLoading, setFactCheckLoading] = useState(false)

  const handleSave = useCallback(async () => {
    setSaving(true)
    setSaveMsg('')
    try {
      await saveArticleFn({
        data: { id: article.id, title, slug, content, summary, category },
      })
      setSaveMsg('Gespeichert')
      setTimeout(() => setSaveMsg(''), 2000)
    } finally {
      setSaving(false)
    }
  }, [article.id, title, slug, content, summary, category])

  const handlePublish = useCallback(async () => {
    setPublishing(true)
    try {
      await saveArticleFn({
        data: { id: article.id, title, slug, content, summary, category },
      })
      await publishArticleFn({ data: article.id })
      router.invalidate()
    } finally {
      setPublishing(false)
    }
  }, [article.id, title, slug, content, summary, category, router])

  const handleUnpublish = useCallback(async () => {
    await unpublishArticleFn({ data: article.id })
    router.invalidate()
  }, [article.id, router])

  const handleDelete = useCallback(async () => {
    if (!confirm('Artikel wirklich löschen? Das kann nicht rückgängig gemacht werden.')) return
    await deleteArticleFn({ data: article.id })
    router.navigate({ to: '/admin' })
  }, [article.id, router])

  const handleFactCheck = useCallback(async () => {
    setFactCheckLoading(true)
    setFactCheckResult('')
    try {
      const result = await factCheckFn({ data: { id: article.id, title, content, sources: article.sources } })
      setFactCheckResult(result.result)
    } finally {
      setFactCheckLoading(false)
    }
  }, [article.id, article.sources, title, content])

  const handleAiEdit = useCallback(async () => {
    if (!aiPrompt.trim()) return
    setAiLoading(true)
    try {
      const result = await aiEditFn({ data: { content, prompt: aiPrompt } })
      setContent(result.content)
      setAiPrompt('')
    } finally {
      setAiLoading(false)
    }
  }, [content, aiPrompt])

  // Simple markdown to HTML for preview
  const previewHtml = content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br/>')
    .replace(/^/, '<p>')
    .replace(/$/, '</p>')

  return (
    <div>
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.navigate({ to: '/admin' })}
            className="text-sm text-[var(--nn-ink-muted)] hover:text-[var(--nn-green)] transition-colors cursor-pointer"
          >
            &larr; Zurück
          </button>
          <button
            onClick={handleDelete}
            className="text-xs text-[var(--nn-accent)] hover:underline cursor-pointer"
          >
            Löschen
          </button>
        </div>
        <div className="flex items-center gap-2">
          {saveMsg && (
            <span className="text-xs text-[var(--nn-green)] font-medium">{saveMsg}</span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="text-sm font-semibold px-4 py-2 bg-white border border-[var(--nn-rule)] rounded-sm hover:border-[var(--nn-green)] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? 'Speichert...' : 'Speichern'}
          </button>
          {article.status === 'published' ? (
            <button
              onClick={handleUnpublish}
              className="text-sm font-semibold px-4 py-2 bg-white border border-[var(--nn-accent)] text-[var(--nn-accent)] rounded-sm hover:bg-[var(--nn-accent)] hover:text-white transition-colors cursor-pointer"
            >
              Zurückziehen
            </button>
          ) : (
            <button
              onClick={handlePublish}
              disabled={publishing}
              className="text-sm font-semibold px-4 py-2 bg-[var(--nn-green)] text-white rounded-sm hover:bg-[var(--nn-green-light)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {publishing ? 'Wird veröffentlicht...' : 'Veröffentlichen'}
            </button>
          )}
        </div>
      </div>

      {/* Meta fields */}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">Titel</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm font-serif font-semibold focus:outline-none focus:border-[var(--nn-green)] transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">Kategorie</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm bg-white focus:outline-none focus:border-[var(--nn-green)] transition-colors"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">Slug</label>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm font-mono focus:outline-none focus:border-[var(--nn-green)] transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">Zusammenfassung</label>
          <input
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)] transition-colors"
          />
        </div>
      </div>

      {/* Quellen + Faktencheck nebeneinander */}
      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        {/* Originalquellen */}
        <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
          <label className="block text-xs font-bold tracking-widest uppercase text-[var(--nn-ink-muted)] mb-3">
            Originalquellen
          </label>
          {(() => {
            try {
              const sources = article.sources ? JSON.parse(article.sources) as Array<{ url: string; title: string; accessed_at?: string }> : []
              if (sources.length === 0) return <p className="text-xs text-[var(--nn-ink-muted)]">Keine Quellen hinterlegt.</p>
              return (
                <ul className="space-y-2">
                  {sources.map((s, i) => (
                    <li key={i} className="text-sm">
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--nn-green)] hover:underline break-all"
                      >
                        {s.title || s.url}
                      </a>
                      {s.accessed_at && (
                        <span className="text-xs text-[var(--nn-ink-muted)] ml-2">
                          ({new Date(s.accessed_at).toLocaleDateString('de-DE')})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )
            } catch {
              return <p className="text-xs text-[var(--nn-ink-muted)]">Quellen nicht lesbar.</p>
            }
          })()}
          {article.ai_model && (
            <p className="text-xs text-[var(--nn-ink-muted)] mt-3 pt-2 border-t border-[var(--nn-rule-light)]">
              KI-Modell: {article.ai_model}
            </p>
          )}
        </div>

        {/* Faktencheck */}
        <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
          <div className="flex items-center justify-between mb-3">
            <label className="block text-xs font-bold tracking-widest uppercase text-[var(--nn-ink-muted)]">
              Faktencheck
            </label>
            <button
              onClick={handleFactCheck}
              disabled={factCheckLoading}
              className="px-3 py-1 bg-[var(--nn-accent)] text-white text-xs font-semibold rounded-sm hover:opacity-90 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              {factCheckLoading ? 'Prüfe...' : factCheckResult ? 'Erneut prüfen' : 'Fakten prüfen'}
            </button>
          </div>
          {factCheckLoading && (
            <div className="text-xs text-[var(--nn-ink-muted)] mb-2 animate-pulse">
              Recherchiert und prüft Fakten mit WebSearch... (ca. 2 Min.)
            </div>
          )}
          {factCheckResult ? (
            <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-[400px] overflow-y-auto">
              {factCheckResult}
            </div>
          ) : !factCheckLoading ? (
            <p className="text-xs text-[var(--nn-ink-muted)]">
              Noch kein Faktencheck durchgeführt.
            </p>
          ) : null}
        </div>
      </div>

      {/* Editor + Preview side by side */}
      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
            Markdown-Editor
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full h-[480px] px-4 py-3 border border-[var(--nn-rule)] rounded-sm text-sm font-mono leading-relaxed resize-none focus:outline-none focus:border-[var(--nn-green)] transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
            Vorschau
          </label>
          <div
            className="h-[480px] overflow-y-auto px-4 py-3 border border-[var(--nn-rule-light)] rounded-sm bg-white text-sm leading-relaxed prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>
      </div>

      {/* AI Prompt */}
      <div className="bg-white border border-[var(--nn-rule-light)] rounded-sm p-4">
        <label className="block text-xs font-bold tracking-widest uppercase text-[var(--nn-ink-muted)] mb-2">
          KI-Bearbeitung
        </label>
        <p className="text-xs text-[var(--nn-ink-muted)] mb-3">
          Prompt eingeben und Claude überarbeitet den Artikel. Z.B. "Kürze auf 200 Wörter", "Sachlicher formulieren", "Füge Quellenlinks ein".
        </p>
        <div className="flex gap-2">
          <input
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleAiEdit()
              }
            }}
            placeholder="z.B. Mach den Einstieg spannender"
            className="flex-1 px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)] transition-colors"
            disabled={aiLoading}
          />
          <button
            onClick={handleAiEdit}
            disabled={aiLoading || !aiPrompt.trim()}
            className="px-4 py-2 bg-[var(--nn-green)] text-white text-sm font-semibold rounded-sm hover:bg-[var(--nn-green-light)] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            {aiLoading ? 'Claude denkt...' : 'Anwenden'}
          </button>
        </div>
      </div>
    </div>
  )
}
