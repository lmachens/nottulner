/**
 * Aus unverarbeiteten source_data-Einträgen KI-Artikel-Drafts generieren.
 *
 * Nutzung: bun run cron/generate-draft.ts
 * Wird nach check-websites.ts oder manuell aufgerufen.
 */

import { db, logCron, slugify } from './lib'
import Anthropic from '@anthropic-ai/sdk'

interface UnprocessedSource {
  id: number
  source: string
  raw_data: string
  fetched_at: string
}

async function main() {
  const unprocessed = db
    .query<UnprocessedSource, []>(
      `SELECT id, source, raw_data, fetched_at
       FROM source_data WHERE processed = 0
       ORDER BY fetched_at ASC LIMIT 5`,
    )
    .all()

  if (unprocessed.length === 0) {
    logCron('generate-draft', 'skip', 'Keine unverarbeiteten Quellen')
    return
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    logCron('generate-draft', 'error', 'ANTHROPIC_API_KEY fehlt')
    return
  }

  const client = new Anthropic()
  let created = 0

  for (const item of unprocessed) {
    try {
      const rawData = JSON.parse(item.raw_data)
      const content = rawData.content?.slice(0, 8000) ?? JSON.stringify(rawData).slice(0, 8000)

      const message = await client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        messages: [
          {
            role: 'user',
            content: `Du bist Redakteur des Lokalportals "nottuln.news" (Nottuln, NRW).

Erstelle aus den folgenden Rohdaten einen kurzen Nachrichtenartikel (200-400 Wörter) im Markdown-Format.

Quelle: ${item.source}
Abgerufen: ${item.fetched_at}

Rohdaten:
${content}

Regeln:
- Sachlich, keine Meinung
- Kurze Absätze
- Keine Em-Dashes, kein "Darüber hinaus"
- Fakten mit Kontext einordnen
- Markdown-Format

Gib zurück:
1. Erste Zeile: Artikeltitel (ohne #)
2. Zweite Zeile: Kurze Zusammenfassung (1 Satz)
3. Ab dritte Zeile: Artikeltext`,
          },
        ],
      })

      const textBlock = message.content.find((b) => b.type === 'text')
      if (!textBlock) continue

      const lines = textBlock.text.split('\n')
      const title = lines[0].replace(/^#+\s*/, '').trim()
      const summary = lines[1]?.trim() ?? ''
      const articleContent = lines.slice(2).join('\n').trim()
      const slug = slugify(title) + '-' + Date.now()

      db.run(
        `INSERT INTO articles (slug, title, content, summary, category, status, ai_model, ai_prompt, sources)
         VALUES (?, ?, ?, ?, ?, 'review', ?, ?, ?)`,
        [
          slug,
          title,
          articleContent,
          summary,
          'lokal', // Default-Kategorie, im Review anpassbar
          'claude-sonnet-4-20250514',
          `Auto-generiert aus Quelle: ${item.source}`,
          JSON.stringify([{ url: item.source, title: item.source, accessed_at: item.fetched_at }]),
        ],
      )

      const article = db.query<{ id: number }, [string]>(`SELECT id FROM articles WHERE slug = ?`).get(slug)
      db.run(`UPDATE source_data SET processed = 1, article_id = ? WHERE id = ?`, [article!.id, item.id])

      created++
      logCron('generate-draft', 'created', `"${title}" aus ${item.source}`)
    } catch (e) {
      logCron('generate-draft', 'error', `source_data #${item.id}: ${e}`)
      db.run(`UPDATE source_data SET processed = 1 WHERE id = ?`, [item.id])
    }
  }

  logCron('generate-draft', 'done', `${created} Drafts aus ${unprocessed.length} Quellen erstellt`)
}

main().catch((e) => {
  logCron('generate-draft', 'error', String(e))
  process.exit(1)
})
