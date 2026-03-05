import { db } from "../src/lib/db";

const articles = [
  {
    slug: "rat-beschliesst-haushalt-2026",
    title: "Rat beschließt Haushalt 2026: Investitionen in Schulen und Radwege",
    content: `Der Rat der Gemeinde Nottuln hat in seiner Sitzung am Dienstagabend den Haushalt für das Jahr 2026 verabschiedet. Mit den Stimmen von CDU, SPD und Grünen wurde der Entwurf der Verwaltung angenommen.

Schwerpunkte der Investitionen sind die Sanierung der Grundschule in Appelhülsen (2,3 Mio. Euro) sowie der Ausbau des Radwegenetzes zwischen Nottuln und Darup (850.000 Euro).

"Wir setzen damit ein klares Zeichen für Bildung und nachhaltige Mobilität", sagte Bürgermeisterin Dr. Doris Block nach der Abstimmung. Die UBG hatte einen Änderungsantrag eingebracht, der höhere Mittel für die Straßensanierung vorsah, konnte sich damit aber nicht durchsetzen.

Der Haushalt sieht Gesamtausgaben von 58,2 Millionen Euro vor. Die Grundsteuer B bleibt unverändert bei 493 Prozentpunkten.`,
    summary: "Der Gemeinderat hat den Haushalt 2026 verabschiedet. Schwerpunkte: Schulsanierung und Radwege.",
    category: "rat",
    status: "published",
    sources: JSON.stringify([{ url: "https://nottuln.de", title: "Gemeinde Nottuln", accessed_at: "2026-03-04" }]),
    published_at: "2026-03-04T18:00:00",
  },
  {
    slug: "curry-calle-eroeffnet-wieder",
    title: "Curry Calle eröffnet wieder: Neuer Betreiber übernimmt ab April",
    content: `Gute Nachrichten für Currywurst-Fans: Die Curry Calle an der Stiftsstraße öffnet nach mehrmonatiger Pause wieder ihre Türen. Ab dem 1. April übernimmt ein neuer Betreiber den beliebten Imbiss.

"Die Nachfrage war einfach da", sagt der neue Inhaber Marco Tenberge. Er plant, das bewährte Konzept beizubehalten und um einige vegetarische Optionen zu erweitern.

Die Öffnungszeiten werden zunächst Dienstag bis Samstag von 11 bis 20 Uhr sein. Eine offizielle Eröffnungsfeier ist für den 5. April geplant.`,
    summary: "Die Curry Calle an der Stiftsstraße eröffnet ab April unter neuem Betreiber.",
    category: "lokal",
    status: "published",
    sources: JSON.stringify([]),
    published_at: "2026-03-03T10:00:00",
  },
  {
    slug: "wn-ueberblick-5-maerz",
    title: "Was heute in der WN steht: 5. März 2026",
    content: `Die Westfälischen Nachrichten berichten heute über folgende Themen aus Nottuln und Umgebung:

**Nottuln:** Die Gemeinde plant eine Informationsveranstaltung zum Bebauungsplan "Hanhoff" am 12. März im Forum der Gesamtschule. Anwohner können Einwendungen vorbringen.

**Appelhülsen:** Der Sportverein TuS Appelhülsen feiert sein 100-jähriges Bestehen. Ein Festprogramm über drei Tage ist für Juni geplant.

**Darup:** Die Sanierung der K22 zwischen Darup und Nottuln beginnt am 18. März. Eine Umleitung über Havixbeck wird eingerichtet.

**Kreis Coesfeld:** Der Kreistag berät über die Erhöhung der Kreisumlage. Mehrere Gemeinden haben Widerspruch angekündigt.`,
    summary: "Bebauungsplan Hanhoff, 100 Jahre TuS Appelhülsen, K22-Sanierung und Kreisumlage.",
    category: "wn",
    status: "published",
    sources: JSON.stringify([{ url: "https://wn.de", title: "Westfälische Nachrichten", accessed_at: "2026-03-05" }]),
    published_at: "2026-03-05T07:00:00",
  },
  {
    slug: "cdu-fordert-mehr-parkplaetze",
    title: "CDU Nottuln fordert mehr Parkplätze am Stiftsplatz",
    content: `Die CDU-Fraktion im Gemeinderat hat einen Antrag zur Schaffung zusätzlicher Parkplätze am Stiftsplatz eingereicht. Hintergrund sind Beschwerden von Einzelhändlern über fehlende Kundenparkplätze, insbesondere an Markttagen.

"Die Attraktivität unseres Ortskerns hängt auch von der Erreichbarkeit ab", begründet Fraktionsvorsitzender Johannes Waldmann den Antrag. Konkret schlägt die CDU vor, die Fläche hinter der alten Amtmannei als zusätzlichen Parkraum zu erschließen.

Die Grünen kritisierten den Vorschlag als "Schritt in die falsche Richtung" und verwiesen auf das beschlossene Mobilitätskonzept, das den Radverkehr stärken soll.

Der Antrag wird voraussichtlich in der nächsten Sitzung des Planungsausschusses am 19. März beraten.`,
    summary: "Die CDU will mehr Parkplätze am Stiftsplatz. Grüne dagegen.",
    category: "parteien",
    status: "published",
    sources: JSON.stringify([{ url: "https://cdu-nottuln.de", title: "CDU Nottuln", accessed_at: "2026-03-02" }]),
    published_at: "2026-03-02T14:00:00",
  },
  {
    slug: "faktencheck-windraeder-nottuln",
    title: "Faktencheck: Wie viele Windräder stehen tatsächlich in Nottuln?",
    content: `In sozialen Medien kursiert die Behauptung, Nottuln habe "die höchste Windrad-Dichte im Münsterland". Das stimmt nicht.

**Die Fakten:**

Aktuell stehen im Gemeindegebiet Nottuln 12 Windenergieanlagen (Stand: Februar 2026). Das entspricht einer Dichte von etwa 0,12 Anlagen pro Quadratkilometer.

Zum Vergleich: Die Gemeinde Rosendahl kommt auf 18 Anlagen bei kleinerer Fläche (0,19/km²), Billerbeck auf 15 Anlagen (0,15/km²).

**Im Genehmigungsverfahren** befinden sich derzeit zwei weitere Anlagen im Bereich "Stevern-Nord". Die öffentliche Auslegung der Unterlagen läuft bis zum 28. März.

**Quellen:** Landesamt für Natur, Umwelt und Verbraucherschutz NRW (LANUV), Marktstammdatenregister der Bundesnetzagentur.`,
    summary: "Hat Nottuln die höchste Windrad-Dichte im Münsterland? Ein Faktencheck.",
    category: "faktencheck",
    status: "published",
    sources: JSON.stringify([
      { url: "https://www.lanuv.nrw.de", title: "LANUV NRW", accessed_at: "2026-03-01" },
      { url: "https://www.marktstammdatenregister.de", title: "Marktstammdatenregister", accessed_at: "2026-03-01" },
    ]),
    published_at: "2026-03-01T12:00:00",
  },
];

const insert = db.prepare(`
  INSERT OR IGNORE INTO articles (slug, title, content, summary, category, status, sources, published_at)
  VALUES ($slug, $title, $content, $summary, $category, $status, $sources, $published_at)
`);

for (const article of articles) {
  insert.run({
    $slug: article.slug,
    $title: article.title,
    $content: article.content,
    $summary: article.summary,
    $category: article.category,
    $status: article.status,
    $sources: article.sources,
    $published_at: article.published_at,
  });
}

console.log(`Seeded ${articles.length} articles.`);
