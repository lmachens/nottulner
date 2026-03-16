import { createAPIFileRoute } from '@tanstack/react-start/api'

export const APIRoute = createAPIFileRoute('/api/sitemap')({
  GET: async () => {
    const { db } = await import('../../lib/db.server')
    const articles = db
      .query<{ slug: string; updated_at: string | null; published_at: string | null }, []>(
        `SELECT slug, updated_at, published_at FROM articles WHERE status = 'published' ORDER BY published_at DESC`,
      )
      .all()

    const baseUrl = process.env.BASE_URL ?? 'https://nottuln.news'
    const categories = ['wn', 'rat', 'faktencheck', 'lokal', 'parteien']

    const urls = [
      `  <url><loc>${baseUrl}/</loc><changefreq>hourly</changefreq><priority>1.0</priority></url>`,
      ...categories.map(c => `  <url><loc>${baseUrl}/rubrik/${c}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`),
      `  <url><loc>${baseUrl}/ueber-uns</loc><changefreq>monthly</changefreq><priority>0.3</priority></url>`,
      `  <url><loc>${baseUrl}/newsletter</loc><changefreq>monthly</changefreq><priority>0.4</priority></url>`,
      `  <url><loc>${baseUrl}/impressum</loc><changefreq>yearly</changefreq><priority>0.1</priority></url>`,
      `  <url><loc>${baseUrl}/datenschutz</loc><changefreq>yearly</changefreq><priority>0.1</priority></url>`,
      ...articles.map(a => {
        const lastmod = a.updated_at ?? a.published_at ?? ''
        return `  <url><loc>${baseUrl}/artikel/${a.slug}</loc>${lastmod ? `<lastmod>${lastmod.split('T')[0]}</lastmod>` : ''}<priority>0.8</priority></url>`
      }),
    ]

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    })
  },
})
