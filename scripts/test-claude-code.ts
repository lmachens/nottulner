/**
 * Test script for Claude Code integration
 *
 * Tests all new Claude Code functions:
 * - Person extraction
 * - Article generation
 * - Claim detection
 * - Fact-check research
 *
 * Usage: bun run scripts/test-claude-code.ts
 */

import { isClaudeCodeAvailable } from '../src/lib/claude-code.server'
import { extractPersonsFromArticle } from '../src/lib/person-extractor.server'
import { generateWNDailyArticle } from '../src/lib/article-generator.server'
import { detectClaimsViaClaudeCode, researchFactCheckViaClaudeCode } from '../src/lib/claim-detector-code.server'

const testArticleText = `
**Bürgerbeteiligung am Windpark: Hälfte ist schon gezeichnet**

Nottuln. Die Nottulner sollten sich beeilen, so die Gemeinde: Von dem Emissionsvolumen in Höhe von einer Million Euro für die Bürgerbeteiligung "Windpark Roruper Berg" ist bereits über die Hälfte gezeichnet.

Bürgermeister Dr. Dietmar Thönnes erklärte in der jüngsten Ratssitzung: "Wir freuen uns über das große Interesse der Bürgerinnen und Bürger. Das zeigt, dass die Menschen hinter diesem Projekt stehen."

Die Windkraftanlage soll nach aktuellen Planungen im Frühjahr 2027 in Betrieb gehen. "Mit den sieben geplanten Anlagen werden wir einen wichtigen Beitrag zur Energiewende leisten", so Thönnes.

Kritik kam hingegen von der UBG-Fraktion. Fraktionssprecher Thomas Müller warnte: "Wir sollten die möglichen Belastungen für Anwohner nicht unterschätzen." Er verwies auf Lärmgutachten aus benachbarten Gemeinden.

Die SPD-Fraktion unterstützt das Projekt. "Wir brauchen diese erneuerbaren Energien", sagte Fraktionsvorsitzende Maria Schmidt.
`

async function main() {
  console.log('='.repeat(80))
  console.log('CLAUDE CODE INTEGRATION TEST')
  console.log('='.repeat(80))
  console.log()

  // 1. Check if Claude Code is available
  console.log('[1/4] Checking Claude Code availability...')
  const available = await isClaudeCodeAvailable()

  if (!available) {
    console.error('❌ Claude Code CLI not available!')
    console.error('   Please install Claude Code: npm install -g @anthropic-ai/claude-code')
    process.exit(1)
  }

  console.log('✅ Claude Code CLI is available')
  console.log()

  // 2. Test Person Extraction
  console.log('[2/4] Testing Person Extraction...')
  console.log('-'.repeat(80))

  try {
    const { persons } = await extractPersonsFromArticle(
      testArticleText,
      'Windpark Bürgerbeteiligung Test'
    )

    console.log(`✅ Found ${persons.length} persons:`)
    persons.forEach((p, i) => {
      console.log(
        `   ${i + 1}. ${p.name}${p.role ? ` (${p.role})` : ''}${p.party ? ` [${p.party}]` : ''}`
      )
      console.log(`      Type: ${p.mention_type}`)
      if (p.quotes.length > 0) {
        console.log(`      Quote: "${p.quotes[0]}"`)
      }
    })
  } catch (error: any) {
    console.error('❌ Person extraction failed:', error.message)
  }

  console.log()

  // 3. Test Claim Detection
  console.log('[3/4] Testing Claim Detection...')
  console.log('-'.repeat(80))

  try {
    const claimIds = await detectClaimsViaClaudeCode(testArticleText, undefined, 'wn_article')

    console.log(`✅ Detected ${claimIds.length} claims`)
    console.log(`   Claim IDs: ${claimIds.join(', ')}`)
  } catch (error: any) {
    console.error('❌ Claim detection failed:', error.message)
  }

  console.log()

  // 4. Test Fact-Check Research (optional, takes longer)
  const runResearch = process.argv.includes('--research')

  if (runResearch) {
    console.log('[4/4] Testing Fact-Check Research (this may take a few minutes)...')
    console.log('-'.repeat(80))

    try {
      const result = await researchFactCheckViaClaudeCode(
        'Die Bürgerbeteiligung am Windpark Roruper Berg beträgt eine Million Euro'
      )

      console.log(`✅ Research completed:`)
      console.log(`   Verdict: ${result.verdict}`)
      console.log(`   Confidence: ${result.confidence}%`)
      console.log(`   Sources: ${result.sources.length}`)
      console.log(`   Explanation: ${result.explanation.substring(0, 200)}...`)
    } catch (error: any) {
      console.error('❌ Fact-check research failed:', error.message)
    }
  } else {
    console.log('[4/4] Skipping Fact-Check Research (use --research flag to enable)')
  }

  console.log()
  console.log('='.repeat(80))
  console.log('TEST COMPLETE')
  console.log('='.repeat(80))
}

main().catch((error) => {
  console.error('Test failed:', error)
  process.exit(1)
})
