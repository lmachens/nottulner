import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/ueber-uns')({
  component: UeberUnsPage,
})

function UeberUnsPage() {
  return (
    <article className="max-w-2xl mx-auto">
      <h1 className="font-serif text-3xl font-bold text-[var(--nottulner-ink)] mb-6">
        Über den Nottulner
      </h1>

      <div className="prose prose-sm max-w-none text-[var(--nottulner-ink)] leading-relaxed space-y-4">
        <p>
          <strong>Nottulner</strong> ist ein unabhängiges, faktenbasiertes Lokalportal für Nottuln
          und Umgebung. Wir berichten über das, was vor Ort passiert: Ratsentscheidungen,
          Vereinsleben, Gastronomie, Bauprojekte, Veranstaltungen.
        </p>

        <p>
          Die Idee: Lokale Informationen zugänglich machen, die sonst in Sitzungsprotokollen,
          Amtsblättern oder hinter Paywalls verschwinden. Nicht gegen irgendwen, sondern für
          informierte Bürgerinnen und Bürger.
        </p>

        <h2 className="font-serif text-xl font-bold text-[var(--nottulner-ink)] mt-8 mb-3">
          Wie wir arbeiten
        </h2>

        <p>
          Nottulner nutzt KI-Unterstützung bei der Artikelerstellung. Das bedeutet: Öffentliche
          Quellen (Ratsprotokolle, Pressemitteilungen, Partei-Websites) werden automatisch erfasst
          und als Entwurf aufbereitet. <strong>Jeder Artikel wird vor Veröffentlichung von einem
          Menschen geprüft und freigegeben.</strong>
        </p>

        <p>
          Wir kennzeichnen unsere Quellen transparent. Meinungsstücke sind klar als „Kommentar"
          markiert. Wir orientieren uns am Pressekodex des Deutschen Presserats.
        </p>

        <h2 className="font-serif text-xl font-bold text-[var(--nottulner-ink)] mt-8 mb-3">
          Wer dahinter steht
        </h2>

        <p>
          Nottulner wird betrieben von Leon Machens aus Nottuln. Das Projekt ist Mitglied im
          Netzwerk von{' '}
          <a
            href="https://correctiv.org/projekte/lokal/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--nottulner-green)] hover:underline"
          >
            CORRECTIV.Lokal
          </a>
          , Deutschlands größtem Netzwerk für Lokaljournalismus.
        </p>

        <h2 className="font-serif text-xl font-bold text-[var(--nottulner-ink)] mt-8 mb-3">
          Mitmachen
        </h2>

        <p>
          Du hast einen Tipp, eine Korrektur oder willst mitschreiben? Melde dich per E-Mail
          an{' '}
          <a
            href="mailto:redaktion@nottulner.de"
            className="text-[var(--nottulner-green)] hover:underline"
          >
            redaktion@nottulner.de
          </a>
          .
        </p>

        <h2 className="font-serif text-xl font-bold text-[var(--nottulner-ink)] mt-8 mb-3">
          Unterstützen
        </h2>

        <p>
          Nottulner ist werbefrei und kostenlos. Wenn du das Projekt unterstützen möchtest,
          kannst du das über{' '}
          <a
            href="https://steadyhq.com/nottulner"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--nottulner-green)] hover:underline"
          >
            Steady
          </a>
          {' '}ab 3 € im Monat tun. Das hilft uns, die Serverkosten zu decken und unabhängig
          zu bleiben.
        </p>
      </div>
    </article>
  )
}
