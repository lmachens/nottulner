/**
 * Erstellt WN-Überblick vom Freitag, 14.03.2026
 * mit faktenbasiertem Kontext aus verified-facts.ts
 */

import { db, slugify, logCron } from '../cron/lib'
import { getFullArticles } from '../src/sources/wn-epaper'
import { wnDailyPrompt } from '../src/lib/prompts'
import { findRelevantFactsFromDB, formatFactsForPrompt } from '../src/lib/facts.server'
import Anthropic from '@anthropic-ai/sdk'

const catalogId = '5466' // Freitag, 14. März 2026
const issueDate = '2026-03-14'

async function main() {
  console.log(`[wn-friday] Start: Hole WN-Ausgabe vom ${issueDate}`)

  // Volltext holen
  const full = await getFullArticles(catalogId)
  const articleData = full.articles.map((a) => ({
    page: a.page,
    title: a.title,
    supertitle: a.supertitle,
    text: a.content_text,
    category: a.category,
    bylines: a.bylines,
  }))

  console.log(`[wn-friday] ${articleData.length} Volltexte geladen`)

  // Nottuln-relevante Artikel filtern
  const nottulnKeywords = [
    'nottuln',
    'appelhülsen',
    'darup',
    'schapdetten',
    'baumberge',
    'havixbeck',
    'billerbeck',
    'coesfeld',
    'stevertal',
    'longinusturm',
    'gw nottuln',
    'gwn',
    'fortuna schapdetten',
  ]

  const relevant = articleData.filter((a) => {
    const searchText = `${a.title} ${a.supertitle ?? ''} ${a.text}`.toLowerCase()
    return nottulnKeywords.some((kw) => searchText.includes(kw))
  })

  console.log(`[wn-friday] ${relevant.length} von ${articleData.length} Artikeln sind Nottuln-relevant\n`)

  // Artikel-Details anzeigen
  console.log('=== NOTTULN-RELEVANTE ARTIKEL ===\n')
  relevant.forEach((a, i) => {
    console.log(`${i + 1}. [S.${a.page}] ${a.supertitle ? a.supertitle + ': ' : ''}${a.title}`)
    console.log(`   ${a.text.substring(0, 200)}...\n`)
  })

  // In source_data speichern
  db.run(`INSERT INTO source_data (source, external_id, raw_data) VALUES (?, ?, ?)`, [
    'wn_teaser',
    catalogId,
    JSON.stringify({ issue: { catalog: catalogId, date: issueDate }, articles: articleData }),
  ])

  // Artikel-Liste für Claude vorbereiten (nur relevante)
  const articleList = relevant
    .map(
      (a, i) => `${i + 1}. [S.${a.page}] ${a.supertitle ? a.supertitle + ': ' : ''}${a.title}\n   ${a.text}`,
    )
    .join('\n\n')

  // Verifizierte Fakten aus Datenbank suchen
  const allRelevantText = relevant.map((a) => `${a.title} ${a.text}`).join(' ')
  const facts = findRelevantFactsFromDB(allRelevantText)

  console.log(`\n[wn-friday] ${facts.length} relevante Fakten gefunden:`)
  facts.forEach((f) => {
    console.log(`  - ${f.topic}: ${f.fact.substring(0, 100)}...`)
  })

  const factsBlock = formatFactsForPrompt(facts)

  // Erweiterten Prompt mit Fakten erstellen
  const basePrompt = wnDailyPrompt(issueDate, articleList, '')

  const enhancedPrompt = `${basePrompt}

${factsBlock}

WICHTIG für die Artikel-Erstellung:
- Wenn Artikel über Windkraft, GW Nottuln, Sportvereine oder lokale Politik berichten, nutze die verifizierten Fakten oben für zusätzlichen Kontext
- Bei Leserbriefen oder Meinungsartikeln: Ergänze sachliche Informationen aus den verifizierten Fakten, um einseitige Darstellungen auszugleichen
- Markiere ergänzte Fakten klar als zusätzliche Information (z.B. "Laut [Quelle] beträgt X allerdings Y")
- Bleibe neutral und faktenbasiert`

  // Claude-Draft generieren
  const client = new Anthropic()

  console.log('\n[wn-friday] Generiere faktenbasierten Artikel...')

  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 3000,
    messages: [{ role: 'user', content: enhancedPrompt }],
  })

  const draftContent = message.content.find((b) => b.type === 'text')?.text ?? ''

  if (!draftContent) {
    throw new Error('Claude hat keinen Text generiert')
  }

  // Artikel-Draft anlegen
  const title = `WN Tagesüberblick – Freitag, 14. März 2026`
  const slug = slugify(`wn-ueberblick-${issueDate}`)

  const summary = `Was am Freitag in der WN Baumberge stand: Sport, Lokales und mehr aus Nottuln.`

  const sourcesJson = JSON.stringify([
    {
      url: `https://e-paper.wn.de/titles/${catalogId}`,
      title: `WN Baumberge ${issueDate}`,
      accessed_at: new Date().toISOString(),
    },
  ])

  db.run(
    `INSERT INTO articles (slug, title, content, summary, category, status, sources, ai_model, ai_prompt, fact_check)
     VALUES (?, ?, ?, ?, 'wn', 'published', ?, ?, ?, ?)`,
    [
      slug,
      title,
      draftContent,
      summary,
      sourcesJson,
      'claude-sonnet-4-20250514',
      enhancedPrompt.substring(0, 500) + '...',
      `Faktenbasiert: ${facts.length} verifizierte Fakten verwendet`,
    ],
  )

  // Mark source_data as processed
  db.run(`UPDATE source_data SET processed = 1 WHERE source = 'wn_teaser' AND external_id = ?`, [catalogId])

  console.log(`\n[wn-friday] ✅ Artikel erstellt: "${title}"`)
  console.log(`   Slug: ${slug}`)
  console.log(`   Relevante Artikel: ${relevant.length}`)
  console.log(`   Verwendete Fakten: ${facts.length}`)
  console.log(`   Status: published`)

  logCron('wn-friday', 'ok', `${relevant.length} Nottuln-Artikel, ${facts.length} Fakten, Draft erstellt: ${slug}`)
}

main().catch((err) => {
  console.error('[wn-friday] Fehler:', err.message)
  logCron('wn-friday', 'error', err.message)
  process.exit(1)
})
