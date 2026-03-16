/**
 * Verifizierte Fakten-Datenbank für Faktencheck.
 *
 * Jeder Fakt hat:
 * - topic: Schlagwort für Topic-Matching
 * - keywords: Wörter die im Artikel vorkommen müssen um diesen Fakt zu laden
 * - fact: Der verifizierte Fakt als Text
 * - source: Quellenangabe
 * - date: Stand der Verifizierung
 */

export interface VerifiedFact {
  topic: string
  keywords: string[]
  fact: string
  source: string
  date: string
}

export const VERIFIED_FACTS: VerifiedFact[] = [
  // === WINDKRAFT ALLGEMEIN ===
  {
    topic: 'windkraft',
    keywords: ['infraschall', 'gesundheit', 'lärm'],
    fact: 'Infraschall: 3,5h Autofahrt erzeugt so viel Infraschall wie 27 Jahre Wohnen in 300m Entfernung zu einer WEA (Uni Bayreuth). McKenna et al. 2025 (Joule, Metaanalyse 400+ Studien): "No correlation with low-frequency noise with today\'s turbines".',
    source: 'Uni Bayreuth; McKenna et al. 2025 (Joule, DOI: 10.1016/j.joule.2024.11.016)',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['schattenwurf', 'schatten'],
    fact: 'Schattenwurf: max. 8h tatsächlich / 30h astronomisch pro Jahr (LAI-Hinweise). McKenna et al. 2025: "Keine solide wissenschaftliche Grundlage" für Gesundheitseffekte durch Schlagschatten.',
    source: 'LAI-Hinweise; McKenna et al. 2025 (Joule)',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['lärm', 'dezibel', 'db', 'ta lärm', 'nachtlärm'],
    fact: 'TA Lärm nachts: 35 dB(A) reines Wohngebiet, 40 dB(A) allgemeines Wohngebiet, 45 dB(A) Misch-/Außenbereich.',
    source: 'TA Lärm',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['immobilien', 'hauswert', 'wertverlust', 'grundstück'],
    fact: 'Immobilienwerte: RWI 2019: 7,1% Wertverlust innerhalb 1km, bis 23% für ältere Häuser (vor 1950). RWI 2024: durchschnittlich 1,8% in 1-2km. Dröes/Koster (NL, 2021): Anlagen >150m: -5,4%. Berkeley/PIK PNAS 2024: Wertverlust peakt nach 3 Jahren, erholt sich dann; für nach 2017 errichtete Anlagen kein signifikanter Effekt. ALLE Studien beziehen sich auf Bestandsanlagen, nicht auf moderne 270m-Anlagen.',
    source: 'RWI 2019, RWI 2024, Dröes/Koster 2021, Berkeley/PIK PNAS 2024',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['co2', 'klimaschutz', 'emission', 'einsparung'],
    fact: 'CO2-Einsparung: 6.000-10.000t pro Windrad/Jahr. 106 Mio. t CO2 durch Wind vermieden (2024). Deutschland Pro-Kopf CO2: 9,7t/Jahr vs. Weltdurchschnitt ~5t.',
    source: 'klimafakten.de; Destatis',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['kosten', 'strompreis', 'gestehungskosten', 'kernkraft', 'atom'],
    fact: 'Stromgestehungskosten 2024: Wind/Solar 4,1-9,2 ct/kWh vs. Kernkraft-Neubau 13,6-49,0 ct/kWh vs. Braunkohle 15,1-25,7 ct/kWh. Kernkraft-Neubau-Werte OHNE Rückbau/Endlagerung. Hinkley Point C: Strike Price von 10,3 auf ~15 ct/kWh, Baukosten 18 auf 43-48 Mrd. GBP.',
    source: 'Fraunhofer ISE; IWR; EDF',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['eeg', 'gemeinde', 'beteiligung', 'einnahmen'],
    fact: '§6 EEG: 0,2 ct/kWh für Gemeinden im 2,5-km-Radius (Verteilung nach Flächenanteil). §29 GewStG: Bis zu 90% Gewerbesteuer an Standortgemeinde (seit 2021), nur bei Betreibern die ausschließlich Energieerzeugung betreiben.',
    source: 'EEG §6; GewStG §29',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['volllaststunden', 'leistung', 'ertrag', 'kapazität'],
    fact: 'Volllaststunden Onshore: 1.800-3.200h/Jahr je nach Standort (Fraunhofer ISE). Flottendurchschnitt ~1.750h (inkl. alter Kleinanlagen). Neue 250m+-Anlagen ~2.500h. Technische Verfügbarkeit: ~98%.',
    source: 'Fraunhofer ISE; Fraunhofer IEE Windmonitor',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['abregelung', 'netz', 'engpass', 'redispatch'],
    fact: 'Abregelung 2024: 9,4 TWh (3,5% der EE-Produktion). Netzengpasskosten: 4.200 Mio. (2022) -> 3.335 Mio. (2023) -> 2.776 Mio. (2024), davon 554 Mio. (20%) EE-Entschädigungen. Pro Kopf: ~7 EUR/Jahr für EE-Entschädigungen. 96,5% des EE-Stroms kommen beim Verbraucher an.',
    source: 'SMARD Jahresbericht (smard.de); BNetzA',
    date: '2026-02',
  },
  {
    topic: 'windkraft',
    keywords: ['speicher', 'batterie', 'pumpspeicher'],
    fact: 'Speicherkapazität Ende 2025: ~65,5 GWh (25,5 GWh Batterie + 40 GWh Pumpspeicher). Speicherbedarf 2030: ~100 GWh. Batteriespeicher-Wachstum 2025: +38%.',
    source: 'Fraunhofer ISE',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['südlink', 'ultranet', 'netzausbau', 'trasse'],
    fact: 'SuedLink (4 GW): vollständig genehmigt seit Oktober 2024, in 6 Bundesländern im Bau, Fertigstellung Ende 2028. Ultranet (2 GW): vollständig genehmigt seit Oktober 2025, Bau läuft, Fertigstellung Ende 2026.',
    source: 'BNetzA',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['rotmilan', 'vogelschlag', 'vogel', 'artenschutz'],
    fact: 'Rotmilan: Suchflug ~40m Höhe, selten >80m. Bei 266m-Anlage mit 170m Rotor -> Rotorunterkante ~96m. Skrabal et al. 2025: höherer Rotor-Boden-Abstand = weniger Kollisionen, ABER größerer Rotordurchmesser = MEHR Kollisionen. LIFE EUROKITE: Todesursachen Rotmilan DE: Fressfeinde 41%, Schienenverkehr 12%, Straßenverkehr 10%, WEA 8%.',
    source: 'Biologische Station Paderborn; Skrabal et al. 2025 (Biological Conservation); LIFE EUROKITE (LIFE18 NAT/AT/000048)',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['fledermaus', 'fledermäuse', 'barotrauma'],
    fact: 'Fledermäuse: 95% der Flüge unter 144m. Schutz: Gondelmonitoring + ProBat-Software (Standard seit 2014). NRW-Leitfaden: Abschaltung bei Wind <6 m/s UND Temp >10C (April-Oktober, nachts). Ertragsverlust durch Abschaltung: 1-4%.',
    source: 'Leibniz-IZW; NRW-Leitfaden 2017; RENEBAT',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['kranich', 'zugvogel', 'vogelzug'],
    fact: 'Kranich: 54 Schlagopfer in DE seit 2002. Kollisionsgefährdung "sehr gering" (LfU Brandenburg 2020). Bis 50.000 über NRW an guten Zugtagen. NRW: 1.000m Ausschlussbereich um Brutplätze. Kranich-Meldekette: Ehrenamtliche NABU-Beobachter melden Massenzug -> temporäre WEA-Abschaltung.',
    source: 'Vogelschutzwarte Brandenburg/Dürr-Kartei; LfU Brandenburg 2020; NABU NRW',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['recycling', 'flächenverbrauch', 'versiegelung'],
    fact: 'Flächenverbrauch WEA: ~0,5 ha versiegelt, 97% der Fläche weiter nutzbar. Recyclingquote: ~90%. Bauzeit pro Anlage: 3-6 Monate.',
    source: 'UBA',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['bnk', 'befeuerung', 'blinken', 'licht'],
    fact: 'BNK (Bedarfsgesteuerte Nachtkennzeichnung): bis zu 98% weniger Lichtemissionen.',
    source: 'BNK-Verordnung',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['strommix', 'erneuerbar', 'anteil'],
    fact: 'Strommix 2024: 59,4% erneuerbar, 40,6% fossil (Destatis, Bruttostromerzeugung). Eurostat (Bruttostromverbrauch): 54,1%. Klimaziel 2030: 80% EE (EEG 2023, §1 Abs. 2). EE am Endenergieverbrauch (Strom+Wärme+Verkehr): ~22%.',
    source: 'Destatis; Eurostat; EEG 2023',
    date: '2026-01',
  },
  {
    topic: 'windkraft',
    keywords: ['fossil', 'import', 'klimaschäden', 'klimakosten'],
    fact: 'Fossile Importe 2024: 69-76 Mrd. EUR/Jahr. Klimaschäden DE 2000-2021: mind. 145 Mrd. EUR. Prognose 2022-2050: 280-900 Mrd. EUR. Ahrtal-Flut 2021: >40 Mrd. EUR Gesamtschaden, 180+ Tote.',
    source: 'AG Energiebilanzen; KfW; BMWK-Studie; IÖW/Prognos/GWS; bpb',
    date: '2026-01',
  },

  // === NRW-SPEZIFISCH ===
  {
    topic: 'nrw',
    keywords: ['mindestabstand', '1000m', 'abstand', 'nrw'],
    fact: 'NRW 1000m-Mindestabstand: ABGESCHAFFT seit August 2023. Aktuell gelten: Immissionsschutz (TA Lärm, Schattenwurf) + optisch bedrängende Wirkung (2H-Regel, §249 Abs. 10 BauGB seit 01.02.2023). Bei 267m-Anlagen: 2H = 534m.',
    source: '§249 Abs. 10 BauGB',
    date: '2026-01',
  },
  {
    topic: 'nrw',
    keywords: ['moratorium', '36a', 'lplg', 'genehmigungsstopp', 'pause'],
    fact: '§36a LPLG NRW (Windenergie-Moratorium): In Kraft seit 15. Februar 2025. Pausiert Genehmigungen AUSSERHALB geplanter Windenergiegebiete für 12 Monate (verlängerbar). Ausnahmen: Repowering nach §16b BImSchG, Anträge mit vollständigen Unterlagen vor 15. April 2024.',
    source: 'wirtschaft.nrw; §36a LPLG NRW',
    date: '2026-01',
  },
  {
    topic: 'nrw',
    keywords: ['regionalplan', 'münsterland', 'windenergiegebiet'],
    fact: 'Regionalplan Münsterland: 277 Windenergiegebiete, ca. 15.750 ha, rechtswirksam seit 17. April 2025. Münsterland Flächenziel: 12.670 ha (wird mit 15.500 ha übererfüllt).',
    source: 'Bezirksregierung Münster',
    date: '2026-01',
  },

  // === NOTTULN-SPEZIFISCH ===
  {
    topic: 'nottuln',
    keywords: ['windrad', 'windkraft', 'wea', 'windenergie', 'windpark', 'nottuln'],
    fact: 'Bestehende WEA in Nottuln: 9 (davon 6 bleiben, 3 Repowering). Geplant: 18 WEA (Mix aus Neubau und Repowering). Nach Abschluss: 24 WEA insgesamt. Genehmigungsstatus: 9 genehmigt, 9 mit Vorbescheid, 1 im Bauleitverfahren.',
    source: 'nottuln.de',
    date: '2026-01',
  },
  {
    topic: 'nottuln',
    keywords: ['stockum', 'stadtwerke münster', 'stadtwerke'],
    fact: 'Stockum-Projekt: 7 Anlagen, 266-267m Höhe, Betreiber: Stadtwerke Münster. ~30.000 Haushalte Strom. Frühester Baubeginn: 2028. Vorbescheide am 29.01.2025 erteilt, vor Inkrafttreten des §36a (15.02.2025) - daher Bestandsschutz, NICHT vom Moratorium betroffen.',
    source: 'nottuln.de; Kreis Coesfeld Stellungnahme 18.09.2025',
    date: '2026-01',
  },
  {
    topic: 'nottuln',
    keywords: ['vorbescheid', 'genehmigung', 'kreis coesfeld'],
    fact: 'Vorbescheide rechtmäßig (Kreis Coesfeld, 18.09.2025): Erteilt auf Grundlage der damals geltenden Rechtslage, vor §36a. §9 Abs. 1 BImSchG ist eine Soll-Vorschrift - im Regelfall Quasi-Anspruch auf Erteilung. Da alle Voraussetzungen erfüllt, war der Kreis zur positiven Bescheidung verpflichtet.',
    source: 'Kreis Coesfeld Stellungnahme 18.09.2025; §9 BImSchG',
    date: '2026-01',
  },
  {
    topic: 'nottuln',
    keywords: ['nottuln.wind', 'bürgerbeteiligung', 'bürgerwind', 'gmbh'],
    fact: 'Nottuln.Wind GmbH: Gesellschaft für Bürgerbeteiligung an Erneuerbaren Energien. Gründungsbeschluss Februar 2026. Sondersitzung Rat 10.02.2026: Beschluss über Gesellschaftsvertrag. Registrierung: buergerwind@nottuln.de.',
    source: 'Facebook @gemeindenottuln (08.02.2026); SessionNet Vorlage 151/2025',
    date: '2026-02',
  },
  {
    topic: 'nottuln',
    keywords: ['fnp', 'flächennutzungsplan', 'konzentrationszone'],
    fact: 'FNP-Aufhebung (86. FNP-Änderung): 45. FNP-Änderung (2004) mit 2 Konzentrationszonen war nie wirksam (BVerwG 2020, Bekanntmachungsmangel). Aufstellungsbeschluss: 21.06.2022 (18:5:3). Feststellungsbeschluss: 19.09.2023 (22:5:1). Rechtskraft: 09.11.2023.',
    source: 'SessionNet Vorlage 126/2023',
    date: '2026-01',
  },
  {
    topic: 'nottuln',
    keywords: ['buxtrup', '97. fnp'],
    fact: 'WEA Buxtrup (97. FNP-Änderung): Einzelne WEA, 4. Windfläche in Nottuln. Zwei Varianten: 5,56 MW/246m oder 6,00 MW/249,5m. Im LSG "Nonnenbach/Staatsforst Münster". Direktverbrauch an nahegelegene Ziegelei geplant. Aufstellungsbeschluss: 10.12.2024.',
    source: 'SessionNet Vorlage 165/2025',
    date: '2026-01',
  },
  {
    topic: 'nottuln',
    keywords: ['baumberge', 'landschaftsschutz', 'naturschutz'],
    fact: 'Baumberge: LANDSCHAFTSSCHUTZGEBIET (NICHT Naturschutzgebiet) - rechtlich wichtiger Unterschied. Regionalplan Ziel 5: südliche Höhenlagen geschützt, geplante WEA-Standorte NICHT betroffen.',
    source: 'Regionalplan Münsterland',
    date: '2026-01',
  },
  {
    topic: 'nottuln',
    keywords: ['gegenwind', 'windsinn', 'petition', 'bürgerinitiative', 'opposition'],
    fact: 'Gegenwind Nottuln + Windsinn Nottuln: Bürgerinitiativen gegen Windpark. Petition "STOPP der Münsteraner Mega-Windräder in Nottuln": 1.714 Unterschriften (abgeschlossen), davon 1.141 aus Nottuln (5,7% der Einwohner).',
    source: 'Petitionsplattform; windsinn-nottuln.info',
    date: '2026-01',
  },
  {
    topic: 'nottuln',
    keywords: ['bechsteinfledermaus', 'roruper holz', 'ffh'],
    fact: 'Bechsteinfledermaus: Erhaltungsziel im FFH-Gebiet "Roruper Holz mit Kestenbusch" (DE-4009-301), 642m von Stockum-WKA. Flughöhe 1-5m, Kollisionsrisiko an WKA "unwahrscheinlich" (KNE).',
    source: 'FFH-Gebiet DE-4009-301; KNE',
    date: '2026-01',
  },
]

/**
 * Findet relevante verifizierte Fakten basierend auf dem Artikeltext.
 * Gibt nur Fakten zurück, bei denen mindestens ein Keyword im Text vorkommt.
 */
export function findRelevantFacts(text: string): VerifiedFact[] {
  const lower = text.toLowerCase()
  return VERIFIED_FACTS.filter((f) =>
    f.keywords.some((kw) => lower.includes(kw.toLowerCase())),
  )
}

/**
 * Baut den Faktencheck-Prompt zusammen.
 */
export async function buildFactCheckPrompt(
  title: string,
  content: string,
  sourcesJson?: string | null,
): Promise<{ prompt: string; factsUsed: number }> {
  const facts = findRelevantFacts(`${title} ${content}`)
  const factsBlock = facts.length > 0 ? formatFactsForPrompt(facts) : ''
  const { REDAKTIONSREGELN } = await import('./prompts')

  let sourcesInfo = ''
  try {
    const sources = sourcesJson ? JSON.parse(sourcesJson) as Array<{ url: string; title: string }> : []
    if (sources.length > 0) {
      sourcesInfo = '\n\nOriginalquellen des Artikels:\n' + sources.map(s => `- ${s.title}: ${s.url}`).join('\n')
    }
  } catch {}

  const prompt = `Du bist Faktenprüfer von nottuln.news, eines Lokalportals für Nottuln (NRW).

${REDAKTIONSREGELN}
${factsBlock}
${sourcesInfo}

---

Prüfe den folgenden Artikel-Entwurf. Nutze WebSearch um Behauptungen zu recherchieren die nicht durch die verifizierten Fakten oben abgedeckt sind.

Titel: ${title}

Artikel:
---
${content}
---

Aufgaben:
1. Prüfe JEDEN überprüfbaren Fakt im Artikel
2. Nutze die verifizierten Fakten oben für bekannte Themen
3. Recherchiere per WebSearch alle anderen Behauptungen (Zahlen, Fakten, Aussagen)
4. Besuche wenn möglich die Originalquelle des Artikels und vergleiche
5. Markiere jeden Fakt als:
   - KORREKT (mit Quelle)
   - UNGENAU (was stimmt nicht, korrekte Info + Quelle)
   - FALSCH (was stimmt nicht, korrekte Info + Quelle)
   - NICHT PRÜFBAR (warum nicht)

WICHTIG:
- Nur als FALSCH markieren was du BEWEISEN kannst
- Jede Korrektur braucht eine konkrete Quelle mit URL
- Im Zweifel: NICHT PRÜFBAR
- Keine Fakten erfinden!

Gib einen strukturierten Faktencheck-Bericht zurück.`

  return { prompt, factsUsed: facts.length }
}

/**
 * Führt Faktencheck mit Live-Recherche via claude -p durch.
 * Schreibt Prompt in Temp-Datei, ruft claude -p als Subprocess auf.
 */
export async function runFactCheck(
  title: string,
  content: string,
  sourcesJson?: string | null,
): Promise<{ result: string; factsUsed: number }> {
  const { writeFileSync, unlinkSync } = await import('fs')
  const { tmpdir } = await import('os')
  const { join } = await import('path')

  const { prompt, factsUsed } = await buildFactCheckPrompt(title, content, sourcesJson)

  const tmpFile = join(tmpdir(), `nn-fc-${Date.now()}.txt`)
  writeFileSync(tmpFile, prompt, 'utf-8')

  try {
    const proc = Bun.spawn(
      ['claude', '-p', '--model', 'sonnet', '--allowedTools', 'WebSearch,WebFetch'],
      {
        stdin: Bun.file(tmpFile),
        stdout: 'pipe',
        stderr: 'pipe',
        env: { ...process.env, CLAUDECODE: undefined },
      },
    )

    const output = await new Response(proc.stdout).text()
    const exitCode = await proc.exited

    if (exitCode !== 0 || !output.trim()) {
      const stderr = await new Response(proc.stderr).text()
      throw new Error(`claude -p failed (exit ${exitCode}): ${stderr.substring(0, 200)}`)
    }

    return { result: output.trim(), factsUsed }
  } finally {
    try { unlinkSync(tmpFile) } catch {}
  }
}

/**
 * Formatiert relevante Fakten als Prompt-Abschnitt für Claude.
 * Gibt leeren String zurück wenn keine relevanten Fakten gefunden.
 */
export function formatFactsForPrompt(facts: VerifiedFact[]): string {
  if (facts.length === 0) return ''

  const grouped = new Map<string, VerifiedFact[]>()
  for (const f of facts) {
    const list = grouped.get(f.topic) ?? []
    list.push(f)
    grouped.set(f.topic, list)
  }

  let result = '\n\n## VERIFIZIERTE FAKTEN - Prüfe den Artikel dagegen!\n\n'
  result += 'Die folgenden Fakten wurden gegen Originalquellen verifiziert. '
  result += 'Wenn der Artikel Behauptungen enthält die diesen Fakten widersprechen, '
  result += 'weise im Artikeltext darauf hin (z.B. "Laut [Quelle] beträgt X allerdings Y").\n'
  result += 'Wenn du dir NICHT SICHER bist ob ein Widerspruch vorliegt, schreibe NICHTS dazu.\n\n'

  for (const [topic, topicFacts] of grouped) {
    result += `### ${topic.charAt(0).toUpperCase() + topic.slice(1)}\n`
    for (const f of topicFacts) {
      result += `- ${f.fact} (Quelle: ${f.source}, Stand: ${f.date})\n`
    }
    result += '\n'
  }

  return result
}
