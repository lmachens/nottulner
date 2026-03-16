/**
 * Seed-Script: Alle relevanten Nottuln Quellen in die DB eintragen.
 *
 * Nutzung: bun run scripts/seed-sources.ts
 */

import { Database } from 'bun:sqlite'

const db = new Database('nottuln-news.db')

const sources = [
  // Gemeinde & Verwaltung
  { name: 'Gemeinde Nottuln', type: 'website', url: 'https://www.nottuln.de' },
  { name: 'Nottuln Windenergie', type: 'website', url: 'https://www.nottuln.de/leben-in-nottuln/klimaschutz-energie-umwelt/windenergie-nottuln' },
  { name: 'SessionNet Nottuln', type: 'sessionnet', url: 'https://www.nottuln.de/sessionnet/sessionnetbi/' },

  // Parteien
  { name: 'Grüne Nottuln', type: 'website', url: 'https://gruene-nottuln.de' },
  { name: 'SPD Nottuln', type: 'website', url: 'https://spd-nottuln.de' },
  { name: 'UBG Nottuln', type: 'website', url: 'https://ubg-nottuln.de' },
  { name: 'CDU Kreisverband Coesfeld', type: 'website', url: 'https://www.cdu-coe.de' },

  // Lokalpresse
  { name: 'nottuln.info', type: 'website', url: 'https://nottuln.info' },

  // Meinungsportale / Initiativen
  { name: 'Blickpunkt Nottuln', type: 'website', url: 'https://nottuln-blickpunkt.de' },
  { name: 'Windsinn Nottuln', type: 'website', url: 'https://windsinn-nottuln.info' },

  // Überregional mit Nottuln-Bezug
  { name: 'Kreis Coesfeld', type: 'website', url: 'https://www.kreis-coesfeld.de' },

  // Vereine
  { name: 'Hummelbierk Nottuln', type: 'website', url: 'https://www.hummelbierk-nottuln.de' },
  { name: 'MGV Nottuln', type: 'website', url: 'https://www.mgv-nottuln.de' },
]

let added = 0
let skipped = 0

for (const s of sources) {
  const existing = db
    .query('SELECT id FROM sources WHERE url = ?')
    .get(s.url)

  if (existing) {
    console.log(`  Übersprungen: ${s.name} (bereits vorhanden)`)
    skipped++
    continue
  }

  db.run(
    `INSERT INTO sources (name, type, url, check_interval, active) VALUES (?, ?, ?, ?, 1)`,
    [s.name, s.type, s.url, 120],
  )
  console.log(`  + ${s.name} (${s.type})`)
  added++
}

console.log(`\nFertig: ${added} hinzugefügt, ${skipped} übersprungen.`)
