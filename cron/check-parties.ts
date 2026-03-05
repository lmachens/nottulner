/**
 * Partei-News Monitor - Cron-Job
 *
 * Scrapt aktuelle Beiträge von Nottulner Parteien (Grüne, SPD, UBG).
 * Neue Beiträge werden in source_data gespeichert und als Draft aufbereitet.
 *
 * Nutzung: bun run cron/check-parties.ts
 * Cron:    alle 2 Stunden
 */

import { db, logCron, slugify } from './lib'
import { scrapeAllParties, fetchArticleText } from '../src/sources/parties'

async function main() {
  console.log(`[check-parties] Start ${new Date().toISOString()}`)

  const articles = await scrapeAllParties()
  console.log(`[check-parties] ${articles.length} Partei-Artikel gefunden`)

  let newCount = 0

  for (const article of articles) {
    // Skip articles without meaningful title
    if (article.title.length < 5) continue

    // Check if already processed (by URL)
    const existing = db
      .query<{ id: number }, [string]>(
        `SELECT id FROM source_data WHERE source = 'partei' AND external_id = ?`,
      )
      .get(article.url)

    if (existing) continue

    // Fetch full article text
    let fullText = ''
    try {
      fullText = await fetchArticleText(article.url)
    } catch {
      console.log(`[check-parties] Konnte ${article.url} nicht laden`)
    }

    // Save to source_data
    db.run(
      `INSERT INTO source_data (source, external_id, raw_data) VALUES (?, ?, ?)`,
      [
        'partei',
        article.url,
        JSON.stringify({
          party: article.party,
          title: article.title,
          url: article.url,
          excerpt: article.excerpt,
          date: article.date,
          fullText: fullText.substring(0, 20000),
        }),
      ],
    )

    newCount++
    console.log(`[check-parties] Neu: [${article.party}] ${article.title}`)

    // Generate draft for articles from 2026
    if (article.date && article.date >= '2026-01-01') {
      await generateDraft(article, fullText)
    }
  }

  logCron(
    'check-parties',
    'ok',
    `${articles.length} Artikel geprüft, ${newCount} neu`,
  )
}

async function generateDraft(
  article: { party: string; title: string; url: string; excerpt: string; date?: string },
  fullText: string,
) {
  const Anthropic = (await import('@anthropic-ai/sdk')).default
  const client = new Anthropic()

  // Check for related articles
  const partyShort = article.party.replace(' Nottuln', '').replace('Kreisverband Coesfeld', '')
  const relatedArticles = db
    .query<{ slug: string; title: string; published_at: string | null }, [string, string]>(
      `SELECT slug, title, published_at FROM articles
       WHERE status = 'published' AND (title LIKE ? OR content LIKE ?)
       ORDER BY published_at DESC LIMIT 5`,
    )
    .all(`%${partyShort}%`, `%${partyShort}%`)

  let contextHint = ''
  if (relatedArticles.length > 0) {
    contextHint = `\n\nBisherige Nottulner-Artikel zu "${partyShort}":\n`
    contextHint += relatedArticles
      .map((a) => `- /artikel/${a.slug} (${a.published_at?.split('T')[0] ?? 'Entwurf'}): ${a.title}`)
      .join('\n')
    contextHint += '\n\nWenn ein Thema bereits behandelt wurde, verweise darauf.'
  }

  const contentForPrompt = fullText
    ? fullText.substring(0, 5000)
    : article.excerpt

  const prompt = `Du bist Redakteur des Nottulner (nottulner.de), eines Lokalportals für Nottuln.

Die Partei "${article.party}" hat einen neuen Beitrag veröffentlicht:

Titel: ${article.title}
Datum: ${article.date ?? 'unbekannt'}
URL: ${article.url}

Inhalt:
${contentForPrompt}
${contextHint}

Schreibe eine neutrale Zusammenfassung (150-250 Wörter) für nottulner.de:
- Sachlich und neutral, keine Partei-PR übernehmen
- In eigenen Worten, kein Copy-Paste
- Kontext einordnen wo möglich
- Kein KI-Sprech
- Markdown-Format, keine Überschrift
- Am Ende: Quelle mit Link zur Original-Seite

Gib NUR den Artikeltext zurück.`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  const draftContent = message.content.find((b) => b.type === 'text')?.text
  if (!draftContent) return

  const title = `${article.party}: ${article.title}`
  const slug = slugify(`${article.party.toLowerCase().replace(/\s+/g, '-')}-${article.title}`.substring(0, 80))

  db.run(
    `INSERT OR IGNORE INTO articles (slug, title, content, summary, category, status, sources, ai_model)
     VALUES (?, ?, ?, ?, 'parteien', 'review', ?, ?)`,
    [
      slug,
      title,
      draftContent,
      `${article.party} veröffentlicht: "${article.title}"`,
      JSON.stringify([{ url: article.url, title: article.title, accessed_at: new Date().toISOString() }]),
      'claude-sonnet-4-20250514',
    ],
  )

  // Mark source_data as processed
  db.run(
    `UPDATE source_data SET processed = 1, article_id = (SELECT id FROM articles WHERE slug = ?) WHERE source = 'partei' AND external_id = ?`,
    [slug, article.url],
  )

  console.log(`[check-parties] Draft erstellt: "${title}"`)
}

main().catch((e) => {
  console.error('[check-parties] Fehler:', e.message)
  logCron('check-parties', 'error', e.message)
  process.exit(1)
})
