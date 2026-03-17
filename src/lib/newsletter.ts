import { Resend } from 'resend'
import { db } from './db.server'

let resend: Resend | null = null

export function getResend() {
  if (!resend) {
    const key = process.env.RESEND_API_KEY
    if (!key) throw new Error('RESEND_API_KEY nicht konfiguriert')
    resend = new Resend(key)
  }
  return resend
}

export const FROM_EMAIL = 'nottuln.news <newsletter@nottuln.news>'

/**
 * Hole die neuesten veröffentlichten Faktenchecks für den Newsletter
 */
export function getRecentFactChecksForNewsletter(days = 7) {
  const since = new Date()
  since.setDate(since.getDate() - days)

  const factChecks = db
    .query<{
      id: number
      claim: string
      verdict: string
      explanation: string
      published_at: string
    }>(
      `SELECT id, claim, verdict, explanation, published_at
       FROM fact_checks
       WHERE status = 'published' AND published_at >= ?
       ORDER BY published_at DESC
       LIMIT 3`
    )
    .all(since.toISOString())

  return factChecks
}

/**
 * Generiere HTML für Faktenchecks im Newsletter
 */
export function generateFactCheckHTML(factChecks: any[]): string {
  if (factChecks.length === 0) return ''

  const getVerdictIcon = (verdict: string) => {
    switch (verdict) {
      case 'richtig':
        return '✓'
      case 'falsch':
        return '✗'
      case 'teilweise-richtig':
        return '≈'
      case 'unbelegt':
        return '?'
      case 'veraltet':
        return '⏱'
      default:
        return '•'
    }
  }

  const getVerdictColor = (verdict: string) => {
    switch (verdict) {
      case 'richtig':
        return '#22c55e'
      case 'falsch':
        return '#ef4444'
      case 'teilweise-richtig':
        return '#f59e0b'
      case 'unbelegt':
        return '#6b7280'
      case 'veraltet':
        return '#8b5cf6'
      default:
        return '#6b7280'
    }
  }

  const getVerdictLabel = (verdict: string) => {
    switch (verdict) {
      case 'richtig':
        return 'Richtig'
      case 'falsch':
        return 'Falsch'
      case 'teilweise-richtig':
        return 'Teilweise richtig'
      case 'unbelegt':
        return 'Unbelegt'
      case 'veraltet':
        return 'Veraltet'
      default:
        return verdict
    }
  }

  const items = factChecks
    .map(
      (fc) => `
    <div style="margin-bottom: 20px; padding: 15px; background: #f9fafb; border-left: 4px solid ${getVerdictColor(fc.verdict)};">
      <div style="margin-bottom: 8px;">
        <strong style="color: ${getVerdictColor(fc.verdict)};">
          ${getVerdictIcon(fc.verdict)} ${getVerdictLabel(fc.verdict)}
        </strong>
      </div>
      <div style="margin-bottom: 8px; font-size: 14px; font-weight: 600; color: #111827;">
        „${fc.claim}"
      </div>
      <div style="font-size: 13px; color: #6b7280; line-height: 1.5;">
        ${fc.explanation.substring(0, 200)}${fc.explanation.length > 200 ? '...' : ''}
      </div>
      <a href="https://nottuln.news/faktencheck/${fc.id}" style="display: inline-block; margin-top: 8px; color: #059669; text-decoration: none; font-size: 13px;">
        Vollständigen Faktencheck lesen →
      </a>
    </div>
  `
    )
    .join('')

  return `
    <div style="margin: 30px 0; padding: 20px; background: white; border: 2px solid #059669;">
      <h2 style="margin: 0 0 15px 0; font-family: Georgia, serif; font-size: 20px; color: #111827;">
        📋 Diese Woche geprüft
      </h2>
      <p style="margin: 0 0 20px 0; font-size: 14px; color: #6b7280;">
        Unsere Faktenchecks der letzten Woche
      </p>
      ${items}
    </div>
  `
}
