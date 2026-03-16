/**
 * Partei-News Scraper für Nottuln Parteien
 *
 * Scrapt Artikel/News von:
 * - Grüne Nottuln (TYPO3, expand-Links)
 * - SPD Nottuln (WordPress, REST API)
 * - UBG Nottuln (statische Seite)
 * - CDU Kreisverband Coesfeld (generisch)
 */

const HEADERS = {
  'User-Agent': 'nottuln.news/1.0',
  Accept: 'text/html,application/xhtml+xml,application/json',
}

export interface PartyArticle {
  party: string
  title: string
  url: string
  excerpt: string
  date?: string
}

// --- Grüne Nottuln (TYPO3) ---

export async function scrapeGruene(): Promise<PartyArticle[]> {
  const html = await fetchText('https://gruene-nottuln.de/aktuelles')
  const articles: PartyArticle[] = []

  // Match expand links with surrounding context
  const pattern = /<a\s+href="(https:\/\/gruene-nottuln\.de\/aktuelles\/expand\/\d+[^"]*)"[^>]*>([^<]+)<\/a>/g
  const seen = new Set<string>()
  let match

  while ((match = pattern.exec(html)) !== null) {
    const url = match[1].replace(/#.*$/, '')
    if (seen.has(url)) continue
    seen.add(url)

    const title = match[2].trim()

    // Find the excerpt (next <p> after this link)
    const afterLink = html.substring(match.index + match[0].length, match.index + match[0].length + 2000)
    const excerptMatch = afterLink.match(/<p>([^<]{20,})</)
    const excerpt = excerptMatch
      ? excerptMatch[1].replace(/<[^>]+>/g, '').trim().substring(0, 300)
      : ''

    articles.push({
      party: 'Grüne Nottuln',
      title,
      url,
      excerpt,
    })
  }

  return articles
}

// --- SPD Nottuln (WordPress REST API) ---

export async function scrapeSPD(): Promise<PartyArticle[]> {
  try {
    const data = await fetchJson<Array<{
      title: { rendered: string }
      link: string
      excerpt: { rendered: string }
      date: string
    }>>('https://spd-nottuln.de/wp-json/wp/v2/posts?per_page=20&orderby=date&order=desc')

    return data.map((post) => ({
      party: 'SPD Nottuln',
      title: post.title.rendered.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#8211;/g, '–'),
      url: post.link,
      excerpt: post.excerpt.rendered.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim().substring(0, 300),
      date: post.date.split('T')[0],
    }))
  } catch {
    // Fallback: scrape HTML
    return scrapeSPDFallback()
  }
}

async function scrapeSPDFallback(): Promise<PartyArticle[]> {
  const html = await fetchText('https://spd-nottuln.de/news/')
  const articles: PartyArticle[] = []

  const linkPattern = /href="(https:\/\/spd-nottuln\.de\/[^"]*\/)"[^>]*>([^<]+)/g
  const seen = new Set<string>()
  let match

  while ((match = linkPattern.exec(html)) !== null) {
    const url = match[1]
    const title = match[2].trim()
    if (seen.has(url) || title.length < 10) continue
    if (url.includes('impressum') || url.includes('datenschutz') || url.includes('wp-')) continue
    seen.add(url)

    articles.push({ party: 'SPD Nottuln', title, url, excerpt: '' })
  }

  return articles
}

// --- UBG Nottuln (statische Seite) ---

export async function scrapeUBG(): Promise<PartyArticle[]> {
  const html = await fetchText('https://ubg-nottuln.de')
  const articles: PartyArticle[] = []

  // UBG structure: <small class="aktuell_datum">25<br>Feb</small> ... <a href="/slug"><h3>Title</h3></a>
  // Then excerpt in <div class="aktuell_nachricht"><p>...</p>
  const blockPattern = /<small[^>]*aktuell_datum[^>]*>(\d+)<br\s*\/?>(\w+)<\/small>[\s\S]*?<a\s+href="(\/[a-z0-9-]+)"[^>]*>\s*<h3[^>]*>([^<]+)<\/h3>[\s\S]*?<div[^>]*aktuell_nachricht[^>]*>\s*<p>([^<]*)/g
  let match

  while ((match = blockPattern.exec(html)) !== null) {
    const day = match[1]
    const monthStr = match[2]
    const path = match[3]
    const title = match[4].trim()
    const excerpt = match[5].trim()

    const monthMap: Record<string, string> = {
      Jan: '01', Feb: '02', Mrz: '03', Mär: '03', Apr: '04', Mai: '05', Jun: '06',
      Jul: '07', Aug: '08', Sep: '09', Okt: '10', Nov: '11', Dez: '12',
    }
    const month = monthMap[monthStr] ?? '01'
    const year = parseInt(month) <= new Date().getMonth() + 1 ? '2026' : '2025'
    const date = `${year}-${month}-${day.padStart(2, '0')}`

    articles.push({
      party: 'UBG Nottuln',
      title,
      url: `https://ubg-nottuln.de${path}`,
      excerpt,
      date,
    })
  }

  return articles
}

// --- CDU Kreisverband Coesfeld ---

export async function scrapeCDU(): Promise<PartyArticle[]> {
  // CDU KV Coesfeld - WordPress site
  try {
    const data = await fetchJson<Array<{
      date: string
      link: string
      title: { rendered: string }
      excerpt: { rendered: string }
    }>>('https://cdu-kv-coesfeld.de/wp-json/wp/v2/posts?per_page=10&_fields=date,link,title,excerpt')

    return data
      .filter((p) => {
        // Nur Nottuln-relevante Beiträge
        const text = `${p.title.rendered} ${p.excerpt.rendered}`.toLowerCase()
        return text.includes('nottuln') || text.includes('appelhülsen') || text.includes('darup')
      })
      .map((p) => ({
        party: 'CDU Kreisverband Coesfeld',
        title: p.title.rendered.replace(/&#8211;/g, '-').replace(/&#8230;/g, '...').replace(/&amp;/g, '&'),
        url: p.link,
        excerpt: p.excerpt.rendered.replace(/<[^>]+>/g, '').trim().substring(0, 300),
        date: p.date.split('T')[0],
      }))
  } catch {
    return []
  }
}

// --- Fetch full article text from any party page ---

export async function fetchArticleText(url: string): Promise<string> {
  const html = await fetchText(url)
  // Strip HTML, extract main content
  const bodyMatch = html.match(/<main[\s\S]*?<\/main>/i) ||
    html.match(/<article[\s\S]*?<\/article>/i) ||
    html.match(/<div[^>]*class="[^"]*content[^"]*"[^>]*>[\s\S]*?<\/div>/i)

  const content = bodyMatch ? bodyMatch[0] : html
  return content
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<header[\s\S]*?<\/header>/gi, '')
    .replace(/<footer[\s\S]*?<\/footer>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 10000)
}

// --- All parties ---

export async function scrapeAllParties(): Promise<PartyArticle[]> {
  const results = await Promise.allSettled([
    scrapeGruene(),
    scrapeSPD(),
    scrapeUBG(),
    scrapeCDU(),
  ])

  const articles: PartyArticle[] = []
  for (const result of results) {
    if (result.status === 'fulfilled') {
      articles.push(...result.value)
    }
  }
  return articles
}

// --- Helpers ---

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`${res.status}: ${url}`)
  return res.text()
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { ...HEADERS, Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`${res.status}: ${url}`)
  return res.json() as Promise<T>
}
