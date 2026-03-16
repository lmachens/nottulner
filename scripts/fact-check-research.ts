/**
 * Faktencheck mit Live-Recherche via claude -p
 *
 * Nutzung: bun run scripts/fact-check-research.ts <article-id>
 */

import { db } from '../src/lib/db'
import { runFactCheck } from '../src/lib/verified-facts'

const articleId = Number(process.argv[2])
if (!articleId) {
  console.error('Usage: bun run scripts/fact-check-research.ts <article-id>')
  process.exit(1)
}

const article = db
  .query<{ id: number; title: string; content: string; sources: string | null }, [number]>(
    'SELECT id, title, content, sources FROM articles WHERE id = ?',
  )
  .get(articleId)

if (!article) {
  console.error(`Artikel ${articleId} nicht gefunden`)
  process.exit(1)
}

console.log(`[fact-check] Artikel: "${article.title}"`)
console.log(`[fact-check] Starte Faktencheck mit Live-Recherche (ca. 2 Min.)...\n`)

try {
  const result = await runFactCheck(article.title, article.content, article.sources)
  console.log(result.result)
  db.run('UPDATE articles SET fact_check = ? WHERE id = ?', [result.result, article.id])
  console.log(`\n[fact-check] Ergebnis in DB gespeichert.`)
} catch (e: any) {
  console.error(`[fact-check] Fehler: ${e.message}`)
  process.exit(1)
}
