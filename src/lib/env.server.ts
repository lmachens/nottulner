/**
 * Environment variable validation and type-safe access
 */

import { validateEnv } from './validation'

// Required environment variables
const REQUIRED_ENV_VARS = ['ADMIN_PASSWORD', 'ANTHROPIC_API_KEY']

// Optional environment variables with defaults
const OPTIONAL_ENV_VARS = {
  NODE_ENV: 'development',
  PORT: '3000',
}

/**
 * Validates that all required environment variables are present
 * Call this at application startup
 */
export function validateEnvironment(): void {
  const { valid, missing } = validateEnv(REQUIRED_ENV_VARS)

  if (!valid) {
    console.error('❌ Missing required environment variables:', missing.join(', '))
    console.error('Please check your .env file or environment configuration')
    throw new Error(`Missing environment variables: ${missing.join(', ')}`)
  }

  console.log('✅ Environment variables validated successfully')
}

/**
 * Type-safe environment variable access
 */
export const env = {
  // Required variables
  get ADMIN_PASSWORD(): string {
    const value = process.env.ADMIN_PASSWORD
    if (!value) throw new Error('ADMIN_PASSWORD not configured')
    return value
  },

  get ANTHROPIC_API_KEY(): string {
    const value = process.env.ANTHROPIC_API_KEY
    if (!value) throw new Error('ANTHROPIC_API_KEY not configured')
    return value
  },

  // Optional variables with defaults
  get NODE_ENV(): string {
    return process.env.NODE_ENV ?? OPTIONAL_ENV_VARS.NODE_ENV
  },

  get PORT(): number {
    return parseInt(process.env.PORT ?? OPTIONAL_ENV_VARS.PORT)
  },

  get IS_PRODUCTION(): boolean {
    return this.NODE_ENV === 'production'
  },

  get IS_DEVELOPMENT(): boolean {
    return this.NODE_ENV === 'development'
  },

  // WN credentials (optional)
  get WN_EMAIL(): string | undefined {
    return process.env.WN_EMAIL
  },

  get WN_PASSWORD(): string | undefined {
    return process.env.WN_PASSWORD
  },

  // Resend API (optional, for newsletter)
  get RESEND_API_KEY(): string | undefined {
    return process.env.RESEND_API_KEY
  },
}
