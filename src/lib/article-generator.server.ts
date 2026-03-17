/**
 * Article generation using Claude Code CLI
 *
 * Migrated from Anthropic API to Claude Code for:
 * - Better quality through research capabilities
 * - Tool usage (WebSearch, WebFetch)
 * - No API costs
 */

import { executeClaudeCode } from './claude-code.server'
import { wnDailyPrompt } from './prompts'
import { formatFactsForPrompt, type VerifiedFact } from './facts.server'

interface ArticleGenerationOptions {
  issueDate: string
  articles: Array<{
    page: number
    title: string
    supertitle?: string
    text: string
  }>
  contextHint?: string
  facts?: VerifiedFact[]
}

interface GeneratedArticle {
  content: string
  executionTime: number
}

/**
 * Generate WN daily overview article using Claude Code
 */
export async function generateWNDailyArticle(
  options: ArticleGenerationOptions
): Promise<GeneratedArticle> {
  const { issueDate, articles, contextHint = '', facts = [] } = options

  // Build article list
  const articleList = articles
    .map(
      (a, i) =>
        `${i + 1}. [S.${a.page}] ${a.supertitle ? a.supertitle + ': ' : ''}${a.title}\n   ${a.text}`
    )
    .join('\n\n')

  // Base prompt
  const basePrompt = wnDailyPrompt(issueDate, articleList, contextHint)

  // Add facts if available
  const factsBlock = formatFactsForPrompt(facts)

  const prompt =
    facts.length > 0
      ? `${basePrompt}

${factsBlock}

WICHTIG für die Artikel-Erstellung:
- Wenn Artikel über Windkraft, GW Nottuln, Sportvereine oder lokale Politik berichten, nutze die verifizierten Fakten oben für zusätzlichen Kontext
- Bei Leserbriefen oder Meinungsartikeln: Ergänze sachliche Informationen aus den verifizierten Fakten, um einseitige Darstellungen auszugleichen
- Markiere ergänzte Fakten klar als zusätzliche Information (z.B. "Laut [Quelle] beträgt X allerdings Y")
- Bleibe neutral und faktenbasiert

OPTIONAL: Falls es hilfreich ist, kannst du mit WebSearch oder WebFetch zusätzliche aktuelle Informationen recherchieren.`
      : basePrompt

  console.log('[Article Generator] Starting generation with Claude Code...')
  console.log(`[Article Generator] ${articles.length} articles, ${facts.length} facts`)

  const result = await executeClaudeCode({
    prompt,
    systemPrompt:
      'You are a local news journalist writing fact-based, neutral summaries of daily news.',
    outputFormat: 'text',
    timeout: 180000, // 3 minutes
  })

  if (!result.success) {
    throw new Error(`Article generation failed: ${result.error}`)
  }

  console.log(`[Article Generator] Generated ${result.output.length} characters in ${result.executionTime}ms`)

  return {
    content: result.output,
    executionTime: result.executionTime,
  }
}
