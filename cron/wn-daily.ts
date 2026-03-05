/**
 * WN Tagesüberblick - Cron-Job
 *
 * Holt die aktuelle WN-Ausgabe (Baumberge) und generiert einen
 * "Was heute in der WN steht"-Artikel als Draft.
 *
 * Ablauf:
 * 1. Neueste Ausgabe per Teaser-API holen (öffentlich)
 * 2. Optional: Volltext per Auth-API (wenn WN_TOKEN + WN_SSO gesetzt)
 * 3. Prüfen ob Ausgabe bereits verarbeitet wurde (Hash-Check)
 * 4. Artikel-Teaser in source_data speichern
 * 5. Claude generiert WN-Tagesüberblick als Draft
 *
 * Nutzung:
 *   bun run cron/wn-daily.ts
 *
 * Env:
 *   WN_TOKEN  - Optional: WN-Abo Token für Volltext
 *   WN_SSO    - Optional: WN SSO-Session-ID für Volltext
 */

import { db, logCron, slugify } from './lib'
import { getNewestIssue, getTeasers, getFullArticles } from '../src/sources/wn-epaper'

const WN_TOKEN = process.env.WN_TOKEN
const WN_SSO = process.env.WN_SSO
const hasAuth = Boolean(WN_TOKEN && WN_SSO)

async function main() {
  console.log(`[wn-daily] Start ${new Date().toISOString()}`)
  if (hasAuth) console.log('[wn-daily] Volltext-Modus (WN-Credentials vorhanden)')

  // 1. Neueste Ausgabe ermitteln
  const issue = await getNewestIssue()
  console.log(`[wn-daily] Neueste Ausgabe: ${issue.date} (Katalog ${issue.catalog})`)

  // 2. Prüfen ob bereits verarbeitet
  const existing = db
    .query<{ id: number }, [string, string]>(
      `SELECT id FROM source_data WHERE source = ? AND external_id = ?`,
    )
    .get('wn_teaser', issue.catalog)

  if (existing) {
    console.log(`[wn-daily] Ausgabe ${issue.catalog} bereits verarbeitet, überspringe.`)
    logCron('wn-daily', 'skipped', `Ausgabe ${issue.date} bereits vorhanden`)
    return
  }

  // 3. Artikel holen
  let articleData: Array<{
    page: number
    title: string
    supertitle?: string
    text: string
    category?: string
    bylines?: string[]
  }>

  if (hasAuth) {
    // Volltext
    const full = await getFullArticles(issue.catalog, WN_TOKEN!, WN_SSO!)
    articleData = full.articles.map((a) => ({
      page: a.page,
      title: a.title,
      supertitle: a.supertitle,
      text: a.content_text,
      category: a.category,
      bylines: a.bylines,
    }))
    console.log(`[wn-daily] ${articleData.length} Volltexte geladen`)
  } else {
    // Nur Teaser
    const teasers = await getTeasers(issue.catalog)
    articleData = teasers.articles.map((a) => ({
      page: a.page,
      title: a.title,
      supertitle: a.supertitle,
      text: a.blurb,
      category: a.category,
      bylines: a.bylines,
    }))
    console.log(`[wn-daily] ${articleData.length} Teaser geladen`)
  }

  if (articleData.length === 0) {
    console.log('[wn-daily] Keine Artikel gefunden.')
    logCron('wn-daily', 'error', `Keine Artikel für ${issue.date}`)
    return
  }

  // 4. In source_data speichern
  db.run(
    `INSERT INTO source_data (source, external_id, raw_data) VALUES (?, ?, ?)`,
    ['wn_teaser', issue.catalog, JSON.stringify({ issue, articles: articleData })],
  )

  // 5. Nottuln-relevante Artikel filtern
  const nottulnKeywords = [
    'nottuln', 'appelhülsen', 'darup', 'schapdetten',
    'baumberge', 'havixbeck', 'billerbeck', 'coesfeld',
    'stevertal', 'longinusturm',
  ]

  const relevant = articleData.filter((a) => {
    const searchText = `${a.title} ${a.supertitle ?? ''} ${a.text}`.toLowerCase()
    return nottulnKeywords.some((kw) => searchText.includes(kw))
  })

  console.log(`[wn-daily] ${relevant.length} von ${articleData.length} Artikeln sind Nottuln-relevant`)

  // 6. Bestehende Artikel zu verwandten Themen suchen
  const topKeywords = (relevant.length > 0 ? relevant : articleData.slice(0, 15))
    .flatMap((a) => a.title.split(/\s+/).filter((w) => w.length > 4))
    .slice(0, 10)

  const relatedArticles = db
    .query<{ slug: string; title: string; published_at: string | null }, [string]>(
      `SELECT slug, title, published_at FROM articles
       WHERE status = 'published' AND category = 'wn'
       ORDER BY published_at DESC LIMIT 10`,
    )
    .all('%')

  let contextHint = ''
  if (relatedArticles.length > 0) {
    contextHint = `\n\nBisherige WN-Tagesüberblicke auf nottulner.de:
${relatedArticles.map((a) => `- /artikel/${a.slug} (${a.published_at?.split('T')[0] ?? 'Entwurf'}): ${a.title}`).join('\n')}

Wenn ein Thema bereits in einem früheren Überblick behandelt wurde, verweise darauf mit Link (z.B. "Wie bereits [berichtet](/artikel/slug), ...").`
  }

  // 7. Claude-Draft generieren
  const Anthropic = (await import('@anthropic-ai/sdk')).default
  const client = new Anthropic()

  const articleList = (relevant.length > 0 ? relevant : articleData.slice(0, 15))
    .map(
      (a, i) =>
        `${i + 1}. [S.${a.page}] ${a.supertitle ? a.supertitle + ': ' : ''}${a.title}\n   ${a.text}`,
    )
    .join('\n\n')

  const prompt = `Du bist Redakteur des Nottulner (nottulner.de), eines Lokalportals für Nottuln und Umgebung (NRW).

Hier sind die Artikel aus der heutigen WN-Ausgabe Baumberge vom ${issue.date}:

${articleList}
${contextHint}

Schreibe einen "WN Tagesüberblick" für nottulner.de. Regeln:
- Fasse die wichtigsten Themen IN EIGENEN WORTEN zusammen (keine WN-Texte kopieren!)
- Fokus auf Nottuln, Appelhülsen, Darup, Schapdetten und direkte Umgebung
- Wenn keine Nottuln-Themen dabei sind, fasse die wichtigsten regionalen Themen zusammen
- 200-400 Wörter
- Sachlich, kein KI-Sprech (keine Em-Dashes, kein "Darüber hinaus")
- Markdown-Format
- Keine Überschrift (die kommt vom System)
- Am Ende: "Quelle: Westfälische Nachrichten, Ausgabe Baumberge, ${issue.date}"

Gib NUR den Artikeltext zurück, keine Erklärungen.`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    messages: [{ role: 'user', content: prompt }],
  })

  const draftContent = message.content.find((b) => b.type === 'text')?.text ?? ''

  if (!draftContent) {
    logCron('wn-daily', 'error', 'Claude hat keinen Text generiert')
    return
  }

  // 7. Artikel-Draft anlegen
  const title = `WN Tagesüberblick – ${new Date(issue.date).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`
  const slug = slugify(`wn-ueberblick-${issue.date}`)

  const summary = `Was heute in der WN Baumberge steht: Die wichtigsten Themen vom ${new Date(issue.date).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}.`

  db.run(
    `INSERT INTO articles (slug, title, content, summary, category, status, sources, ai_model, ai_prompt)
     VALUES (?, ?, ?, ?, 'wn', 'review', ?, ?, ?)`,
    [
      slug,
      title,
      draftContent,
      summary,
      JSON.stringify([
        {
          url: `https://e-paper.wn.de/titles/${issue.catalog}`,
          title: `WN Baumberge ${issue.date}`,
          accessed_at: new Date().toISOString(),
        },
      ]),
      'claude-sonnet-4-20250514',
      prompt.substring(0, 500) + '...',
    ],
  )

  // Mark source_data as processed
  db.run(
    `UPDATE source_data SET processed = 1 WHERE source = 'wn_teaser' AND external_id = ?`,
    [issue.catalog],
  )

  console.log(`[wn-daily] Draft erstellt: "${title}" (Status: review)`)
  logCron('wn-daily', 'ok', `${relevant.length} Nottuln-Artikel, Draft erstellt: ${slug}`)
}

main().catch((err) => {
  console.error('[wn-daily] Fehler:', err.message)
  logCron('wn-daily', 'error', err.message)
  process.exit(1)
})
