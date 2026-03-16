/**
 * Migriert verifizierte Fakten aus verified-facts.ts in die Datenbank
 */

import { db } from '../src/lib/db.server'
import { VERIFIED_FACTS } from '../src/lib/verified-facts'

console.log(`Migriere ${VERIFIED_FACTS.length} Fakten in die Datenbank...`)

let inserted = 0
let skipped = 0

for (const fact of VERIFIED_FACTS) {
  try {
    // Prüfen ob Fakt bereits existiert (anhand topic, fact und source)
    const existing = db
      .query<{ id: number }, [string, string, string]>(
        `SELECT id FROM verified_facts WHERE topic = ? AND fact = ? AND source = ?`,
      )
      .get(fact.topic, fact.fact, fact.source)

    if (existing) {
      console.log(`  ⏭️  Überspringe: ${fact.topic} (bereits vorhanden)`)
      skipped++
      continue
    }

    // Keywords als JSON speichern
    const keywordsJson = JSON.stringify(fact.keywords)

    db.run(
      `INSERT INTO verified_facts (topic, keywords, fact, source, verified_date, active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [fact.topic, keywordsJson, fact.fact, fact.source, fact.date],
    )

    console.log(`  ✅ Eingefügt: ${fact.topic}`)
    inserted++
  } catch (err: any) {
    console.error(`  ❌ Fehler bei ${fact.topic}:`, err.message)
  }
}

console.log(`\n=== MIGRATION ABGESCHLOSSEN ===`)
console.log(`  Eingefügt: ${inserted}`)
console.log(`  Übersprungen: ${skipped}`)
console.log(`  Gesamt: ${VERIFIED_FACTS.length}`)

// Statistik anzeigen
const stats = db
  .query<{ topic: string; count: number }>(
    `SELECT topic, COUNT(*) as count FROM verified_facts WHERE active = 1 GROUP BY topic ORDER BY count DESC`,
  )
  .all()

console.log(`\n=== FAKTEN PRO THEMA ===`)
stats.forEach((s) => {
  console.log(`  ${s.topic}: ${s.count}`)
})
