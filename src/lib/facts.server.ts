/**
 * Datenbank-basierte Fakten-Verwaltung
 * Ersetzt das dateibasierte System aus verified-facts.ts
 */

import { db } from './db.server'

export interface VerifiedFact {
  id?: number
  topic: string
  keywords: string[]
  fact: string
  source: string
  verified_date: string
  active?: boolean
}

interface DBVerifiedFact {
  id: number
  topic: string
  keywords: string // JSON
  fact: string
  source: string
  verified_date: string
  active: number
}

/**
 * Findet relevante Fakten basierend auf Keywords im Text
 */
export function findRelevantFactsFromDB(text: string): VerifiedFact[] {
  const lowerText = text.toLowerCase()

  // Alle aktiven Fakten holen
  const allFacts = db
    .query<DBVerifiedFact>('SELECT * FROM verified_facts WHERE active = 1')
    .all()

  // Fakten filtern, deren Keywords im Text vorkommen
  const relevant = allFacts.filter((dbFact) => {
    const keywords = JSON.parse(dbFact.keywords) as string[]
    return keywords.some((kw) => lowerText.includes(kw.toLowerCase()))
  })

  // In VerifiedFact-Format konvertieren
  return relevant.map((dbFact) => ({
    id: dbFact.id,
    topic: dbFact.topic,
    keywords: JSON.parse(dbFact.keywords),
    fact: dbFact.fact,
    source: dbFact.source,
    verified_date: dbFact.verified_date,
    active: dbFact.active === 1,
  }))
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
  const dbFacts = db.query<DBVerifiedFact>('SELECT * FROM verified_facts WHERE active = 1').all()

  return dbFacts.map((dbFact) => ({
    id: dbFact.id,
    topic: dbFact.topic,
    keywords: JSON.parse(dbFact.keywords),
    fact: dbFact.fact,
    source: dbFact.source,
    verified_date: dbFact.verified_date,
    active: dbFact.active === 1,
  }))
}

/**
 * Gibt Fakten nach Thema zurück
 */
export function getFactsByTopic(topic: string): VerifiedFact[] {
  const dbFacts = db
    .query<DBVerifiedFact>('SELECT * FROM verified_facts WHERE topic = ? AND active = 1')
    .all(topic)

  return dbFacts.map((dbFact) => ({
    id: dbFact.id,
    topic: dbFact.topic,
    keywords: JSON.parse(dbFact.keywords),
    fact: dbFact.fact,
    source: dbFact.source,
    verified_date: dbFact.verified_date,
    active: dbFact.active === 1,
  }))
}

/**
 * Fügt einen neuen Fakt hinzu
 */
export function addFact(fact: Omit<VerifiedFact, 'id' | 'active'>): number {
  const keywordsJson = JSON.stringify(fact.keywords)

  const result = db.run(
    `INSERT INTO verified_facts (topic, keywords, fact, source, verified_date, active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [fact.topic, keywordsJson, fact.fact, fact.source, fact.verified_date],
  )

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
  db.run('UPDATE verified_facts SET active = 0, updated_at = datetime("now") WHERE id = ?', [id])
}

/**
 * Aktiviert einen Fakt
 */
export function activateFact(id: number): void {
  db.run('UPDATE verified_facts SET active = 1, updated_at = datetime("now") WHERE id = ?', [id])
}

/**
 * Löscht einen Fakt permanent
 */
export function deleteFact(id: number): void {
  db.run('DELETE FROM verified_facts WHERE id = ?', [id])
}

/**
 * Statistiken über Fakten
 */
export function getFactStats(): { topic: string; count: number }[] {
  return db
    .query<{ topic: string; count: number }>(
      'SELECT topic, COUNT(*) as count FROM verified_facts WHERE active = 1 GROUP BY topic ORDER BY count DESC',
    )
    .all()
}
