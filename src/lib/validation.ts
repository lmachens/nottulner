/**
 * Input validation and sanitization utilities
 */

/**
 * Validates and sanitizes email addresses
 */
export function validateEmail(email: string): { valid: boolean; sanitized?: string; error?: string } {
  const trimmed = email.trim().toLowerCase()

  if (!trimmed) {
    return { valid: false, error: 'E-Mail-Adresse ist erforderlich' }
  }

  // Basic email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(trimmed)) {
    return { valid: false, error: 'Ungültige E-Mail-Adresse' }
  }

  if (trimmed.length > 255) {
    return { valid: false, error: 'E-Mail-Adresse zu lang (max. 255 Zeichen)' }
  }

  return { valid: true, sanitized: trimmed }
}

/**
 * Validates article slug
 */
export function validateSlug(slug: string): { valid: boolean; error?: string } {
  if (!slug || slug.trim().length === 0) {
    return { valid: false, error: 'Slug ist erforderlich' }
  }

  const trimmed = slug.trim()

  // Only lowercase alphanumeric and hyphens
  if (!/^[a-z0-9-]+$/.test(trimmed)) {
    return { valid: false, error: 'Slug darf nur Kleinbuchstaben, Zahlen und Bindestriche enthalten' }
  }

  if (trimmed.length > 100) {
    return { valid: false, error: 'Slug zu lang (max. 100 Zeichen)' }
  }

  if (trimmed.startsWith('-') || trimmed.endsWith('-')) {
    return { valid: false, error: 'Slug darf nicht mit Bindestrich beginnen oder enden' }
  }

  return { valid: true }
}

/**
 * Validates article category
 */
export function validateCategory(category: string): { valid: boolean; error?: string } {
  const allowedCategories = ['politik', 'wirtschaft', 'sport', 'kultur', 'lokales', 'faktencheck']

  if (!allowedCategories.includes(category)) {
    return { valid: false, error: `Kategorie muss eine von: ${allowedCategories.join(', ')} sein` }
  }

  return { valid: true }
}

/**
 * Validates article status
 */
export function validateStatus(status: string): { valid: boolean; error?: string } {
  const allowedStatuses = ['draft', 'review', 'published', 'archived']

  if (!allowedStatuses.includes(status)) {
    return { valid: false, error: `Status muss einer von: ${allowedStatuses.join(', ')} sein` }
  }

  return { valid: true }
}

/**
 * Sanitizes text input by removing dangerous characters
 */
export function sanitizeText(text: string, maxLength?: number): string {
  let sanitized = text.trim()

  // Remove null bytes
  sanitized = sanitized.replace(/\0/g, '')

  if (maxLength && sanitized.length > maxLength) {
    sanitized = sanitized.slice(0, maxLength)
  }

  return sanitized
}

/**
 * Validates verified fact input
 */
export function validateFactInput(data: {
  topic?: string
  keywords?: string
  fact?: string
  source?: string
  verified_date?: string
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {}

  if (!data.topic || data.topic.trim().length === 0) {
    errors.topic = 'Thema ist erforderlich'
  } else if (data.topic.length > 50) {
    errors.topic = 'Thema zu lang (max. 50 Zeichen)'
  }

  if (!data.keywords || data.keywords.trim().length === 0) {
    errors.keywords = 'Keywords sind erforderlich'
  }

  if (!data.fact || data.fact.trim().length === 0) {
    errors.fact = 'Fakt ist erforderlich'
  } else if (data.fact.length > 2000) {
    errors.fact = 'Fakt zu lang (max. 2000 Zeichen)'
  }

  if (!data.source || data.source.trim().length === 0) {
    errors.source = 'Quelle ist erforderlich'
  } else if (data.source.length > 500) {
    errors.source = 'Quelle zu lang (max. 500 Zeichen)'
  }

  if (!data.verified_date || data.verified_date.trim().length === 0) {
    errors.verified_date = 'Verifizierungsdatum ist erforderlich'
  } else {
    // Validate date format YYYY-MM-DD
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(data.verified_date)) {
      errors.verified_date = 'Ungültiges Datumsformat (YYYY-MM-DD erforderlich)'
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

/**
 * Validates environment variables
 */
export function validateEnv(required: string[]): { valid: boolean; missing: string[] } {
  const missing = required.filter((key) => !process.env[key])

  return {
    valid: missing.length === 0,
    missing,
  }
}
