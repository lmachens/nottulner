import { createAPIFileRoute } from '@tanstack/react-start/api'

export const APIRoute = createAPIFileRoute('/api/feed')({
  GET: async () => {
    const { db } = await import('../../lib/db.server')
    const articles = db
      .query<
        {
          slug: string
          title: string
          summary: string | null
          category: string
          published_at: string | null
        },
        []
      >(
        `SELECT slug, title, summary, category, published_at
         FROM articles WHERE status = 'published'
         ORDER BY published_at DESC LIMIT 30`,
      )
      .all()

    const baseUrl = process.env.BASE_URL ?? 'https://nottuln.news'

    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

    const items = articles
      .map(
        (a) => `    <item>
      <title>${esc(a.title)}</title>
      <link>${baseUrl}/artikel/${a.slug}</link>
      <guid isPermaLink="true">${baseUrl}/artikel/${a.slug}</guid>
      <description>${esc(a.summary ?? '')}</description>
      <category>${esc(a.category)}</category>
      ${a.published_at ? `<pubDate>${new Date(a.published_at).toUTCString()}</pubDate>` : ''}
    </item>`,
      )
      .join('\n')

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>nottuln.news - Lokalnachrichten</title>
    <link>${baseUrl}</link>
    <description>Faktenbasierte Lokalnachrichten für Nottuln und Umgebung.</description>
    <language>de-de</language>
    <atom:link href="${baseUrl}/api/feed" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    })
  },
})
