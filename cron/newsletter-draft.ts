/**
 * Newsletter-Draft generieren: Sammelt die Artikel der letzten 7 Tage
 * und loggt eine Zusammenfassung. Der eigentliche Versand erfolgt manuell
 * über die Admin-UI.
 *
 * Nutzung: bun run cron/newsletter-draft.ts
 * Cron:    0 8 * * 5  (Freitag 8 Uhr)
 */

import { db, logCron } from './lib'

function main() {
  const articles = db
    .query<{ id: number; title: string; category: string }, []>(
      `SELECT id, title, category FROM articles
       WHERE status = 'published'
         AND published_at >= datetime('now', '-7 days')
       ORDER BY published_at DESC`,
    )
    .all()

  if (articles.length === 0) {
    logCron('newsletter-draft', 'skip', 'Keine Artikel in den letzten 7 Tagen')
    return
  }

  const subscriberCount = db
    .query<{ count: number }, []>(
      `SELECT COUNT(*) as count FROM subscribers WHERE confirmed = 1 AND unsubscribed_at IS NULL`,
    )
    .get()!.count

  logCron(
    'newsletter-draft',
    'ready',
    `${articles.length} Artikel für ${subscriberCount} Abonnenten bereit. Artikel: ${articles.map((a) => a.title).join(', ')}`,
  )
}

main()
