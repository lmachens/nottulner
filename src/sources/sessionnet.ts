/**
 * SessionNet Scraper für Gemeinde Nottuln
 *
 * Holt Sitzungstermine und Tagesordnungen aus dem Ratsinformationssystem.
 * Base URL: https://www.nottuln.de/sessionnet/sessionnetbi/
 *
 * URL-Struktur:
 * - info.php: Startseite mit nächsten Sitzungen (yvcs.php-Links enthalten alle Metadaten)
 * - si0057.php?__ksinr=ID: Sitzungsdetails
 * - to0040.php?__ksinr=ID: Tagesordnung
 */

const BASE_URL = 'https://www.nottuln.de/sessionnet/sessionnetbi'

const HEADERS = {
  'User-Agent': 'Nottulner/1.0 (Lokalnachrichten)',
  Accept: 'text/html,application/xhtml+xml',
}

export interface SessionNetMeeting {
  id: string
  committee: string
  date: string
  time?: string
  location?: string
  detailUrl: string
}

export interface SessionNetAgendaItem {
  number: string
  title: string
  type?: string
  templateUrl?: string
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`SessionNet ${res.status}: ${url}`)
  const buffer = await res.arrayBuffer()
  // SessionNet uses iso-8859-1
  return new TextDecoder('iso-8859-1').decode(buffer)
}

/** Fetch upcoming meetings from the info page */
export async function getUpcomingMeetings(): Promise<SessionNetMeeting[]> {
  const html = await fetchHtml(`${BASE_URL}/info.php`)
  return parseMeetingsFromInfo(html)
}

/** Fetch agenda (Tagesordnung) for a specific meeting */
export async function getMeetingAgenda(meetingId: string): Promise<SessionNetAgendaItem[]> {
  const html = await fetchHtml(`${BASE_URL}/to0040.php?__ksinr=${meetingId}`)
  return parseAgenda(html)
}

/** Fetch meeting detail page */
export async function getMeetingDetail(meetingId: string): Promise<string> {
  return fetchHtml(`${BASE_URL}/si0057.php?__ksinr=${meetingId}`)
}

function parseMeetingsFromInfo(html: string): SessionNetMeeting[] {
  const meetings: SessionNetMeeting[] = []
  const seen = new Set<string>()

  // yvcs.php links contain structured data:
  // yvcs.php?key=3478&dstart=20260317T190000&...&location=...&text=Ausschuss Name
  const yvcsPattern = /yvcs\.php\?key=(\d+)&dstart=(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})\d{2}[^"]*?location=([^&"]*)&text=([^"]*)/g
  let match

  while ((match = yvcsPattern.exec(html)) !== null) {
    const id = match[1]
    if (seen.has(id)) continue
    seen.add(id)

    const year = match[2]
    const month = match[3]
    const day = match[4]
    const hour = match[5]
    const minute = match[6]
    const location = decodeURIComponent(match[7].replace(/\+/g, ' '))
      .replace(/Ã¤/g, 'ä').replace(/Ã¶/g, 'ö').replace(/Ã¼/g, 'ü')
      .replace(/Ã„/g, 'Ä').replace(/Ã–/g, 'Ö').replace(/Ãœ/g, 'Ü').replace(/ÃŸ/g, 'ß')
    const committee = decodeURIComponent(match[8].replace(/\+/g, ' '))
      .replace(/Ã¤/g, 'ä').replace(/Ã¶/g, 'ö').replace(/Ã¼/g, 'ü')
      .replace(/Ã„/g, 'Ä').replace(/Ã–/g, 'Ö').replace(/Ãœ/g, 'Ü').replace(/ÃŸ/g, 'ß')

    meetings.push({
      id,
      committee,
      date: `${day}.${month}.${year}`,
      time: `${hour}:${minute}`,
      location,
      detailUrl: `${BASE_URL}/si0057.php?__ksinr=${id}`,
    })
  }

  // Also check for si0057.php links without yvcs data
  const siPattern = /si0057\.php\?__ksinr=(\d+)/g
  while ((match = siPattern.exec(html)) !== null) {
    if (seen.has(match[1])) continue
    seen.add(match[1])

    // Try to extract info from surrounding HTML
    const id = match[1]
    meetings.push({
      id,
      committee: '',
      date: '',
      detailUrl: `${BASE_URL}/si0057.php?__ksinr=${id}`,
    })
  }

  return meetings.filter((m) => m.committee && m.date)
}

function parseAgenda(html: string): SessionNetAgendaItem[] {
  const items: SessionNetAgendaItem[] = []

  // SessionNet renders agenda in table rows
  // Look for TOP patterns and their descriptions
  const rowPattern = /<tr[^>]*class="[^"]*smc_toph[^"]*"[^>]*>[\s\S]*?<\/tr>/gi
  const rows = html.match(rowPattern) || []

  for (const row of rows) {
    // TOP number
    const topMatch = row.match(/(?:Ö|N)?\s*(\d+(?:\.\d+)*)\s*/)
    if (!topMatch) continue

    const number = topMatch[1]

    // Title - from the main content cell
    const titleMatch = row.match(/<td[^>]*class="[^"]*smc_topd[^"]*"[^>]*>([\s\S]*?)<\/td>/)
    let title = ''
    if (titleMatch) {
      title = titleMatch[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    }

    // Public/Non-public
    const isNonPublic = row.includes('>N<') || row.includes('>N ')
    const type = isNonPublic ? 'nicht-öffentlich' : 'öffentlich'

    // Template/Vorlage link
    const templateMatch = row.match(/vo0050\.php\?__kvonr=(\d+)/)
    const templateUrl = templateMatch
      ? `${BASE_URL}/vo0050.php?__kvonr=${templateMatch[1]}`
      : undefined

    if (title) {
      items.push({ number, title, type, templateUrl })
    }
  }

  // Fallback: if no smc_toph rows found, try generic parsing
  if (items.length === 0) {
    // Look for any TOP-like numbered items
    const genericPattern = /(?:TOP|Ö|N)\s*(\d+(?:\.\d+)*)[^<]*<[^>]*>([^<]{10,})/gi
    let genericMatch
    while ((genericMatch = genericPattern.exec(html)) !== null) {
      items.push({
        number: genericMatch[1],
        title: genericMatch[2].trim(),
        type: 'öffentlich',
      })
    }
  }

  return items
}
