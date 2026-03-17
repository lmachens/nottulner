/**
 * Claim Detection using Claude Code CLI
 *
 * Migrated from Anthropic API for better quality through:
 * - WebSearch for fact verification
 * - WebFetch for source checking
 * - Better reasoning through tool usage
 */

import { executeClaudeCodeJSON } from './claude-code.server'
import { createClaim, createContradiction } from './factcheck.server'
import { getAllActiveFacts } from './facts.server'
import type { Claim, ClaimType, SourceType, ContradictionSeverity } from './types'

interface DetectedClaim {
  text: string
  type: ClaimType
  context: string
  priority: number
  keywords: string[]
}

interface ClaimDetectionResult {
  claims: DetectedClaim[]
}

/**
 * Detect claims in text using Claude Code
 */
export async function detectClaimsViaClaudeCode(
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
}
`

  try {
    const result = await executeClaudeCodeJSON<ClaimDetectionResult>({
      prompt,
      systemPrompt: 'Extract factual claims from news text. Return ONLY valid JSON.',
    })

    console.log(`[Claim Detector Code] Found ${result.claims.length} claims`)

    // Save claims to database
    const claimIds: number[] = []
    for (const claim of result.claims) {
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
    console.error('[Claim Detector Code] Error:', error)
    return []
  }
}

interface ContradictionCheck {
  hasContradiction: boolean
  severity?: ContradictionSeverity
  description?: string
}

/**
 * Check for contradictions using Claude Code
 */
export async function checkContradictionsViaClaudeCode(
  claimId: number,
  claimText: string
): Promise<void> {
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

Wenn KEIN Widerspruch: { "hasContradiction": false }
`

  try {
    const result = await executeClaudeCodeJSON<ContradictionCheck>({
      prompt,
      systemPrompt: 'Check for contradictions between claims and verified facts.',
    })

    if (result.hasContradiction && result.description) {
      createContradiction({
        claim1_id: claimId,
        description: result.description,
        severity: result.severity || 'medium',
        resolved: false,
      })
      console.log(
        `[Claim Detector Code] Contradiction detected for claim ${claimId}: ${result.severity}`
      )
    }
  } catch (error) {
    console.error('[Claim Detector Code] Error checking contradictions:', error)
  }
}

interface SourceSuggestion {
  type: string
  searchTerm: string
  url?: string
}

interface SourceSuggestionsResult {
  sources: SourceSuggestion[]
}

/**
 * Research a fact-check using Claude Code with WebSearch/WebFetch
 */
export async function researchFactCheckViaClaudeCode(claim: string): Promise<{
  verdict: string
  explanation: string
  sources: Array<{ url: string; title: string; relevant_quote: string }>
  confidence: number
}> {
  const prompt = `Prüfe diese Behauptung über Nottuln und recherchiere online:

BEHAUPTUNG: "${claim}"

AUFGABEN:
1. Nutze WebSearch um nach relevanten Quellen zu suchen
2. Fetche offizielle Websites (Gemeinde Nottuln, Kreis Coesfeld, SessionNet, etc.) mit WebFetch
3. Prüfe die Behauptung gegen gefundene Fakten
4. Gib Bewertung und Quellen zurück

WICHTIG: Nutze aktiv die WebSearch und WebFetch Tools für deine Recherche!

Gib zurück als JSON:
{
  "verdict": "richtig" | "falsch" | "teilweise-richtig" | "unbelegt" | "veraltet",
  "explanation": "Ausführliche Erklärung mit Quellenbelegen...",
  "confidence": 85,
  "sources": [
    { "url": "https://...", "title": "...", "relevant_quote": "..." }
  ]
}
`

  try {
    const result = await executeClaudeCodeJSON<any>({
      prompt,
      systemPrompt:
        'You are a fact-checker. Research claims thoroughly using WebSearch and WebFetch tools.',
      timeout: 300000, // 5 minutes for research
    })

    console.log(`[Fact Check Research] Verdict: ${result.verdict} (${result.confidence}%)`)
    console.log(`[Fact Check Research] Found ${result.sources?.length || 0} sources`)

    return result
  } catch (error) {
    console.error('[Fact Check Research] Error:', error)
    throw error
  }
}
