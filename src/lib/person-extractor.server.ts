/**
 * Person extraction from articles using Claude Code
 *
 * Automatically identifies and extracts persons mentioned in articles
 */

import { executeClaudeCodeJSON } from './claude-code.server'
import { findOrCreatePerson, createMention } from './persons.server'
import type { MentionType } from './types'

interface ExtractedPerson {
  name: string
  role?: string
  party?: string
  organization?: string
  quotes: string[]
  mention_type: MentionType
  context: string
}

interface PersonExtractionResult {
  persons: ExtractedPerson[]
}

/**
 * Extract persons from article text using Claude Code
 */
export async function extractPersonsFromArticle(
  articleText: string,
  articleTitle: string
): Promise<PersonExtractionResult> {
  const prompt = `
Analysiere diesen Artikel aus den Westfälischen Nachrichten über Nottuln und extrahiere ALLE erwähnten Personen.

ARTIKEL-TITEL: "${articleTitle}"

ARTIKEL-TEXT:
${articleText}

AUFGABE:
Identifiziere alle Personen, die im Artikel erwähnt werden. Kategorisiere sie wie folgt:

1. **statement** - Person macht eine Aussage oder äußert sich aktiv
2. **quote** - Person wird direkt zitiert (erkennbar an Anführungszeichen)
3. **subject** - Person ist Gegenstand der Berichterstattung
4. **author** - Person hat etwas geschrieben (z.B. Leserbriefautor)
5. **source** - Person dient als Quelle oder wurde kontaktiert

WICHTIG:
- Extrahiere den vollständigen Namen (Vor- und Nachname wenn verfügbar)
- Identifiziere Funktion/Rolle (z.B. "Bürgermeister", "Ratsmitglied", "Leserbriefschreiber")
- Identifiziere Partei wenn erwähnt (z.B. "CDU", "SPD", "Grüne", "UBG")
- Identifiziere Organization wenn erwähnt (z.B. "Gemeinde Nottuln", "Windpark GmbH")
- Extrahiere alle direkten Zitate der Person
- Gib Kontext zur Erwähnung (1-2 Sätze)

AUSGABEFORMAT (strikt als JSON):
{
  "persons": [
    {
      "name": "Dr. Maria Schmidt",
      "role": "Bürgermeisterin",
      "party": "CDU",
      "organization": "Gemeinde Nottuln",
      "quotes": ["Wir müssen das Beste für Nottuln tun"],
      "mention_type": "statement",
      "context": "Bürgermeisterin Schmidt äußerte sich zur geplanten Windkraftanlage."
    }
  ]
}

WICHTIG: Gib NUR valides JSON zurück, keine Markdown-Formatierung, keine Erklärungen.
`

  try {
    const result = await executeClaudeCodeJSON<PersonExtractionResult>({
      prompt,
      context: 'Person extraction from Nottuln local news article',
      systemPrompt:
        'You are a precise information extractor. Return ONLY valid JSON without any markdown formatting.',
    })

    console.log(`[Person Extractor] Found ${result.persons.length} persons in article`)
    return result
  } catch (error) {
    console.error('[Person Extractor] Error:', error)
    return { persons: [] }
  }
}

/**
 * Extract persons and save them to database with mentions
 */
export async function extractAndSavePersons(
  articleId: number,
  articleText: string,
  articleTitle: string
): Promise<number> {
  const { persons } = await extractPersonsFromArticle(articleText, articleTitle)

  let savedCount = 0

  for (const person of persons) {
    try {
      // Find or create person
      const personId = findOrCreatePerson({
        name: person.name,
        role: person.role,
        party: person.party,
        organization: person.organization,
        topics: ['nottuln'], // Can be enhanced with topic detection
      })

      // Create mention
      createMention({
        person_id: personId,
        article_id: articleId,
        context: person.context,
        quote: person.quotes.length > 0 ? person.quotes[0] : undefined,
        mention_type: person.mention_type,
      })

      savedCount++
    } catch (error) {
      console.error(`[Person Extractor] Error saving person "${person.name}":`, error)
    }
  }

  console.log(`[Person Extractor] Saved ${savedCount}/${persons.length} persons for article ${articleId}`)
  return savedCount
}

/**
 * Extract persons from claim text
 */
export async function extractPersonsFromClaim(
  claimId: number,
  claimText: string,
  claimContext?: string
): Promise<number> {
  const fullText = claimContext ? `${claimContext}\n\nBEHAUPTUNG: ${claimText}` : claimText

  const prompt = `
Analysiere diese Behauptung und extrahiere erwähnte Personen:

${fullText}

Gib zurück als JSON:
{
  "persons": [
    {
      "name": "Name der Person",
      "role": "Funktion",
      "party": "Partei (falls erwähnt)",
      "organization": "Organisation (falls erwähnt)",
      "quotes": [],
      "mention_type": "subject",
      "context": "Kontext der Erwähnung"
    }
  ]
}
`

  try {
    const result = await executeClaudeCodeJSON<PersonExtractionResult>({
      prompt,
      systemPrompt: 'Return ONLY valid JSON.',
    })

    let savedCount = 0

    for (const person of result.persons) {
      const personId = findOrCreatePerson({
        name: person.name,
        role: person.role,
        party: person.party,
        organization: person.organization,
      })

      createMention({
        person_id: personId,
        claim_id: claimId,
        context: person.context,
        mention_type: person.mention_type,
      })

      savedCount++
    }

    return savedCount
  } catch (error) {
    console.error('[Person Extractor] Error extracting from claim:', error)
    return 0
  }
}
