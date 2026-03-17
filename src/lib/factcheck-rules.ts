/**
 * Strikte Quellenregeln für Faktenchecks
 *
 * Diese Regeln definieren, welche Quellen für Faktenchecks akzeptabel sind
 * und wie sie bewertet werden müssen.
 */

/**
 * Quellenkategorien nach Vertrauenswürdigkeit
 */
export const SOURCE_CATEGORIES = {
  TIER_1_PRIMARY: {
    name: 'Primärquellen (höchste Vertrauenswürdigkeit)',
    description: 'Offizielle Dokumente, Behörden, wissenschaftliche Publikationen',
    examples: [
      'Offizielle Behördendokumente (Gemeinde Nottuln, Kreis Coesfeld, Landesbehörden)',
      'Gesetzestexte und Verordnungen',
      'Peer-Review wissenschaftliche Studien',
      'Amtliche Statistiken (Statistische Landesämter, Destatis)',
      'Ratsbeschlüsse und SessionNet-Vorlagen',
      'Offizielle Pressemitteilungen von Behörden',
      'Gerichtsdokumente und Urteile',
    ],
    confidence_weight: 1.0,
  },
  TIER_2_REPUTABLE: {
    name: 'Seriöse Sekundärquellen',
    description: 'Etablierte Medien mit Redaktionsstandards',
    examples: [
      'Überregionale Zeitungen (FAZ, SZ, Zeit, Spiegel)',
      'Lokale Tageszeitungen (WN, MZ) - mit Aktualitätsprüfung',
      'Öffentlich-rechtliche Medien (ARD, ZDF, WDR)',
      'Nachrichtenagenturen (dpa, Reuters)',
      'Fachmedien mit Redaktion',
    ],
    confidence_weight: 0.8,
    requirements: [
      'Aktualität prüfen: Artikel darf nicht älter als veröffentlichte Fakten sein',
      'Autor muss genannt sein',
      'Originalquelle muss zitiert werden',
    ],
  },
  TIER_3_SPECIALIZED: {
    name: 'Spezialisierte Quellen',
    description: 'Fachorganisationen und Experten',
    examples: [
      'Universitäten und Forschungseinrichtungen',
      'Fachverbände (wenn unabhängig)',
      'Think Tanks mit transparenter Finanzierung',
      'Sachverständige mit nachweisbarer Expertise',
    ],
    confidence_weight: 0.7,
    requirements: [
      'Interessenkonflikte prüfen und offenlegen',
      'Qualifikation der Quelle nachweisen',
      'Transparenz über Finanzierung',
    ],
  },
  TIER_4_PARTISAN: {
    name: 'Parteiische Quellen',
    description: 'Quellen mit erkennbaren Interessen - nur mit Einordnung nutzbar',
    examples: [
      'Partei-Websites und Pressemitteilungen',
      'Lobbyorganisationen',
      'Interessengruppen (z.B. Windsinn Nottuln)',
      'Aktivisten-Websites',
      'Corporate Blogs',
    ],
    confidence_weight: 0.4,
    requirements: [
      'MUSS als Interessengruppe gekennzeichnet werden',
      'NICHT als objektive Quelle verwenden',
      'NUR für Meinungen/Positionen, NICHT für Fakten',
      'Gegenpositionen recherchieren und darstellen',
      'Finanzierung/Hintergrund offenlegen',
    ],
  },
  TIER_5_UNRELIABLE: {
    name: 'Unzuverlässige Quellen - NICHT verwenden',
    description: 'Quellen ohne Qualitätssicherung',
    examples: [
      'Social Media Posts ohne Verifikation',
      'Anonyme Blogs',
      'Websites ohne Impressum',
      'Bekannte Desinformationsquellen',
      'Satirische Inhalte',
      'User-Generated Content ohne Überprüfung',
    ],
    confidence_weight: 0.0,
    action: 'ABLEHNEN - nicht für Faktenchecks verwenden',
  },
} as const

/**
 * Regeln für die Bewertung von Quellen
 */
export const SOURCE_EVALUATION_RULES = `## Quellenregeln für Faktenchecks

### 1. Primärquellengebot

**Grundregel**: Nutze IMMER die ursprünglichste verfügbare Quelle.

- ❌ FALSCH: "Laut WN beträgt das Budget 2 Mio. Euro"
- ✅ RICHTIG: "Laut Ratsbeschluss vom XX.XX.XXXX beträgt das Budget 2 Mio. Euro"

Wenn WN eine Behörde zitiert, gehe zur Behörde. Wenn eine Partei Zahlen nennt, finde die Primärquelle.

### 2. Aktualitätsprinzip

**Bei zeitabhängigen Fakten**: Die neueste verfügbare Quelle hat Vorrang.

- Alte WN-Artikel können veraltete Zahlen enthalten
- Ratsbeschlüsse können geändert worden sein
- Immer prüfen: Ist das die aktuellste Information?

**Ausnahme**: Historische Fakten bleiben wahr (z.B. "2020 wurde beschlossen...")

### 3. Transparenzgebot

**Jeder Faktencheck MUSS enthalten**:

1. **Vollständige Quellenangabe**:
   - Titel des Dokuments
   - Herausgeber/Autor
   - Datum (Veröffentlichung UND Abruf)
   - URL (wenn online)
   - Seitenzahl (bei PDFs)

2. **Zugriffsinformation**:
   - "Abruf: XX.XX.XXXX"
   - Bei Bezahlschranke: "Zugang erforderlich"
   - Bei Archivierung: Link zu Web Archive

3. **Kontext**:
   - Warum ist diese Quelle vertrauenswürdig?
   - Gibt es potenzielle Interessenkonflikte?

### 4. Mehrquellenprinzip

**Bei wichtigen Faktenchecks**: Mindestens 2 unabhängige Quellen.

- Besonders bei kontroversen Themen
- Bei Zahlen: Primärquelle + unabhängige Bestätigung
- Bei Expertenmeinungen: Mehrere Experten mit unterschiedlichen Perspektiven

### 5. Interessenkonflikt-Prüfung

**Vor Nutzung einer Quelle prüfen**:

- Wer finanziert die Quelle?
- Welches Interesse könnte die Quelle haben?
- Gibt es wirtschaftliche/politische Abhängigkeiten?

**Bei Interessenkonflikten**:
- Klar kennzeichnen: "Laut [Interessengruppe X], die [Interesse Y] vertritt..."
- Nicht als neutrale Quelle darstellen
- Gegenpositionen recherchieren

### 6. Expertenqualifikation

**Experten nur nutzen, wenn**:

- Qualifikation zum Thema nachweisbar
- Unabhängigkeit gegeben oder Abhängigkeiten offengelegt
- Konsens in der Fachwelt berücksichtigt wird
- Einzelmeinungen als solche gekennzeichnet werden

**Vorsicht bei**:
- Selbsternannten Experten
- "Unabhängigen Studien" ohne Peer-Review
- Experten mit wirtschaftlichem Interesse am Thema

### 7. Lokale Spezialregeln

**Für Nottuln-spezifische Faktenchecks**:

1. **Gemeinde Nottuln**:
   - SessionNet: Offizielle Dokumente, hohe Vertrauenswürdigkeit
   - Gemeinde-Website: Offizielle Informationen
   - Pressemitteilungen: Verwendbar, aber als Behördenposition kennzeichnen

2. **WN (Westfälische Nachrichten)**:
   - Lokales Monopol: Oft einzige Quelle
   - IMMER Datum prüfen - nicht ältere Artikel als Primärquelle
   - Wenn WN Behörden zitiert: Zur Primärquelle gehen
   - Bei Zahlen: Quelle der WN recherchieren

3. **Partei-Websites** (SPD, CDU, Grüne, FDP, UBG):
   - NUR für Partei-Positionen verwenden
   - NICHT für Faktenchecks neutraler Aussagen
   - Zahlen/Behauptungen NICHT übernehmen ohne Primärquelle
   - Immer kennzeichnen: "Die [Partei] behauptet..."

4. **Windsinn-Nottuln.info & ähnliche**:
   - Klar als Interessengruppe kennzeichnen
   - NUR für Darstellung von Positionen
   - NICHT als Faktenbasis
   - Bei Zahlen: Primärquelle recherchieren

### 8. Verdikts-Regeln

**Confidence-Level bestimmt Verdict**:

- **95-100% sicher + Tier 1-2 Quellen** → "Richtig" oder "Falsch"
- **80-94% sicher + gute Quellen** → "Größtenteils richtig/falsch"
- **60-79% sicher** → "Teilweise richtig"
- **40-59% sicher** → "Unbelegt" (nicht genug Beweise)
- **Unter 40%** → Kein Faktencheck veröffentlichen, mehr recherchieren

**Spezialfälle**:
- "Veraltet": Wenn frühere Aussage stimmte, aber überholt ist
- "Kontext fehlt": Wenn Fakten stimmen, aber irreführend präsentiert
- "Nicht überprüfbar": Bei Meinungen, Zukunftsprognosen ohne Basis

### 9. Quellenausschlüsse

**Diese Quellen NIEMALS für Faktenchecks verwenden**:

- Social Media ohne Verifikation
- Anonyme Blogs/Websites
- Quellen ohne Impressum
- Bekannte Fake-News-Seiten
- Satirische Inhalte (außer zur Aufklärung)
- Wikipedia als Primärquelle (nur als Ausgangspunkt)

### 10. Recherche-Prozess

**Schritte für jeden Faktencheck**:

1. **Claim verstehen**: Was genau wird behauptet?
2. **Primärquelle finden**: Wer hat die Information ursprünglich?
3. **Kontext recherchieren**: Gibt es wichtige Zusatzinfos?
4. **Aktualität prüfen**: Ist das die neueste Information?
5. **Gegencheck**: Gibt es widersprechende Quellen?
6. **Interessenkonflikte**: Wer profitiert von dieser Aussage?
7. **Expertencheck**: Was sagen unabhängige Fachleute?
8. **Dokumentation**: Alle Quellen mit vollständigen Angaben

**Bei Unsicherheit**:
- Lieber "Unbelegt" als falsche Einstufung
- Transparenz über Unsicherheiten
- Bei wichtigen Fällen: Mehr Zeit investieren

---

Diese Regeln sind NICHT verhandelbar. Faktenchecks mit unzureichenden Quellen MÜSSEN abgelehnt werden.
`

/**
 * Prompt-Zusatz für automatische Fact-Check-Recherche via Claude Code
 */
export const FACTCHECK_RESEARCH_PROMPT = `${SOURCE_EVALUATION_RULES}

## Deine Aufgabe

Du sollst einen Faktencheck durchführen. Nutze deine verfügbaren Tools:

- **WebSearch**: Suche nach Primärquellen, offiziellen Dokumenten, aktuellen Informationen
- **WebFetch**: Lade Websites, PDFs, offizielle Dokumente
- **Read**: Lese lokale Dateien (z.B. gespeicherte SessionNet-Dokumente)
- **Bash**: Führe Recherche-Befehle aus

### Recherche-Strategie

1. **Primärquellen identifizieren**:
   - Gibt es offizielle Dokumente? (SessionNet, Gemeinderatsbeschlüsse, Behörden)
   - Gibt es Gesetzestexte, Verordnungen?
   - Gibt es amtliche Statistiken?

2. **Aktualität sicherstellen**:
   - Ist die Information noch aktuell?
   - Gab es neuere Beschlüsse/Updates?
   - Bei WN-Artikeln: Ist das die neueste Berichterstattung?

3. **Unabhängige Bestätigung**:
   - Finde mindestens eine zweite unabhängige Quelle
   - Prüfe, ob andere seriöse Medien berichten
   - Bei Zahlen: Cross-Check mit offiziellen Statistiken

4. **Kontext recherchieren**:
   - Fehlt wichtiger Kontext?
   - Gibt es Hintergrundinformationen?
   - Wird etwas wichtiges verschwiegen?

5. **Gegencheck**:
   - Gibt es widersprechende Quellen?
   - Was sagen Kritiker/andere Perspektiven?
   - Ist die Darstellung einseitig?

### Output-Format

Gib deine Recherche als JSON zurück:

\`\`\`json
{
  "verdict": "richtig" | "falsch" | "teilweise-richtig" | "unbelegt" | "veraltet" | "kontext-fehlt",
  "confidence": 85,
  "claim": "Die zu prüfende Behauptung",
  "explanation": "Ausführliche Erklärung des Faktenchecks (300-500 Wörter)",
  "sources": [
    {
      "title": "Ratsbeschluss XYZ",
      "url": "https://...",
      "publisher": "Gemeinde Nottuln",
      "date": "2024-03-15",
      "accessed": "2024-03-20",
      "tier": "TIER_1_PRIMARY",
      "quote": "Relevantes Zitat aus der Quelle",
      "reliability_note": "Offizielle Behördenquelle"
    }
  ],
  "context": "Zusätzlicher wichtiger Kontext",
  "related_facts": ["Fact-ID von verwandten Fakten"],
  "keywords": ["windkraft", "nottuln", "ratsbeschluss"]
}
\`\`\`

### Qualitätskriterien

- Mindestens 1 Tier-1 oder Tier-2 Quelle
- Bei kontroversen Claims: Mindestens 2 unabhängige Quellen
- Vollständige Quellenangaben mit Datum
- Confidence-Level transparent begründet
- Interessenkonflikte offengelegt
- Kontext eingeordnet

### Ablehnungskriterien

Wenn du KEINE ausreichenden Quellen findest:
- Verdict: "unbelegt"
- Confidence: entsprechend niedrig
- Explanation: Transparent erklären, was fehlt
- Sources: Dokumentieren, was du gesucht hast

**NIEMALS Fakten erfinden oder raten!**
`
