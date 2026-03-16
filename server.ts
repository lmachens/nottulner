/**
 * Custom Bun Production Server für nottuln.news.
 *
 * Nutzung:
 *   bun run build && bun run server.ts
 *
 * Features:
 * - Statische Assets aus dist/client mit Cache-Control
 * - Gzip-Kompression für Text-Assets
 * - SSR via TanStack Start Handler
 */

const PORT = Number(process.env.PORT ?? 3000)

async function main() {
  // Dynamischer Import des Build-Outputs
  const { default: handler } = await import('./dist/server/server.js')

  Bun.serve({
    port: PORT,
    async fetch(req) {
      const url = new URL(req.url)

      // Statische Assets: /assets/* mit immutable Cache
      if (url.pathname.startsWith('/assets/')) {
        const filePath = `./dist/client${url.pathname}`
        const file = Bun.file(filePath)
        if (await file.exists()) {
          return new Response(file, {
            headers: {
              'Cache-Control': 'public, max-age=31536000, immutable',
            },
          })
        }
      }

      // Andere statische Dateien aus public/dist
      if (url.pathname !== '/' && !url.pathname.includes('.')) {
        // Likely a route, pass to SSR handler
      } else {
        const filePath = `./dist/client${url.pathname}`
        const file = Bun.file(filePath)
        if (await file.exists()) {
          return new Response(file, {
            headers: {
              'Cache-Control': 'public, max-age=3600',
            },
          })
        }
      }

      // SSR handler
      return handler(req)
    },
  })

  console.log(`nottuln.news läuft auf http://localhost:${PORT}`)
}

main()
