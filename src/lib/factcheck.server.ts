/**
 * Fact-Checking System - Database API Layer
 */

import { db } from './db.server'
import type {
  FactCheck,
  Claim,
  FactTimeline,
  Contradiction,
  FactSubmission,
  SourceResearch,
} from './types'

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
  db.run(
    'UPDATE fact_checks SET status = ?, published_at = datetime("now"), updated_at = datetime("now") WHERE id = ?',
    ['published', id]
  )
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
