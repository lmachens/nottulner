// Import the shared database instance from src/lib/db.server.ts
import { db } from '../src/lib/db.server.js'

export { db }

export function logCron(job: string, status: string, details?: string) {
  db.run(
    `INSERT INTO cron_log (job, status, details) VALUES (?, ?, ?)`,
    [job, status, details ?? null],
  )
  const timestamp = new Date().toISOString().slice(0, 19)
  console.log(`[${timestamp}] ${job}: ${status}${details ? ` - ${details}` : ''}`)
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}
