/**
 * Automatischer Faktencheck für Priority 5 Claims
 *
 * Dieser Cron-Job:
 * 1. Findet alle Priority 5 Claims mit Status "detected"
 * 2. Recherchiert automatisch via Claude Code
 * 3. Erstellt Faktenchecks mit Quellenvalidierung
 * 4. Loggt Ergebnisse
 *
 * Nutzung: bun run cron/auto-factcheck.ts
 */

import { db, logCron } from './lib'
import { createFactCheckFromClaim } from '../src/lib/factcheck.server'

async function main() {
  console.log(`[auto-factcheck] Start ${new Date().toISOString()}`)

  // Finde alle Priority 5 Claims mit Status "detected"
  const highPriorityClaims = db
    .query<{ id: number; text: string; priority: number }>(
      `SELECT id, text, priority FROM claims
       WHERE priority >= 5 AND status = 'detected'
       ORDER BY detected_at DESC
       LIMIT 10`
    )
    .all()

  if (highPriorityClaims.length === 0) {
    console.log('[auto-factcheck] Keine Priority 5 Claims gefunden')
    logCron('auto-factcheck', 'ok', 'Keine Claims zu prüfen')
    return
  }

  console.log(`[auto-factcheck] ${highPriorityClaims.length} Priority 5 Claims gefunden`)

  let successCount = 0
  let failureCount = 0
  const errors: string[] = []

  for (const claim of highPriorityClaims) {
    console.log(`[auto-factcheck] Prüfe Claim ${claim.id}: "${claim.text.substring(0, 80)}..."`)

    try {
      const factCheckId = await createFactCheckFromClaim(claim.id)
      console.log(`[auto-factcheck] ✅ Faktencheck ${factCheckId} für Claim ${claim.id} erstellt`)
      successCount++
    } catch (error: any) {
      console.error(`[auto-factcheck] ❌ Fehler bei Claim ${claim.id}:`, error.message)
      errors.push(`Claim ${claim.id}: ${error.message}`)
      failureCount++
    }
  }

  console.log(`[auto-factcheck] Abgeschlossen: ${successCount} erfolgreich, ${failureCount} Fehler`)

  if (errors.length > 0) {
    logCron(
      'auto-factcheck',
      'warning',
      `${successCount}/${highPriorityClaims.length} erfolgreich. Fehler: ${errors.join('; ')}`
    )
  } else {
    logCron('auto-factcheck', 'ok', `${successCount} Faktenchecks erstellt`)
  }
}

main().catch((err) => {
  console.error('[auto-factcheck] Fehler:', err.message)
  logCron('auto-factcheck', 'error', err.message)
  process.exit(1)
})
