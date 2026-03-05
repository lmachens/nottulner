/**
 * SessionNet Monitor - Cron-Job
 *
 * Prüft das Ratsinformationssystem auf neue Sitzungen/Tagesordnungen.
 * Bei neuen Sitzungen: speichert Daten und generiert Draft.
 *
 * Nutzung: bun run cron/sessionnet.ts
 * Cron:    0 7 * * *  (täglich 7 Uhr)
 */

import { db, logCron, slugify } from './lib'
import { getUpcomingMeetings, getMeetingAgenda } from '../src/sources/sessionnet'

async function main() {
  console.log(`[sessionnet] Start ${new Date().toISOString()}`)

  const meetings = await getUpcomingMeetings()
  console.log(`[sessionnet] ${meetings.length} Sitzungen gefunden`)

  if (meetings.length === 0) {
    logCron('sessionnet', 'ok', 'Keine Sitzungen gefunden')
    return
  }

  let newMeetings = 0

  for (const meeting of meetings) {
    // Prüfen ob Sitzung bereits erfasst
    const existing = db
      .query<{ id: number }, [string, string]>(
        `SELECT id FROM source_data WHERE source = 'sessionnet' AND external_id = ?`,
      )
      .get(meeting.id)

    if (existing) continue

    // Tagesordnung holen
    let agenda: Awaited<ReturnType<typeof getMeetingAgenda>> = []
    try {
      agenda = await getMeetingAgenda(meeting.id)
      console.log(`[sessionnet] ${meeting.committee} (${meeting.date}): ${agenda.length} TOPs`)
    } catch (e) {
      console.log(`[sessionnet] Agenda für ${meeting.id} nicht verfügbar`)
    }

    // In source_data speichern
    db.run(
      `INSERT INTO source_data (source, external_id, raw_data) VALUES (?, ?, ?)`,
      [
        'sessionnet',
        meeting.id,
        JSON.stringify({ meeting, agenda }),
      ],
    )

    newMeetings++

    // Nur Drafts für Sitzungen mit Tagesordnung generieren
    if (agenda.length === 0) continue

    // Claude-Draft generieren
    const Anthropic = (await import('@anthropic-ai/sdk')).default
    const client = new Anthropic()

    const agendaText = agenda
      .map((item) => `- TOP ${item.number}: ${item.title}${item.type === 'nicht-öffentlich' ? ' (nicht-öffentlich)' : ''}`)
      .join('\n')

    // Bestehende Artikel zu diesem Gremium suchen
    const relatedArticles = db
      .query<{ slug: string; title: string; published_at: string | null }, [string]>(
        `SELECT slug, title, published_at FROM articles
         WHERE (title LIKE ? OR content LIKE ?)
         AND status = 'published'
         ORDER BY published_at DESC LIMIT 5`,
      )
      .all(`%${meeting.committee}%`)

    let contextHint = ''
    if (relatedArticles.length > 0) {
      contextHint = `\n\nBisherige Nottulner-Artikel zu "${meeting.committee}":\n`
      contextHint += relatedArticles
        .map((a) => `- /artikel/${a.slug} (${a.published_at?.split('T')[0] ?? 'Entwurf'}): ${a.title}`)
        .join('\n')
      contextHint += '\n\nWenn ein Thema bereits behandelt wurde, verweise darauf mit Link.'
    }

    const prompt = `Du bist Redakteur des Nottulner (nottulner.de), eines Lokalportals für Nottuln.

Am ${meeting.date}${meeting.time ? ` um ${meeting.time} Uhr` : ''} tagt "${meeting.committee}"${meeting.location ? ` im ${meeting.location}` : ''}.

Tagesordnung:
${agendaText}
${contextHint}

Schreibe eine kurze Vorschau (150-250 Wörter) auf die Sitzung:
- Was wird besprochen?
- Welche Punkte sind für Bürger besonders relevant?
- Sachlich, kein KI-Sprech
- Markdown-Format, keine Überschrift

Gib NUR den Artikeltext zurück.`

    const message = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    })

    const draftContent = message.content.find((b) => b.type === 'text')?.text
    if (!draftContent) continue

    const title = `${meeting.committee} tagt am ${meeting.date}`
    const slug = slugify(`${meeting.committee}-${meeting.date}`)
    const summary = `Vorschau auf die Sitzung "${meeting.committee}" am ${meeting.date} mit ${agenda.length} Tagesordnungspunkten.`

    db.run(
      `INSERT OR IGNORE INTO articles (slug, title, content, summary, category, status, sources, ai_model)
       VALUES (?, ?, ?, ?, 'rat', 'review', ?, ?)`,
      [
        slug,
        title,
        draftContent,
        summary,
        JSON.stringify([{ url: meeting.agendaUrl, title: `SessionNet: ${meeting.committee}`, accessed_at: new Date().toISOString() }]),
        'claude-sonnet-4-20250514',
      ],
    )

    // Mark as processed
    db.run(
      `UPDATE source_data SET processed = 1, article_id = (SELECT id FROM articles WHERE slug = ?) WHERE source = 'sessionnet' AND external_id = ?`,
      [slug, meeting.id],
    )

    console.log(`[sessionnet] Draft erstellt: "${title}"`)
  }

  logCron('sessionnet', 'ok', `${meetings.length} Sitzungen geprüft, ${newMeetings} neu`)
}

main().catch((e) => {
  console.error('[sessionnet] Fehler:', e.message)
  logCron('sessionnet', 'error', e.message)
  process.exit(1)
})
