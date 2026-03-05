import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/datenschutz')({
  component: DatenschutzPage,
  head: () => ({
    meta: [{ title: 'Datenschutz - Nottulner' }],
  }),
})

function DatenschutzPage() {
  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      <h1 className="headline-display text-3xl mb-6">Datenschutzerklärung</h1>
      <hr className="editorial-rule-heavy mb-6 w-16" />

      <div className="max-w-2xl text-sm leading-relaxed text-[var(--nottulner-ink)] space-y-4">
        <h2 className="headline-article text-xl">1. Verantwortlicher</h2>
        <p>
          Leon Machens<br />
          [Adresse]<br />
          E-Mail: [E-Mail-Adresse]
        </p>

        <h2 className="headline-article text-xl pt-4">2. Hosting</h2>
        <p>
          Diese Website wird auf einem Server der Hetzner Online GmbH
          (Industriestr. 25, 91710 Gunzenhausen) in Deutschland gehostet.
          Server-Logfiles (IP-Adresse, Zeitpunkt, aufgerufene Seite) werden
          für maximal 7 Tage gespeichert und danach automatisch gelöscht.
          Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse
          an der Sicherheit und Funktionsfähigkeit der Website).
        </p>

        <h2 className="headline-article text-xl pt-4">3. Newsletter</h2>
        <p>
          Bei Anmeldung zum Newsletter speichern wir deine E-Mail-Adresse und
          optional deinen Namen. Die Anmeldung erfolgt per Double-Opt-In: Nach
          Eingabe deiner E-Mail erhältst du eine Bestätigungsmail. Erst nach Klick
          auf den Bestätigungslink wirst du in den Verteiler aufgenommen.
        </p>
        <p>
          Der Versand erfolgt über Resend (Resend, Inc., USA). Mit Resend besteht
          ein Data Processing Agreement (DPA). Du kannst den Newsletter jederzeit
          über den Abmeldelink in jeder Ausgabe abbestellen.
          Rechtsgrundlage: Art. 6 Abs. 1 lit. a DSGVO (Einwilligung).
        </p>

        <h2 className="headline-article text-xl pt-4">4. KI-Verarbeitung</h2>
        <p>
          Zur Erstellung von Artikelentwürfen werden öffentlich zugängliche
          Informationen (z.B. Pressemitteilungen, Ratsprotokolle) an die
          Claude API (Anthropic, USA) übermittelt. Es werden keine
          personenbezogenen Daten an die API gesendet.
        </p>

        <h2 className="headline-article text-xl pt-4">5. Cookies</h2>
        <p>
          Diese Website verwendet ausschließlich technisch notwendige Cookies
          (z.B. Session-Cookie für den Admin-Bereich). Es werden keine
          Tracking-Cookies oder Cookies zu Werbezwecken eingesetzt.
        </p>

        <h2 className="headline-article text-xl pt-4">6. Keine Analyse-Tools</h2>
        <p>
          Wir verwenden kein Google Analytics und keine vergleichbaren
          Tracking-Tools. Es findet keine Profilbildung statt.
        </p>

        <h2 className="headline-article text-xl pt-4">7. Deine Rechte</h2>
        <p>
          Du hast das Recht auf Auskunft, Berichtigung, Löschung und
          Einschränkung der Verarbeitung deiner Daten sowie das Recht auf
          Datenübertragbarkeit. Wende dich dazu an die oben genannte
          E-Mail-Adresse. Du hast zudem das Recht, dich bei einer
          Aufsichtsbehörde zu beschweren.
        </p>
      </div>
    </main>
  )
}
