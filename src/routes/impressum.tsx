import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/impressum')({
  component: ImpressumPage,
  head: () => ({
    meta: [{ title: 'Impressum - Nottulner' }],
  }),
})

function ImpressumPage() {
  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      <h1 className="headline-display text-3xl mb-6">Impressum</h1>
      <hr className="editorial-rule-heavy mb-6 w-16" />

      <div className="max-w-2xl text-sm leading-relaxed text-[var(--nottulner-ink)] space-y-4">
        <p className="font-semibold">
          Verantwortlich im Sinne des § 18 Abs. 2 MStV:
        </p>
        <p>
          Leon Machens<br />
          [Adresse]<br />
          [PLZ Ort]
        </p>
        <p>
          E-Mail: [E-Mail-Adresse]<br />
          Telefon: [Telefonnummer]
        </p>

        <h2 className="headline-article text-xl pt-4">Haftungshinweis</h2>
        <p>
          Trotz sorgfältiger inhaltlicher Kontrolle übernehmen wir keine Haftung
          für die Inhalte externer Links. Für den Inhalt der verlinkten Seiten
          sind ausschließlich deren Betreiber verantwortlich.
        </p>

        <h2 className="headline-article text-xl pt-4">KI-Hinweis</h2>
        <p>
          Einige Artikel auf nottulner.de werden mit Unterstützung von
          Künstlicher Intelligenz (Claude, Anthropic) erstellt. Alle KI-generierten
          Inhalte werden vor Veröffentlichung redaktionell geprüft und
          gegebenenfalls überarbeitet. Die redaktionelle Verantwortung liegt
          beim Herausgeber.
        </p>
      </div>
    </main>
  )
}
