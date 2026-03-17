/**
 * Fact-Checking System - Database API Layer
 *
 * Includes automatic research via Claude Code with strict source rules
 */

import { db } from './db.server'
import { executeClaudeCodeJSON } from './claude-code.server'
import { FACTCHECK_RESEARCH_PROMPT, SOURCE_CATEGORIES } from './factcheck-rules'
import type {
  FactCheck,
  Claim,
  FactTimeline,
  Contradiction,
  FactSubmission,
  SourceResearch,
} from './types'

// ============================================================================
// FACT-CHECK RESEARCH (Claude Code Integration)
// ============================================================================

export interface FactCheckSource {
  title: string
  url: string
  publisher: string
  date: string
  accessed: string
  tier: keyof typeof SOURCE_CATEGORIES
  quote?: string
  reliability_note?: string
}

export interface FactCheckResearchResult {
  verdict: 'richtig' | 'falsch' | 'teilweise-richtig' | 'unbelegt' | 'veraltet' | 'kontext-fehlt'
  confidence: number
  claim: string
  explanation: string
  sources: FactCheckSource[]
  context?: string
  related_facts?: number[]
  keywords?: string[]
}

/**
 * Führt automatische Faktencheck-Recherche via Claude Code durch
 */
export async function researchFactCheck(claimText: string): Promise<FactCheckResearchResult> {
  console.log('[FactCheck Research] Starting research for:', claimText.substring(0, 100))

  const prompt = `${FACTCHECK_RESEARCH_PROMPT}

## Zu prüfende Behauptung

"${claimText}"

Führe eine gründliche Recherche durch. Nutze WebSearch und WebFetch, um Primärquellen zu finden.

Wichtig:
- Bevorzuge Tier-1 Quellen (Behörden, offizielle Dokumente)
- Bei lokalen Themen: Prüfe SessionNet Nottuln, Gemeinde-Website
- Bei Zahlen: Finde die Primärquelle
- Bei WN-Artikeln: Prüfe Aktualität, suche Primärquelle

Gib deine Recherche als JSON zurück (siehe Format oben).`

  try {
    const result = await executeClaudeCodeJSON<FactCheckResearchResult>({
      prompt,
      timeout: 600000, // 10 Minuten für gründliche Recherche
    })

    console.log(`[FactCheck Research] Completed with verdict: ${result.verdict} (confidence: ${result.confidence}%)`)
    console.log(`[FactCheck Research] Found ${result.sources.length} sources`)

    return result
  } catch (error: any) {
    console.error('[FactCheck Research] Error:', error.message)
    throw new Error(`Faktencheck-Recherche fehlgeschlagen: ${error.message}`)
  }
}

/**
 * Erstellt einen Faktencheck aus einem Claim
 */
export async function createFactCheckFromClaim(claimId: number): Promise<number> {
  // Hole Claim aus Datenbank
  const claim = db.query<{
    id: number
    text: string
    source_article_id: number | null
    source_type: string
  }>('SELECT id, text, source_article_id, source_type FROM claims WHERE id = ?').get(claimId)

  if (!claim) {
    throw new Error(`Claim ${claimId} nicht gefunden`)
  }

  console.log(`[FactCheck] Creating fact-check for claim ${claimId}`)

  // Recherchiere via Claude Code
  const research = await researchFactCheck(claim.text)

  // Erstelle Faktencheck in Datenbank
  const sourcesJson = JSON.stringify(research.sources)

  const result = db.run(
    `INSERT INTO fact_checks
      (claim, verdict, explanation, confidence, sources, claim_source, claim_date, reviewer_notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      research.claim,
      research.verdict,
      research.explanation,
      research.confidence,
      sourcesJson,
      `Claim #${claimId}`, // claim_source
      new Date().toISOString().split('T')[0],
      research.context || null,
      'review', // Muss noch manuell geprüft werden
    ]
  )

  const factCheckId = result.lastInsertRowid as number

  // Speichere Sources in source_research Tabelle
  for (const source of research.sources) {
    const reliabilityData = JSON.stringify({
      tier: source.tier,
      confidence_weight: SOURCE_CATEGORIES[source.tier].confidence_weight,
      reliability_note: source.reliability_note,
      quote: source.quote,
    })

    db.run(
      `INSERT INTO source_research
        (fact_check_id, url, title, source_type, relevance_score, extracted_data)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        factCheckId,
        source.url,
        source.title,
        source.tier,
        Math.round(SOURCE_CATEGORIES[source.tier].confidence_weight * 100),
        reliabilityData,
      ]
    )
  }

  // Aktualisiere Claim-Status
  db.run(
    'UPDATE claims SET status = ?, assigned_fact_check_id = ? WHERE id = ?',
    ['fact_checked', factCheckId, claimId]
  )

  console.log(`[FactCheck] Created fact-check ${factCheckId} for claim ${claimId}`)

  return factCheckId
}

/**
 * Prüft, ob eine Quelle für Faktenchecks akzeptabel ist
 */
export function evaluateSourceQuality(source: FactCheckSource): {
  acceptable: boolean
  tier: string
  confidence_weight: number
  warnings: string[]
} {
  const tier = SOURCE_CATEGORIES[source.tier]
  const warnings: string[] = []

  if (!tier) {
    return {
      acceptable: false,
      tier: 'UNKNOWN',
      confidence_weight: 0,
      warnings: ['Unbekannte Quellen-Kategorie'],
    }
  }

  // Tier 5 ist nie akzeptabel
  if (source.tier === 'TIER_5_UNRELIABLE') {
    return {
      acceptable: false,
      tier: tier.name,
      confidence_weight: 0,
      warnings: ['Unzuverlässige Quelle - nicht für Faktenchecks verwenden'],
    }
  }

  // Tier 4 nur mit Einschränkungen
  if (source.tier === 'TIER_4_PARTISAN') {
    warnings.push('Parteiische Quelle - nur für Positionen, nicht für Fakten verwenden')
    if (!source.reliability_note || !source.reliability_note.includes('Interessengruppe')) {
      warnings.push('FEHLT: Kennzeichnung als Interessengruppe erforderlich')
    }
  }

  // Tier 2: Aktualität prüfen
  if (source.tier === 'TIER_2_REPUTABLE') {
    const sourceDate = new Date(source.date)
    const now = new Date()
    const daysDiff = Math.floor((now.getTime() - sourceDate.getTime()) / (1000 * 60 * 60 * 24))

    if (daysDiff > 365) {
      warnings.push(`Quelle ist ${Math.floor(daysDiff / 365)} Jahr(e) alt - Aktualität prüfen!`)
    }
  }

  // URL-Validierung
  if (!source.url || !source.url.startsWith('http')) {
    warnings.push('Ungültige oder fehlende URL')
  }

  // Datums-Validierung
  if (!source.date) {
    warnings.push('Veröffentlichungsdatum fehlt')
  }

  if (!source.accessed) {
    warnings.push('Abrufdatum fehlt')
  }

  return {
    acceptable: source.tier !== 'TIER_5_UNRELIABLE',
    tier: tier.name,
    confidence_weight: tier.confidence_weight,
    warnings,
  }
}

/**
 * Validiert einen Faktencheck vor Veröffentlichung
 */
export function validateFactCheck(factCheckId: number): {
  valid: boolean
  errors: string[]
  warnings: string[]
} {
  const factCheck = db.query<{
    id: number
    claim: string
    verdict: string
    explanation: string
    confidence: number
    sources: string
  }>('SELECT id, claim, verdict, explanation, confidence, sources FROM fact_checks WHERE id = ?').get(factCheckId)

  if (!factCheck) {
    return {
      valid: false,
      errors: ['Faktencheck nicht gefunden'],
      warnings: [],
    }
  }

  const errors: string[] = []
  const warnings: string[] = []

  // Basis-Validierung
  if (!factCheck.claim || factCheck.claim.length < 10) {
    errors.push('Behauptung zu kurz oder fehlt')
  }

  if (!factCheck.explanation || factCheck.explanation.length < 100) {
    errors.push('Erklärung zu kurz (mindestens 100 Zeichen)')
  }

  if (factCheck.confidence < 0 || factCheck.confidence > 100) {
    errors.push('Confidence muss zwischen 0 und 100 liegen')
  }

  // Quellen-Validierung
  let sources: FactCheckSource[] = []
  try {
    sources = JSON.parse(factCheck.sources)
  } catch {
    errors.push('Quellen-JSON ungültig')
    return { valid: false, errors, warnings }
  }

  if (sources.length === 0) {
    errors.push('Mindestens eine Quelle erforderlich')
  }

  // Quellen-Qualität prüfen
  let hasTier1Or2 = false
  for (const source of sources) {
    const evaluation = evaluateSourceQuality(source)

    if (!evaluation.acceptable) {
      errors.push(`Quelle "${source.title}": ${evaluation.warnings.join(', ')}`)
    }

    if (source.tier === 'TIER_1_PRIMARY' || source.tier === 'TIER_2_REPUTABLE') {
      hasTier1Or2 = true
    }

    warnings.push(...evaluation.warnings.map((w) => `Quelle "${source.title}": ${w}`))
  }

  if (!hasTier1Or2) {
    errors.push('Mindestens eine Tier-1 oder Tier-2 Quelle erforderlich')
  }

  // Verdict vs. Confidence Check
  if (factCheck.verdict === 'richtig' || factCheck.verdict === 'falsch') {
    if (factCheck.confidence < 95) {
      warnings.push(`Verdict "${factCheck.verdict}" mit nur ${factCheck.confidence}% Confidence - sollte ≥95% sein`)
    }
  }

  if (factCheck.verdict === 'unbelegt' && factCheck.confidence > 40) {
    warnings.push(`Verdict "unbelegt" mit ${factCheck.confidence}% Confidence - erscheint inkonsistent`)
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  }
}

// ============================================================================
// FACT CHECKS
// ============================================================================

export function getAllFactChecks(status?: string) {
  if (status) {
    return db.query('SELECT * FROM fact_checks WHERE status = ? ORDER BY created_at DESC').all(status)
  }
  return db.query('SELECT * FROM fact_checks ORDER BY created_at DESC').all()
}

export function getFactCheckById(id: number) {
  return db.query('SELECT * FROM fact_checks WHERE id = ?').get(id)
}

export function getPublishedFactChecks() {
  return db.query('SELECT * FROM fact_checks WHERE status = ? ORDER BY published_at DESC').all('published')
}

export function createFactCheck(data: Omit<FactCheck, 'id' | 'created_at' | 'updated_at'>) {
  const result = db.run(
    `INSERT INTO fact_checks (claim, claim_source, claim_date, verdict, explanation, context, sources, confidence, related_article_id, related_fact_id, status, reviewer_notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.claim,
      data.claim_source ?? null,
      data.claim_date ?? null,
      data.verdict,
      data.explanation,
      data.context ?? null,
      data.sources ?? null,
      data.confidence ?? 100,
      data.related_article_id ?? null,
      data.related_fact_id ?? null,
      data.status,
      data.reviewer_notes ?? null,
    ]
  )
  return result.lastInsertRowid as number
}

export function updateFactCheck(id: number, data: Partial<FactCheck>) {
  const fields: string[] = []
  const values: any[] = []

  if (data.claim !== undefined) {
    fields.push('claim = ?')
    values.push(data.claim)
  }
  if (data.verdict !== undefined) {
    fields.push('verdict = ?')
    values.push(data.verdict)
  }
  if (data.explanation !== undefined) {
    fields.push('explanation = ?')
    values.push(data.explanation)
  }
  if (data.context !== undefined) {
    fields.push('context = ?')
    values.push(data.context)
  }
  if (data.sources !== undefined) {
    fields.push('sources = ?')
    values.push(data.sources)
  }
  if (data.confidence !== undefined) {
    fields.push('confidence = ?')
    values.push(data.confidence)
  }
  if (data.status !== undefined) {
    fields.push('status = ?')
    values.push(data.status)
  }
  if (data.reviewer_notes !== undefined) {
    fields.push('reviewer_notes = ?')
    values.push(data.reviewer_notes)
  }

  if (fields.length === 0) return

  fields.push('updated_at = datetime("now")')
  values.push(id)

  db.run(`UPDATE fact_checks SET ${fields.join(', ')} WHERE id = ?`, values)
}

export function publishFactCheck(id: number) {
  // Validiere vor Veröffentlichung
  const validation = validateFactCheck(id)

  if (!validation.valid) {
    throw new Error(`Faktencheck kann nicht veröffentlicht werden:\n${validation.errors.join('\n')}`)
  }

  if (validation.warnings.length > 0) {
    console.warn('[FactCheck] Warnings beim Veröffentlichen:', validation.warnings)
  }

  db.run(
    'UPDATE fact_checks SET status = ?, published_at = datetime("now"), updated_at = datetime("now") WHERE id = ?',
    ['published', id]
  )

  console.log(`[FactCheck] Published fact-check ${id}`)
}

export function getFactCheckStats() {
  return db.query(`
    SELECT
      verdict,
      COUNT(*) as count
    FROM fact_checks
    WHERE status = 'published'
    GROUP BY verdict
    ORDER BY count DESC
  `).all()
}

// ============================================================================
// CLAIMS
// ============================================================================

export function getAllClaims(status?: string) {
  if (status) {
    return db.query('SELECT * FROM claims WHERE status = ? ORDER BY priority DESC, detected_at DESC').all(status)
  }
  return db.query('SELECT * FROM claims ORDER BY priority DESC, detected_at DESC').all()
}

export function getClaimById(id: number) {
  return db.query('SELECT * FROM claims WHERE id = ?').get(id)
}

export function getClaimsByArticle(articleId: number) {
  return db.query('SELECT * FROM claims WHERE source_article_id = ?').all(articleId)
}

export function createClaim(data: Omit<Claim, 'id' | 'detected_at'>) {
  const result = db.run(
    `INSERT INTO claims (text, context, source_article_id, source_type, claim_type, keywords, status, priority)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.text,
      data.context ?? null,
      data.source_article_id ?? null,
      data.source_type,
      data.claim_type ?? null,
      data.keywords ?? null,
      data.status,
      data.priority,
    ]
  )
  return result.lastInsertRowid as number
}

export function updateClaim(id: number, data: Partial<Claim>) {
  const fields: string[] = []
  const values: any[] = []

  if (data.status !== undefined) {
    fields.push('status = ?')
    values.push(data.status)
  }
  if (data.assigned_fact_check_id !== undefined) {
    fields.push('assigned_fact_check_id = ?')
    values.push(data.assigned_fact_check_id)
  }
  if (data.priority !== undefined) {
    fields.push('priority = ?')
    values.push(data.priority)
  }

  if (fields.length === 0) return

  values.push(id)
  db.run(`UPDATE claims SET ${fields.join(', ')} WHERE id = ?`, values)
}

export function getDetectedClaimsCount() {
  const result = db.query<{ count: number }>('SELECT COUNT(*) as count FROM claims WHERE status = ?').get('detected')
  return result?.count ?? 0
}

// ============================================================================
// FACT TIMELINE
// ============================================================================

export function getTimelineByFact(factId: number) {
  return db.query('SELECT * FROM fact_timeline WHERE fact_id = ? ORDER BY date ASC').all(factId)
}

export function addTimelineEvent(data: Omit<FactTimeline, 'id' | 'created_at'>) {
  const result = db.run(
    `INSERT INTO fact_timeline (fact_id, date, event, value, source, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.fact_id, data.date, data.event, data.value ?? null, data.source ?? null, data.notes ?? null]
  )
  return result.lastInsertRowid as number
}

export function deleteTimelineEvent(id: number) {
  db.run('DELETE FROM fact_timeline WHERE id = ?', [id])
}

// ============================================================================
// CONTRADICTIONS
// ============================================================================

export function getAllContradictions(resolved?: boolean) {
  if (resolved !== undefined) {
    return db.query('SELECT * FROM contradictions WHERE resolved = ? ORDER BY severity DESC, detected_at DESC')
      .all(resolved ? 1 : 0)
  }
  return db.query('SELECT * FROM contradictions ORDER BY resolved ASC, severity DESC, detected_at DESC').all()
}

export function createContradiction(data: Omit<Contradiction, 'id' | 'detected_at' | 'resolved_at'>) {
  const result = db.run(
    `INSERT INTO contradictions (claim1_id, claim2_id, fact_check_id, description, severity, resolved)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.claim1_id ?? null,
      data.claim2_id ?? null,
      data.fact_check_id ?? null,
      data.description,
      data.severity,
      data.resolved ? 1 : 0,
    ]
  )
  return result.lastInsertRowid as number
}

export function resolveContradiction(id: number, notes: string) {
  db.run(
    'UPDATE contradictions SET resolved = 1, resolution_notes = ?, resolved_at = datetime("now") WHERE id = ?',
    [notes, id]
  )
}

export function getUnresolvedContradictionsCount() {
  const result = db.query<{ count: number }>('SELECT COUNT(*) as count FROM contradictions WHERE resolved = 0').get()
  return result?.count ?? 0
}

// ============================================================================
// USER SUBMISSIONS
// ============================================================================

export function getAllSubmissions(status?: string) {
  if (status) {
    return db.query('SELECT * FROM fact_submissions WHERE status = ? ORDER BY submitted_at DESC').all(status)
  }
  return db.query('SELECT * FROM fact_submissions ORDER BY submitted_at DESC').all()
}

export function getSubmissionById(id: number) {
  return db.query('SELECT * FROM fact_submissions WHERE id = ?').get(id)
}

export function createSubmission(data: Omit<FactSubmission, 'id' | 'submitted_at' | 'processed_at'>) {
  const result = db.run(
    `INSERT INTO fact_submissions (claim, source_url, submitter_email, submitter_name, context, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.claim,
      data.source_url ?? null,
      data.submitter_email ?? null,
      data.submitter_name ?? null,
      data.context ?? null,
      data.status,
    ]
  )
  return result.lastInsertRowid as number
}

export function updateSubmission(id: number, data: Partial<FactSubmission>) {
  const fields: string[] = []
  const values: any[] = []

  if (data.status !== undefined) {
    fields.push('status = ?')
    values.push(data.status)
  }
  if (data.assigned_fact_check_id !== undefined) {
    fields.push('assigned_fact_check_id = ?')
    values.push(data.assigned_fact_check_id)
  }
  if (data.rejection_reason !== undefined) {
    fields.push('rejection_reason = ?')
    values.push(data.rejection_reason)
  }

  if (fields.length === 0) return

  fields.push('processed_at = datetime("now")')
  values.push(id)

  db.run(`UPDATE fact_submissions SET ${fields.join(', ')} WHERE id = ?`, values)
}

export function getPendingSubmissionsCount() {
  const result = db.query<{ count: number }>('SELECT COUNT(*) as count FROM fact_submissions WHERE status = ?').get('pending')
  return result?.count ?? 0
}

// ============================================================================
// SOURCE RESEARCH
// ============================================================================

export function getResearchByClaim(claimId: number) {
  return db.query('SELECT * FROM source_research WHERE claim_id = ? ORDER BY relevance_score DESC').all(claimId)
}

export function getResearchByFactCheck(factCheckId: number) {
  return db.query('SELECT * FROM source_research WHERE fact_check_id = ? ORDER BY relevance_score DESC').all(factCheckId)
}

export function addResearch(data: Omit<SourceResearch, 'id' | 'fetched_at'>) {
  const result = db.run(
    `INSERT INTO source_research (claim_id, fact_check_id, source_type, url, title, content, relevance_score, extracted_data)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.claim_id ?? null,
      data.fact_check_id ?? null,
      data.source_type,
      data.url ?? null,
      data.title ?? null,
      data.content ?? null,
      data.relevance_score ?? null,
      data.extracted_data ?? null,
    ]
  )
  return result.lastInsertRowid as number
}

export function deleteResearch(id: number) {
  db.run('DELETE FROM source_research WHERE id = ?', [id])
}

// ============================================================================
// STATISTICS & ANALYTICS
// ============================================================================

export function getFactCheckingStats() {
  return {
    totalFactChecks: db.query<{ count: number }>('SELECT COUNT(*) as count FROM fact_checks').get()?.count ?? 0,
    publishedFactChecks: db.query<{ count: number }>('SELECT COUNT(*) as count FROM fact_checks WHERE status = ?').get('published')?.count ?? 0,
    pendingClaims: getDetectedClaimsCount(),
    unresolvedContradictions: getUnresolvedContradictionsCount(),
    pendingSubmissions: getPendingSubmissionsCount(),
    verdictBreakdown: getFactCheckStats(),
  }
}
