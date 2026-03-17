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
import { writeFileSync, unlinkSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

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
 * Uses --print flag for non-interactive mode (prints response and exits)
 */
export async function executeClaudeCode(
  options: ClaudeCodeOptions
): Promise<ClaudeCodeResult> {
  const startTime = Date.now()
  const { prompt, context, systemPrompt, outputFormat = 'text', timeout = 300000 } = options

  // Write prompt to a temporary file to avoid argument length/escaping issues
  const tmpFile = join(tmpdir(), `claude-prompt-${Date.now()}.txt`)

  try {
    // Build the user prompt
    let userPrompt = ''

    if (context) {
      userPrompt += `CONTEXT:\n${context}\n\n`
    }

    userPrompt += prompt

    if (outputFormat === 'json') {
      userPrompt += '\n\nIMPORTANT: Return ONLY valid JSON, no markdown formatting, no explanations.'
    }

    console.log('[Claude Code] Executing with prompt length:', userPrompt.length)

    // Write prompt to temporary file
    writeFileSync(tmpFile, userPrompt, 'utf-8')

    // Execute claude command with --print flag, reading from stdin
    // Use --system-prompt for system instructions if provided
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Timeout')), timeout)
    })

    let commandPromise: Promise<string>
    if (systemPrompt) {
      // Use stdin to pass the prompt to avoid command line length issues
      commandPromise = $`cat ${tmpFile} | claude --print --system-prompt ${systemPrompt}`.text()
    } else {
      commandPromise = $`cat ${tmpFile} | claude --print`.text()
    }

    const result = await Promise.race([commandPromise, timeoutPromise])

    const executionTime = Date.now() - startTime
    console.log(`[Claude Code] Completed in ${executionTime}ms`)

    // Clean up temporary file
    try {
      unlinkSync(tmpFile)
    } catch {
      // Ignore cleanup errors
    }

    return {
      success: true,
      output: result.trim(),
      executionTime,
    }
  } catch (error: any) {
    const executionTime = Date.now() - startTime
    console.error('[Claude Code] Error:', error.message)

    // Clean up temporary file
    try {
      unlinkSync(tmpFile)
    } catch {
      // Ignore cleanup errors
    }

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
    await $`claude --version`.text()
    return true
  } catch {
    return false
  }
}
