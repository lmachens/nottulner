/**
 * Automatic Claim Detection using Claude
 */

import Anthropic from '@anthropic-ai/sdk'
import { env } from './env.server'
import { createClaim, createContradiction } from './factcheck.server'
import { getAllActiveFacts } from './facts.server'
import type { Claim, ClaimType, SourceType } from './types'

const anthropic = new Anthropic({
  apiKey: env.ANTHROPIC_API_KEY,
})

interface DetectedClaim {
  text: string
  type: ClaimType
  context: string
  priority: number
  keywords: string[]
}

/**
 * Detects claims in article text using Claude
 */
export async function detectClaimsInText(
  text: string,
  articleId?: number,
  sourceType: SourceType = 'wn_article'
): Promise<number[]> {
  const prompt = `Analysiere folgenden Text und extrahiere ALLE überprüfbaren Behauptungen.

TEXT:
${text}

Finde Behauptungen in folgenden Kategorien:
1. **number**: Konkrete Zahlen, Beträge, Prozente (z.B. "200.000€", "50%", "100 Teilnehmer")
2. **fact**: Überprüfbare Fakten (z.B. "Der Rat hat beschlossen...", "Die Gemeinde plant...")
3. **quote**: Direkte Zitate von Personen
4. **prediction**: Vorhersagen oder Prognosen
5. **opinion**: Meinungen (nur wenn als Fakt dargestellt)

Für jede Behauptung bestimme:
- **text**: Die genaue Behauptung
- **type**: Kategorie (number/fact/quote/prediction/opinion)
- **context**: Kontext (1-2 Sätze drumherum)
- **priority**: 1-5 (5 = sehr wichtig, 1 = unwichtig)
- **keywords**: Relevante Schlagwörter (z.B. ["windkraft", "bürgerbeteiligung"])

Ignoriere:
- Allgemeine Aussagen ohne konkrete Behauptung
- Offensichtlich subjektive Meinungen (außer wenn als Fakt dargestellt)
- Wiederholungen

Antworte im JSON-Format:
{
  "claims": [
    {
      "text": "Die Gemeinde hat 200.000€ investiert",
      "type": "number",
      "context": "Im Rahmen des Windkraft-Projekts...",
      "priority": 5,
      "keywords": ["gemeinde", "investition", "windkraft"]
    }
  ]
}`

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4000,
      messages: [{ role: 'user', content: prompt }],
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      console.error('[claim-detector] Unexpected response type')
      return []
    }

    // Extract JSON from response
    const jsonMatch = content.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error('[claim-detector] No JSON found in response')
      return []
    }

    const result = JSON.parse(jsonMatch[0])
    const detectedClaims: DetectedClaim[] = result.claims || []

    console.log(`[claim-detector] Found ${detectedClaims.length} claims`)

    // Save claims to database
    const claimIds: number[] = []
    for (const claim of detectedClaims) {
      const claimData: Omit<Claim, 'id' | 'detected_at'> = {
        text: claim.text,
        context: claim.context,
        source_article_id: articleId,
        source_type: sourceType,
        claim_type: claim.type,
        keywords: JSON.stringify(claim.keywords),
        status: 'detected',
        priority: claim.priority,
      }

      const id = createClaim(claimData)
      claimIds.push(id)
    }

    return claimIds
  } catch (error) {
    console.error('[claim-detector] Error detecting claims:', error)
    return []
  }
}

/**
 * Checks for contradictions between a claim and existing verified facts
 */
export async function checkForContradictions(claimId: number, claimText: string): Promise<void> {
  const facts = getAllActiveFacts()

  // Get relevant facts based on keywords
  const relevantFacts = facts.filter((fact) => {
    const claimLower = claimText.toLowerCase()
    return fact.keywords.some((kw) => claimLower.includes(kw.toLowerCase()))
  })

  if (relevantFacts.length === 0) {
    return
  }

  const factsContext = relevantFacts
    .map((f) => `- ${f.fact} (Quelle: ${f.source}, ${f.verified_date})`)
    .join('\n')

  const prompt = `Prüfe ob folgende Behauptung mit den verifizierten Fakten übereinstimmt oder ihnen widerspricht.

BEHAUPTUNG:
"${claimText}"

VERIFIZIERTE FAKTEN:
${factsContext}

Analysiere:
1. Gibt es Widersprüche?
2. Wenn ja, wie schwerwiegend? (low/medium/high/critical)
3. Was genau widerspricht sich?

Antworte im JSON-Format:
{
  "hasContradiction": true/false,
  "severity": "low|medium|high|critical",
  "description": "Detaillierte Beschreibung des Widerspruchs"
}

Wenn KEIN Widerspruch: { "hasContradiction": false }`

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    })

    const content = response.content[0]
    if (content.type !== 'text') return

    const jsonMatch = content.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return

    const result = JSON.parse(jsonMatch[0])

    if (result.hasContradiction) {
      createContradiction({
        claim1_id: claimId,
        description: result.description,
        severity: result.severity || 'medium',
        resolved: false,
      })
      console.log(`[claim-detector] Contradiction detected for claim ${claimId}: ${result.severity}`)
    }
  } catch (error) {
    console.error('[claim-detector] Error checking contradictions:', error)
  }
}

/**
 * Suggests sources for researching a claim
 */
export async function suggestSources(claimText: string): Promise<string[]> {
  const prompt = `Für folgende Behauptung über Nottuln: Welche Quellen könnten zur Überprüfung genutzt werden?

BEHAUPTUNG:
"${claimText}"

Verfügbare Quellen-Typen:
- SessionNet (Ratssitzungen, Beschlüsse)
- Gemeinde Nottuln Website
- NRW Open Data
- Gesetzestexte (BauGB, etc.)
- Westfälische Nachrichten Archiv

Antworte mit JSON-Array von konkreten Such-URLs oder Suchbegriffen:
{
  "sources": [
    {
      "type": "sessionnet",
      "searchTerm": "Windkraft",
      "url": "https://sessionnet.krz.de/nottuln/bi/vo020.asp"
    }
  ]
}`

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    })

    const content = response.content[0]
    if (content.type !== 'text') return []

    const jsonMatch = content.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return []

    const result = JSON.parse(jsonMatch[0])
    return result.sources || []
  } catch (error) {
    console.error('[claim-detector] Error suggesting sources:', error)
    return []
  }
}
