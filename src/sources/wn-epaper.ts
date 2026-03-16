/**
 * WN E-Paper API Client (Baumberge-Ausgabe)
 *
 * Liest WN-Artikel über die e-pages.dk API.
 * - Teaser-API: öffentlich, ~200 Zeichen Blurb pro Artikel
 * - Volltext-API: benötigt WN-Abo-Credentials (Token + SSO)
 * - Solr-Suche: öffentlich, Volltextsuche über alle Ausgaben
 */

const CUSTOMER = 'wnbaumberge'
const FOLDER_ID = '11829'
const UDID = '1772312344530_13821800'
const PREVALIDATED_TOKEN = '500563acbed2de384211a7965a36d71c'

const HEADERS = {
  Accept: '*/*',
  Origin: 'https://e-paper.wn.de',
  Referer: 'https://e-paper.wn.de/',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
}

// --- Types ---

export interface WnTeaser {
  page: number
  title: string
  supertitle?: string
  blurb: string
  category?: string
  bylines?: string[]
}

export interface WnFullArticle {
  page: number
  refid?: string
  external_id?: string
  priority?: number
  title: string
  supertitle?: string
  category?: string
  content_html: string
  content_text: string
  bylines?: string[]
}

export interface WnIssue {
  catalog: string
  date: string
  name?: string
}

export interface WnSearchResult {
  title: string
  publication_date: string
  page: number
  snippets: string[]
  catalog?: string
}

// --- HTTP ---

async function fetchJson<T = unknown>(url: string): Promise<T> {
  const res = await fetch(url, { headers: HEADERS })
  if (!res.ok) throw new Error(`WN API ${res.status}: ${url}`)
  return res.json() as Promise<T>
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { headers: HEADERS })
  if (!res.ok) throw new Error(`WN API ${res.status}: ${url}`)
  return res.text()
}

async function postJson<T = unknown>(url: string, body: object): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { ...HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`WN API ${res.status}: ${url}`)
  return res.json() as Promise<T>
}

// --- Public API (no auth needed) ---

/** Get the newest issue's catalog ID and date */
export async function getNewestIssue(): Promise<WnIssue> {
  const data = await fetchJson<{ titles: Array<{ newest_item: { catalog: number; publication_date: string; title: string } }> }>(
    `https://device.e-pages.dk/content/titles.php?titles=${CUSTOMER}/${FOLDER_ID}&include=name,newest_item,min_date,max_date`,
  )
  const item = data.titles?.[0]?.newest_item
  if (!item) throw new Error('Konnte aktuelle WN-Ausgabe nicht ermitteln')
  return {
    catalog: String(item.catalog),
    date: item.publication_date,
    name: item.title,
  }
}

/** Get available issues (up to `limit`) */
export async function getAvailableIssues(limit = 30): Promise<WnIssue[]> {
  const data = await fetchJson<{ items?: Array<{ catalog: string; publication_date: string; title?: string }> }>(
    `https://device.e-pages.dk/content/available5.php?titles=${CUSTOMER}/${FOLDER_ID}&limit=${limit}`,
  )
  return (data.items || []).map((i) => ({
    catalog: i.catalog,
    date: i.publication_date,
    name: i.title,
  }))
}

/** Get article teasers for an issue (public, no auth) */
export async function getTeasers(catalogId: string): Promise<{ date: string; pages: number; articles: WnTeaser[] }> {
  const data = await fetchJson<{
    published?: string
    pages?: number
    articles?: Array<{
      page?: number
      title?: string
      supertitle?: string
      blurb?: string
      category_name?: string
      bylines?: string[]
    }>
  }>(
    `https://device.e-pages.dk/content/teaser.php?customer=${CUSTOMER}&catalog=${catalogId}&max_count=200&allow_no_images_output=1&paragraph_blurb=1&vl_platform=desktopwebapp`,
  )

  return {
    date: data.published?.split(' ')[0] ?? '',
    pages: data.pages ?? 0,
    articles: (data.articles || [])
      .filter((a) => a.title)
      .map((a) => ({
        page: a.page ?? 0,
        title: a.title!,
        supertitle: a.supertitle,
        blurb: a.blurb ?? '',
        category: a.category_name,
        bylines: a.bylines,
      })),
  }
}

/** Search articles via Solr (public) */
export async function searchArticles(query: string, limit = 20): Promise<WnSearchResult[]> {
  const today = new Date().toISOString().split('T')[0]
  const data = await fetchJson<{
    results?: Array<{
      title: string
      publication_date: string
      page: number
      text_snippets?: string[]
      catalog?: string
    }>
  }>(
    `https://device.e-pages.dk/content/search/solr2.php?query=${encodeURIComponent(query)}&customer=${CUSTOMER}&limit=${limit}&offset=0&folder_id=${FOLDER_ID}&titles=${CUSTOMER}/${FOLDER_ID}&min_date=2007-01-02&max_date=${today}`,
  )

  return (data.results || []).map((r) => ({
    title: r.title,
    publication_date: r.publication_date,
    page: r.page,
    snippets: (r.text_snippets || []).map((s) => s.replace(/<\/?b>/g, '')),
    catalog: r.catalog,
  }))
}

// --- Authenticated API (WN-Abo needed) ---

/** SSO-Login via account.wn.de → returns sessionToken */
async function ssoLogin(email: string, password: string): Promise<string> {
  const res = await fetch('https://account.wn.de/api/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://account.wn.de',
      Referer: 'https://account.wn.de/login/',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
    },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`SSO-Login HTTP ${res.status}: ${text}`)
  }
  const data = (await res.json()) as { sessionToken?: string; message?: string }
  if (!data.sessionToken) {
    throw new Error(`SSO-Login fehlgeschlagen: ${data.message || 'kein Token'}`)
  }
  return data.sessionToken
}

async function validateSession(
  catalogId: string,
  ssoSessionId: string,
): Promise<string> {
  const data = await postJson<{ success: boolean; key?: string }>(
    `https://login-api.e-pages.dk/v1/e-paper.wn.de/private/validate/prefix/${CUSTOMER}/publication/${catalogId}/token?vl_platform=desktopwebapp`,
    {
      token: PREVALIDATED_TOKEN,
      udid: UDID,
      referrer_url: `https://e-paper.wn.de/titles/${CUSTOMER}/${FOLDER_ID}/publications/${catalogId}/pages/1`,
      vl_platform: 'desktopwebapp',
      'sso-sessionId': ssoSessionId,
    },
  )
  if (!data.success || !data.key) {
    throw new Error(`WN-Validate fehlgeschlagen: ${JSON.stringify(data)}`)
  }
  return data.key
}

function parseXmlArticles(xml: string): WnFullArticle[] {
  const articles: WnFullArticle[] = []
  const blocks = xml.match(/<article[\s\S]*?<\/article>/g) || []

  for (const block of blocks) {
    const page = block.match(/<page>(\d+)<\/page>/)?.[1]
    const refid = block.match(/<refid>([^<]+)<\/refid>/)?.[1]
    const external_id =
      (block.match(/<external_id><!\[CDATA\[([\s\S]*?)\]\]><\/external_id>/) ||
        block.match(/<external_id>([^<]+)<\/external_id>/))?.[1]
    const priority = block.match(/<priority>([^<]+)<\/priority>/)?.[1]
    const category =
      (block.match(/<category_name><!\[CDATA\[([\s\S]*?)\]\]><\/category_name>/) ||
        block.match(/<category_name>([^<]+)<\/category_name>/))?.[1]
    const supertitle = block.match(/<supertitle><!\[CDATA\[([\s\S]*?)\]\]><\/supertitle>/)?.[1]?.trim()
    const title =
      (block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/) ||
        block.match(/<title>([^<]+)<\/title>/))?.[1]?.trim()
    const contentHtml = block.match(/<content><!\[CDATA\[([\s\S]*?)\]\]><\/content>/)?.[1]?.trim()

    const bylineMatches = block.match(/<byline><!\[CDATA\[([\s\S]*?)\]\]><\/byline>/g)
    const bylines = bylineMatches
      ?.map((b) => b.match(/<!\[CDATA\[([\s\S]*?)\]\]>/)?.[1]?.trim())
      .filter(Boolean) as string[] | undefined

    if (!title && !contentHtml) continue

    articles.push({
      page: page ? parseInt(page) : 0,
      refid,
      external_id,
      priority: priority ? parseInt(priority) : undefined,
      title: title ?? '',
      supertitle,
      category,
      content_html: contentHtml ?? '',
      content_text: contentHtml
        ? contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        : '',
      bylines,
    })
  }

  return articles
}

/** Get full article texts for an issue (requires WN-Abo credentials).
 *  Uses auto-login via SSO API (WN_EMAIL + WN_PASSWORD env vars). */
export async function getFullArticles(
  catalogId: string,
  email?: string,
  password?: string,
): Promise<{ date: string; articles: WnFullArticle[] }> {
  const wnEmail = email || process.env.WN_EMAIL
  const wnPassword = password || process.env.WN_PASSWORD
  if (!wnEmail || !wnPassword) {
    throw new Error('WN_EMAIL und WN_PASSWORD werden für Volltext benötigt')
  }
  const ssoToken = await ssoLogin(wnEmail, wnPassword)
  const sessionKey = await validateSession(catalogId, ssoToken)
  const xml = await fetchText(
    `https://front.e-pages.dk/session-cc/${sessionKey}/${CUSTOMER}/${catalogId}/content/default5.php?vl_platform=desktopwebapp&supports=enrichment_vlinternal_url,external_audio`,
  )
  const date = xml.match(/<published>([^<]+)<\/published>/)?.[1]?.split(' ')[0] ?? ''
  return { date, articles: parseXmlArticles(xml) }
}
