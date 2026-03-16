/**
 * Datenbank-basierte Fakten-Verwaltung
 * Ersetzt das dateibasierte System aus verified-facts.ts
 */

import { db } from './db.server'
import type { VerifiedFact } from './types'

interface DBVerifiedFact {
  id: number
  topic: string
  keywords: string // JSON
  fact: string
  source: string
  verified_date: string
  active: number
}

// Prepared statements for better performance
const getAllActiveFactsStmt = db.query<DBVerifiedFact>('SELECT * FROM verified_facts WHERE active = 1')
const getFactsByTopicStmt = db.query<DBVerifiedFact>('SELECT * FROM verified_facts WHERE topic = ? AND active = 1')
const getFactStatsStmt = db.query<{ topic: string; count: number }>('SELECT topic, COUNT(*) as count FROM verified_facts WHERE active = 1 GROUP BY topic ORDER BY count DESC')
const insertFactStmt = db.prepare('INSERT INTO verified_facts (topic, keywords, fact, source, verified_date, active) VALUES (?, ?, ?, ?, ?, 1)')
const deactivateFactStmt = db.prepare('UPDATE verified_facts SET active = 0, updated_at = datetime("now") WHERE id = ?')
const activateFactStmt = db.prepare('UPDATE verified_facts SET active = 1, updated_at = datetime("now") WHERE id = ?')
const deleteFactStmt = db.prepare('DELETE FROM verified_facts WHERE id = ?')

/**
 * Converts DB fact to VerifiedFact
 */
function dbFactToVerifiedFact(dbFact: DBVerifiedFact): VerifiedFact {
  return {
    id: dbFact.id,
    topic: dbFact.topic,
    keywords: JSON.parse(dbFact.keywords),
    fact: dbFact.fact,
    source: dbFact.source,
    verified_date: dbFact.verified_date,
    active: dbFact.active === 1,
  }
}

/**
 * Findet relevante Fakten basierend auf Keywords im Text
 */
export function findRelevantFactsFromDB(text: string): VerifiedFact[] {
  const lowerText = text.toLowerCase()

  // Alle aktiven Fakten holen (using prepared statement)
  const allFacts = getAllActiveFactsStmt.all()

  // Fakten filtern, deren Keywords im Text vorkommen
  const relevant = allFacts.filter((dbFact) => {
    const keywords = JSON.parse(dbFact.keywords) as string[]
    return keywords.some((kw) => lowerText.includes(kw.toLowerCase()))
  })

  // In VerifiedFact-Format konvertieren
  return relevant.map(dbFactToVerifiedFact)
}

/**
 * Formatiert Fakten für Claude-Prompt
 */
export function formatFactsForPrompt(facts: VerifiedFact[]): string {
  if (facts.length === 0) {
    return ''
  }

  const grouped = facts.reduce(
    (acc, f) => {
      if (!acc[f.topic]) acc[f.topic] = []
      acc[f.topic].push(f)
      return acc
    },
    {} as Record<string, VerifiedFact[]>,
  )

  let output = '## VERIFIZIERTE FAKTEN FÜR KONTEXT\n\n'
  output += 'Diese Fakten sind verifiziert und können als zusätzliche Informationen verwendet werden:\n\n'

  for (const [topic, topicFacts] of Object.entries(grouped)) {
    output += `### ${topic.toUpperCase()}\n\n`
    topicFacts.forEach((f) => {
      output += `**Fakt**: ${f.fact}\n`
      output += `**Quelle**: ${f.source} (${f.verified_date})\n\n`
    })
  }

  return output
}

/**
 * Gibt alle aktiven Fakten zurück
 */
export function getAllActiveFacts(): VerifiedFact[] {
  return getAllActiveFactsStmt.all().map(dbFactToVerifiedFact)
}

/**
 * Gibt Fakten nach Thema zurück
 */
export function getFactsByTopic(topic: string): VerifiedFact[] {
  return getFactsByTopicStmt.all(topic).map(dbFactToVerifiedFact)
}

/**
 * Fügt einen neuen Fakt hinzu
 */
export function addFact(fact: Omit<VerifiedFact, 'id' | 'active'>): number {
  const keywordsJson = JSON.stringify(fact.keywords)
  const result = insertFactStmt.run(fact.topic, keywordsJson, fact.fact, fact.source, fact.verified_date)
  return result.lastInsertRowid as number
}

/**
 * Aktualisiert einen Fakt
 */
export function updateFact(id: number, updates: Partial<Omit<VerifiedFact, 'id'>>): void {
  const fields: string[] = []
  const values: any[] = []

  if (updates.topic !== undefined) {
    fields.push('topic = ?')
    values.push(updates.topic)
  }
  if (updates.keywords !== undefined) {
    fields.push('keywords = ?')
    values.push(JSON.stringify(updates.keywords))
  }
  if (updates.fact !== undefined) {
    fields.push('fact = ?')
    values.push(updates.fact)
  }
  if (updates.source !== undefined) {
    fields.push('source = ?')
    values.push(updates.source)
  }
  if (updates.verified_date !== undefined) {
    fields.push('verified_date = ?')
    values.push(updates.verified_date)
  }
  if (updates.active !== undefined) {
    fields.push('active = ?')
    values.push(updates.active ? 1 : 0)
  }

  if (fields.length === 0) return

  fields.push('updated_at = datetime("now")')
  values.push(id)

  db.run(`UPDATE verified_facts SET ${fields.join(', ')} WHERE id = ?`, values)
}

/**
 * Deaktiviert einen Fakt (soft delete)
 */
export function deactivateFact(id: number): void {
  deactivateFactStmt.run(id)
}

/**
 * Aktiviert einen Fakt
 */
export function activateFact(id: number): void {
  activateFactStmt.run(id)
}

/**
 * Löscht einen Fakt permanent
 */
export function deleteFact(id: number): void {
  deleteFactStmt.run(id)
}

/**
 * Statistiken über Fakten
 */
export function getFactStats(): { topic: string; count: number }[] {
  return getFactStatsStmt.all()
}
