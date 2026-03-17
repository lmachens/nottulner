/**
 * Test script for processing a real WN article
 *
 * This script:
 * 1. Fetches the latest WN issue
 * 2. Finds the Skatepark article (or any Nottuln-related article)
 * 3. Extracts persons using Claude Code
 * 4. Detects claims using Claude Code
 * 5. Checks for contradictions
 * 6. Shows all results
 *
 * Usage: bun run scripts/test-real-article.ts
 */

import { db } from '../src/lib/db.server'
import { getNewestIssue, getFullArticles } from '../src/sources/wn-epaper'
import { extractPersonsFromArticle } from '../src/lib/person-extractor.server'
import { detectClaimsViaClaudeCode, checkContradictionsViaClaudeCode } from '../src/lib/claim-detector-code.server'
import { findOrCreatePerson, createMention } from '../src/lib/persons.server'

async function main() {
  console.log('='.repeat(80))
  console.log('REAL WN ARTICLE TEST')
  console.log('='.repeat(80))
  console.log()

  // 1. Get latest issue
  console.log('[1/6] Fetching latest WN issue...')
  const issue = await getNewestIssue()
  console.log(`✅ Latest issue: ${issue.date} (Catalog ${issue.catalog})`)
  console.log()

  // 2. Get full articles
  console.log('[2/6] Fetching all articles...')
  const { articles } = await getFullArticles(issue.catalog)
  console.log(`✅ Fetched ${articles.length} articles`)
  console.log()

  // 3. Find Nottuln-related articles (especially Skatepark)
  console.log('[3/6] Finding Nottuln-related articles...')
  const nottulnKeywords = ['nottuln', 'skatepark', 'appelhülsen', 'darup', 'schapdetten']

  const relevant = articles.filter((a) => {
    const searchText = `${a.title} ${a.supertitle ?? ''} ${a.content_text}`.toLowerCase()
    return nottulnKeywords.some((kw) => searchText.includes(kw))
  })

  console.log(`✅ Found ${relevant.length} Nottuln-related articles:`)
  relevant.forEach((a, i) => {
    console.log(`   ${i + 1}. [S.${a.page}] ${a.supertitle ? a.supertitle + ': ' : ''}${a.title}`)
  })
  console.log()

  if (relevant.length === 0) {
    console.log('❌ No Nottuln-related articles found.')
    return
  }

  // 4. Process the first relevant article (or Skatepark if found)
  const skateparkArticle = relevant.find(a =>
    a.title.toLowerCase().includes('skate') ||
    a.content_text.toLowerCase().includes('skatepark')
  )
  const testArticle = skateparkArticle || relevant[0]

  console.log('[4/6] Processing article:')
  console.log(`   Title: ${testArticle.supertitle ? testArticle.supertitle + ': ' : ''}${testArticle.title}`)
  console.log(`   Page: ${testArticle.page}`)
  console.log(`   Length: ${testArticle.content_text.length} characters`)
  console.log()

  // Create a temporary article entry for testing
  const articleTitle = `${testArticle.supertitle ? testArticle.supertitle + ': ' : ''}${testArticle.title}`
  const articleSlug = `test-${issue.date}-${testArticle.page}`

  const result = db.run(
    `INSERT INTO articles (slug, title, content, summary, category, status, ai_model)
     VALUES (?, ?, ?, ?, 'wn', 'draft', 'test')`,
    [articleSlug, articleTitle, testArticle.content_text, 'Test article', ]
  )
  const articleId = result.lastInsertRowid as number

  // 5. Extract persons
  console.log('[5/6] Extracting persons via Claude Code...')
  console.log('-'.repeat(80))

  const { persons } = await extractPersonsFromArticle(testArticle.content_text, articleTitle)

  console.log(`✅ Found ${persons.length} persons:`)
  console.log()

  persons.forEach((p, i) => {
    console.log(`${i + 1}. ${p.name}`)
    if (p.role) console.log(`   Rolle: ${p.role}`)
    if (p.party) console.log(`   Partei: ${p.party}`)
    if (p.organization) console.log(`   Organisation: ${p.organization}`)
    console.log(`   Erwähnungstyp: ${p.mention_type}`)
    if (p.quotes.length > 0) {
      console.log(`   Zitat: "${p.quotes[0]}"`)
    }
    console.log(`   Kontext: ${p.context.substring(0, 100)}...`)
    console.log()

    // Save to database
    const personId = findOrCreatePerson({
      name: p.name,
      role: p.role,
      party: p.party,
      organization: p.organization,
      topics: ['nottuln'],
    })

    createMention({
      person_id: personId,
      article_id: articleId,
      context: p.context,
      quote: p.quotes.length > 0 ? p.quotes[0] : undefined,
      mention_type: p.mention_type,
    })
  })

  // 6. Detect claims
  console.log('[6/6] Detecting claims via Claude Code...')
  console.log('-'.repeat(80))

  const claimIds = await detectClaimsViaClaudeCode(testArticle.content_text, articleId, 'wn_article')

  console.log(`✅ Found ${claimIds.length} claims`)
  console.log()

  // Get and display claims
  for (const claimId of claimIds.slice(0, 10)) { // Show first 10 claims
    const claim = db.query<{ id: number; text: string; claim_type: string; priority: number }>(
      'SELECT id, text, claim_type, priority FROM claims WHERE id = ?'
    ).get(claimId)

    if (claim) {
      console.log(`${claim.id}. [${claim.claim_type}] (Priority: ${claim.priority}/5)`)
      console.log(`   ${claim.text}`)
      console.log()

      // Check for contradictions
      await checkContradictionsViaClaudeCode(claimId, claim.text)
    }
  }

  if (claimIds.length > 10) {
    console.log(`   ... und ${claimIds.length - 10} weitere Claims`)
    console.log()
  }

  // Check for contradictions found
  const contradictions = db.query<{ id: number; description: string; severity: string }>(
    `SELECT id, description, severity FROM contradictions
     WHERE claim1_id IN (${claimIds.join(',')}) AND resolved = 0`
  ).all()

  if (contradictions.length > 0) {
    console.log('⚠️  WIDERSPRÜCHE GEFUNDEN:')
    console.log('-'.repeat(80))
    contradictions.forEach((c) => {
      console.log(`[${c.severity.toUpperCase()}] ${c.description}`)
      console.log()
    })
  } else {
    console.log('✅ Keine Widersprüche zu verifizierten Fakten gefunden.')
    console.log()
  }

  // Summary
  console.log('='.repeat(80))
  console.log('ZUSAMMENFASSUNG')
  console.log('='.repeat(80))
  console.log(`Artikel: ${articleTitle}`)
  console.log(`Personen extrahiert: ${persons.length}`)
  console.log(`Claims erkannt: ${claimIds.length}`)
  console.log(`Widersprüche: ${contradictions.length}`)
  console.log()
  console.log('🔍 Überprüfe die Ergebnisse in der Admin UI:')
  console.log('   - Personen: http://localhost:5173/admin/personen')
  console.log('   - Claims: http://localhost:5173/admin/claims')
  if (contradictions.length > 0) {
    console.log('   - Widersprüche: http://localhost:5173/admin/contradictions')
  }
  console.log()

  // Clean up test article
  console.log('💾 Test-Artikel wurde in der Datenbank gespeichert (ID: ' + articleId + ')')
  console.log('   Du kannst ihn später mit folgendem Befehl löschen:')
  console.log(`   bun -e "const { db } = await import('./src/lib/db.server.js'); db.run('DELETE FROM articles WHERE id = ?', [${articleId}])"`)
}

main().catch((err) => {
  console.error('❌ Fehler:', err)
  process.exit(1)
})
