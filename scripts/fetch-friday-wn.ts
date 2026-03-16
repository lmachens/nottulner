/**
 * Holt die WN-Ausgabe vom Freitag, 14. März 2026
 * und zeigt eine Übersicht der Artikel
 */

import { getFullArticles } from '../src/sources/wn-epaper'

const data = await getFullArticles('5466')

console.log('Datum:', data.date)
console.log('Anzahl Artikel:', data.articles.length)
console.log('\n=== ARTIKEL-ÜBERSICHT ===\n')

data.articles.forEach((a, i) => {
  console.log(`${i + 1}. [S.${a.page}] ${a.supertitle ? a.supertitle + ': ' : ''}${a.title}`)
  console.log(`   Kategorie: ${a.category || 'n/a'}`)
  console.log(`   Text (erste 200 Zeichen): ${a.content_text.substring(0, 200)}...`)
  console.log('')
})
