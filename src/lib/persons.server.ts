/**
 * Person tracking and management functions
 *
 * Track actors, authors, and mentioned persons across articles, claims, and fact-checks
 */

import { db } from './db.server'
import type { Person, PersonMention, PersonWithMentions, MentionType } from './types'

// ========== Person CRUD ==========

export function getAllPersons(): PersonWithMentions[] {
  const persons = db
    .query<Person>(
      `SELECT * FROM persons
       ORDER BY mention_count DESC, last_mentioned DESC`
    )
    .all()

  return persons.map((person) => ({
    ...person,
    topics: person.topics ? JSON.parse(person.topics) : [],
  }))
}

export function getPersonById(id: number): PersonWithMentions | null {
  const person = db.query<Person>('SELECT * FROM persons WHERE id = ?').get(id)

  if (!person) return null

  const mentions = db
    .query<PersonMention>(
      `SELECT * FROM person_mentions
       WHERE person_id = ?
       ORDER BY mentioned_at DESC
       LIMIT 10`
    )
    .all(id)

  return {
    ...person,
    topics: person.topics ? JSON.parse(person.topics) : [],
    recent_mentions: mentions,
  }
}

export function getPersonByName(name: string): Person | null {
  const person = db.query<Person>('SELECT * FROM persons WHERE name = ?').get(name)

  if (!person) return null

  return {
    ...person,
    topics: person.topics ? JSON.parse(person.topics) : [],
  }
}

export function createPerson(data: {
  name: string
  role?: string
  party?: string
  organization?: string
  topics?: string[]
  notes?: string
}): number {
  const now = new Date().toISOString()

  const result = db.run(
    `INSERT INTO persons
     (name, role, party, organization, topics, notes, first_mentioned, last_mentioned, mention_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.role || null,
      data.party || null,
      data.organization || null,
      data.topics ? JSON.stringify(data.topics) : null,
      data.notes || null,
      now,
      now,
      1,
    ]
  )

  return result.lastInsertRowid as number
}

export function updatePerson(
  id: number,
  data: Partial<{
    name: string
    role: string
    party: string
    organization: string
    topics: string[]
    notes: string
  }>
): void {
  const updates: string[] = []
  const values: any[] = []

  if (data.name !== undefined) {
    updates.push('name = ?')
    values.push(data.name)
  }
  if (data.role !== undefined) {
    updates.push('role = ?')
    values.push(data.role || null)
  }
  if (data.party !== undefined) {
    updates.push('party = ?')
    values.push(data.party || null)
  }
  if (data.organization !== undefined) {
    updates.push('organization = ?')
    values.push(data.organization || null)
  }
  if (data.topics !== undefined) {
    updates.push('topics = ?')
    values.push(JSON.stringify(data.topics))
  }
  if (data.notes !== undefined) {
    updates.push('notes = ?')
    values.push(data.notes || null)
  }

  if (updates.length === 0) return

  updates.push('updated_at = ?')
  values.push(new Date().toISOString())
  values.push(id)

  db.run(`UPDATE persons SET ${updates.join(', ')} WHERE id = ?`, values)
}

export function deletePerson(id: number): void {
  db.run('DELETE FROM persons WHERE id = ?', [id])
  // Mentions are cascade deleted due to ON DELETE CASCADE
}

// ========== Mention Management ==========

export function createMention(data: {
  person_id: number
  article_id?: number
  claim_id?: number
  fact_check_id?: number
  context?: string
  quote?: string
  mention_type: MentionType
}): number {
  const result = db.run(
    `INSERT INTO person_mentions
     (person_id, article_id, claim_id, fact_check_id, context, quote, mention_type)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.person_id,
      data.article_id || null,
      data.claim_id || null,
      data.fact_check_id || null,
      data.context || null,
      data.quote || null,
      data.mention_type,
    ]
  )

  // Update person's last_mentioned and mention_count
  const now = new Date().toISOString()
  db.run(
    'UPDATE persons SET last_mentioned = ?, mention_count = mention_count + 1 WHERE id = ?',
    [now, data.person_id]
  )

  return result.lastInsertRowid as number
}

export function getMentionsForPerson(personId: number, limit = 50): PersonMention[] {
  return db
    .query<PersonMention>(
      `SELECT * FROM person_mentions
       WHERE person_id = ?
       ORDER BY mentioned_at DESC
       LIMIT ?`
    )
    .all(personId, limit)
}

export function getMentionsForArticle(articleId: number): PersonMention[] {
  return db
    .query<PersonMention>(
      `SELECT * FROM person_mentions
       WHERE article_id = ?
       ORDER BY mentioned_at DESC`
    )
    .all(articleId)
}

// ========== Smart Person Recognition ==========

/**
 * Find or create a person by name
 * Updates mention count and last_mentioned if person exists
 */
export function findOrCreatePerson(data: {
  name: string
  role?: string
  party?: string
  organization?: string
  topics?: string[]
}): number {
  // Try to find existing person
  const existing = getPersonByName(data.name)

  if (existing) {
    // Update last_mentioned and increment mention_count
    const now = new Date().toISOString()
    db.run(
      'UPDATE persons SET last_mentioned = ?, mention_count = mention_count + 1 WHERE id = ?',
      [now, existing.id!]
    )

    // Merge topics if new ones provided
    if (data.topics && data.topics.length > 0) {
      const existingTopics = existing.topics ? JSON.parse(existing.topics as string) : []
      const mergedTopics = Array.from(new Set([...existingTopics, ...data.topics]))
      db.run('UPDATE persons SET topics = ? WHERE id = ?', [
        JSON.stringify(mergedTopics),
        existing.id!,
      ])
    }

    return existing.id!
  }

  // Create new person
  return createPerson(data)
}

// ========== Statistics ==========

export function getPersonStats() {
  const total = db.query<{ count: number }>('SELECT COUNT(*) as count FROM persons').get()
    ?.count || 0

  const byRole = db
    .query<{ role: string; count: number }>(
      `SELECT role, COUNT(*) as count
       FROM persons
       WHERE role IS NOT NULL
       GROUP BY role
       ORDER BY count DESC`
    )
    .all()

  const byParty = db
    .query<{ party: string; count: number }>(
      `SELECT party, COUNT(*) as count
       FROM persons
       WHERE party IS NOT NULL
       GROUP BY party
       ORDER BY count DESC`
    )
    .all()

  const topMentioned = db
    .query<Person>(
      `SELECT * FROM persons
       ORDER BY mention_count DESC
       LIMIT 10`
    )
    .all()

  return {
    total,
    byRole,
    byParty,
    topMentioned,
  }
}
