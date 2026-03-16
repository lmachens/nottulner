/**
 * Test-Script für Claim Detection
 *
 * Usage: bun run scripts/test-claim-detection.ts
 */

import { detectClaimsInText, checkForContradictions } from '../src/lib/claim-detector.server'
import { getAllClaims } from '../src/lib/factcheck.server'

const testText = `
Nottuln investiert 200.000 Euro in Windkraft

Die Gemeinde Nottuln hat beschlossen, 200.000 Euro in das Windkraft-Projekt am Roruper Berg zu investieren.
Bürgermeister Dr. Dietmar Thönnes erklärte: "Dies ist ein wichtiger Schritt für unsere Energiewende vor Ort."

Von der Bürgerbeteiligung wurden bereits 500.000 Euro gezeichnet, wie die Gemeinde mitteilte.
Insgesamt sollen 5 Windkraftanlagen entstehen.

Ein Anwohner äußerte Bedenken: "Die Windräder stehen viel zu nah an unserem Ort."
Nach Angaben der Bürgerinitiative "Windkraft Ja!" würden die Anlagen mindestens 1.000 Meter Abstand haben.
`

async function main() {
  console.log('🔍 Teste Claim Detection...\n')
  console.log('Text:')
  console.log(testText)
  console.log('\n' + '='.repeat(80) + '\n')

  const claimIds = await detectClaimsInText(testText, undefined, 'wn_article')

  console.log(`\n✅ ${claimIds.length} Claims erkannt\n`)

  const claims = getAllClaims('detected')
  const detectedClaims = claims.filter((c: any) => claimIds.includes(c.id))

  detectedClaims.forEach((claim: any, i: number) => {
    console.log(`${i + 1}. [${claim.claim_type}] Priorität ${claim.priority}`)
    console.log(`   ${claim.text}`)
    if (claim.keywords) {
      const kw = JSON.parse(claim.keywords)
      console.log(`   Keywords: ${kw.join(', ')}`)
    }
    console.log()
  })

  // Test Widerspruchs-Prüfung
  console.log('🔍 Prüfe Widersprüche...\n')
  for (const claimId of claimIds) {
    const claim = claims.find((c: any) => c.id === claimId)
    if (claim) {
      await checkForContradictions(claimId, claim.text)
    }
  }

  console.log('✅ Fertig!')
}

main().catch(console.error)
