/**
 * Claude Code CLI Integration
 *
 * This module provides a wrapper for calling Claude Code CLI instead of the Anthropic API.
 * Benefits:
 * - Better quality through tool usage (WebSearch, WebFetch, etc.)
 * - No API costs (runs locally)
 * - Structured thinking and research capabilities
 * - Can be deployed on Hetzner server with claude command
 */

import { $ } from 'bun'

export interface ClaudeCodeOptions {
  prompt: string
  context?: string
  systemPrompt?: string
  outputFormat?: 'json' | 'text'
  timeout?: number // in milliseconds, default 300000 (5 min)
}

export interface ClaudeCodeResult {
  success: boolean
  output: string
  error?: string
  executionTime: number
}

/**
 * Execute Claude Code CLI command
 * Uses --execute flag for automatic execution without confirmation
 */
export async function executeClaudeCode(
  options: ClaudeCodeOptions
): Promise<ClaudeCodeResult> {
  const startTime = Date.now()
  const { prompt, context, systemPrompt, outputFormat = 'text', timeout = 300000 } = options

  try {
    // Build the full prompt
    let fullPrompt = ''

    if (systemPrompt) {
      fullPrompt += `SYSTEM INSTRUCTIONS:\n${systemPrompt}\n\n`
    }

    if (context) {
      fullPrompt += `CONTEXT:\n${context}\n\n`
    }

    fullPrompt += `TASK:\n${prompt}`

    if (outputFormat === 'json') {
      fullPrompt += '\n\nIMPORTANT: Return ONLY valid JSON, no markdown formatting, no explanations.'
    }

    console.log('[Claude Code] Executing with prompt length:', fullPrompt.length)

    // Execute claude command with --execute flag for non-interactive mode
    // The command will automatically proceed without asking for confirmation
    const result = await $`claude --execute ${fullPrompt}`.timeout(timeout).text()

    const executionTime = Date.now() - startTime
    console.log(`[Claude Code] Completed in ${executionTime}ms`)

    return {
      success: true,
      output: result.trim(),
      executionTime,
    }
  } catch (error: any) {
    const executionTime = Date.now() - startTime
    console.error('[Claude Code] Error:', error.message)

    return {
      success: false,
      output: '',
      error: error.message,
      executionTime,
    }
  }
}

/**
 * Execute Claude Code and parse JSON result
 */
export async function executeClaudeCodeJSON<T = any>(
  options: Omit<ClaudeCodeOptions, 'outputFormat'>
): Promise<T> {
  const result = await executeClaudeCode({
    ...options,
    outputFormat: 'json',
  })

  if (!result.success) {
    throw new Error(`Claude Code execution failed: ${result.error}`)
  }

  try {
    // Remove markdown code fences if present
    let jsonText = result.output
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/^```json\n/, '').replace(/\n```$/, '')
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```\n/, '').replace(/\n```$/, '')
    }

    return JSON.parse(jsonText)
  } catch (parseError: any) {
    console.error('[Claude Code] JSON parse error:', parseError.message)
    console.error('[Claude Code] Raw output:', result.output)
    throw new Error(`Failed to parse JSON response: ${parseError.message}`)
  }
}

/**
 * Test if Claude Code CLI is available
 */
export async function isClaudeCodeAvailable(): Promise<boolean> {
  try {
    await $`claude --version`.quiet()
    return true
  } catch {
    return false
  }
}
