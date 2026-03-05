/**
 * Partei-Websites und Gemeinde-Website auf Änderungen prüfen.
 * Bei Änderung: source_data-Eintrag anlegen + optional KI-Draft generieren.
 *
 * Nutzung: bun run cron/check-websites.ts
 * Cron:    0 */2 * * *  (alle 2 Stunden)
 */

import { db, logCron, slugify } from './lib'
import { createHash } from 'crypto'

interface Source {
  id: number
  name: string
  type: string
  url: string
  last_hash: string | null
  config: string | null
}

async function fetchAndHash(url: string): Promise<{ content: string; hash: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Nottulner/1.0 (Lokalnachrichten)' },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return null
    const content = await res.text()
    const hash = createHash('sha256').update(content).digest('hex')
    return { content, hash }
  } catch {
    return null
  }
}

async function main() {
  const sources = db
    .query<Source, []>(
      `SELECT id, name, type, url, last_hash, config
       FROM sources WHERE active = 1 AND type IN ('website', 'rss')`,
    )
    .all()

  if (sources.length === 0) {
    logCron('check-websites', 'skip', 'Keine aktiven Website-Quellen konfiguriert')
    return
  }

  let changed = 0
  let errors = 0

  for (const source of sources) {
    const result = await fetchAndHash(source.url)

    if (!result) {
      logCron('check-websites', 'error', `Fetch fehlgeschlagen: ${source.name} (${source.url})`)
      errors++
      continue
    }

    if (result.hash === source.last_hash) {
      continue // Keine Änderung
    }

    // Änderung erkannt
    db.run(
      `INSERT INTO source_data (source, external_id, raw_data)
       VALUES (?, ?, ?)`,
      [source.name, source.url, JSON.stringify({ content: result.content.slice(0, 50000), hash: result.hash })],
    )
    db.run(`UPDATE sources SET last_hash = ? WHERE id = ?`, [result.hash, source.id])

    changed++
    logCron('check-websites', 'change', `${source.name}: Änderung erkannt`)
  }

  logCron(
    'check-websites',
    'done',
    `${sources.length} Quellen geprüft, ${changed} Änderungen, ${errors} Fehler`,
  )
}

main().catch((e) => {
  logCron('check-websites', 'error', String(e))
  process.exit(1)
})
