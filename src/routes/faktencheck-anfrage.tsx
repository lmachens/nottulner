import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { createSubmission } from '../lib/factcheck.server'
import { validateEmail, sanitizeText } from '../lib/validation'

const submitClaimAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const claim = sanitizeText(data.get('claim') as string, 1000)
    const source_url = sanitizeText(data.get('source_url') as string, 500)
    const context = sanitizeText(data.get('context') as string, 2000)
    const submitter_name = sanitizeText(data.get('submitter_name') as string, 100)
    const submitter_email_raw = data.get('submitter_email') as string

    // Validate email if provided
    if (submitter_email_raw) {
      const emailValidation = validateEmail(submitter_email_raw)
      if (!emailValidation.valid) {
        return { success: false, error: emailValidation.error }
      }
    }

    if (!claim || claim.length < 10) {
      return { success: false, error: 'Behauptung muss mindestens 10 Zeichen lang sein' }
    }

    const id = createSubmission({
      claim,
      source_url: source_url || undefined,
      context: context || undefined,
      submitter_name: submitter_name || undefined,
      submitter_email: submitter_email_raw || undefined,
      status: 'pending',
    })

    return { success: true, id }
  }
)

export const Route = createFileRoute('/faktencheck-anfrage')({
  component: FactCheckSubmissionPage,
})

function FactCheckSubmissionPage() {
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const formData = new FormData(e.currentTarget)

    try {
      const result = await submitClaimAction({ data: formData })
      if (result.success) {
        setSubmitted(true)
      } else if ('error' in result) {
        setError(result.error)
      }
    } catch (err) {
      setError('Ein Fehler ist aufgetreten. Bitte versuchen Sie es später erneut.')
    }
  }

  return (
    <main className="page-container py-16 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-serif text-4xl font-bold text-[var(--nn-green)] mb-4">
          Faktencheck-Anfrage
        </h1>

        <p className="text-lg text-[var(--nn-ink)] mb-8">
          Sie haben eine Behauptung über Nottuln gelesen und möchten wissen, ob sie stimmt? Reichen
          Sie sie hier ein - wir prüfen sie für Sie.
        </p>

        {submitted ? (
          <div className="bg-green-50 border border-green-200 rounded-sm p-6">
            <h2 className="font-serif text-xl font-bold text-green-800 mb-2">
              ✓ Vielen Dank für Ihre Einreichung!
            </h2>
            <p className="text-green-700 mb-4">
              Wir haben Ihre Anfrage erhalten und werden sie prüfen. Bei hoher Priorität werden wir
              sie innerhalb von 48 Stunden bearbeiten.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="text-sm text-green-700 hover:text-green-800 underline"
            >
              Weitere Behauptung einreichen
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-sm p-4">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-sm p-4">
              <h3 className="font-semibold text-blue-900 mb-2">💡 Tipp</h3>
              <p className="text-sm text-blue-800">
                Je genauer Sie die Behauptung formulieren und die Quelle angeben, desto schneller
                können wir sie überprüfen.
              </p>
            </div>

            <div>
              <label
                htmlFor="claim"
                className="block text-sm font-semibold text-[var(--nn-ink)] mb-2"
              >
                Behauptung * <span className="font-normal text-[var(--nn-ink-muted)]">(Pflichtfeld)</span>
              </label>
              <textarea
                id="claim"
                name="claim"
                rows={4}
                className="w-full px-4 py-3 border border-[var(--nn-rule)] rounded-sm text-base focus:outline-none focus:border-[var(--nn-green)] transition-colors"
                placeholder="z.B. 'Die Gemeinde Nottuln hat 200.000€ für das Windkraft-Projekt ausgegeben'"
                required
                minLength={10}
                maxLength={1000}
              />
              <p className="text-xs text-[var(--nn-ink-muted)] mt-1">
                Formulieren Sie die Behauptung so präzise wie möglich.
              </p>
            </div>

            <div>
              <label
                htmlFor="source_url"
                className="block text-sm font-semibold text-[var(--nn-ink)] mb-2"
              >
                Quelle (URL oder Angabe)
              </label>
              <input
                type="text"
                id="source_url"
                name="source_url"
                className="w-full px-4 py-3 border border-[var(--nn-rule)] rounded-sm text-base focus:outline-none focus:border-[var(--nn-green)] transition-colors"
                placeholder="z.B. https://... oder 'Leserbrief in WN vom 15.03.2024'"
                maxLength={500}
              />
              <p className="text-xs text-[var(--nn-ink-muted)] mt-1">
                Wo haben Sie diese Behauptung gelesen oder gehört?
              </p>
            </div>

            <div>
              <label
                htmlFor="context"
                className="block text-sm font-semibold text-[var(--nn-ink)] mb-2"
              >
                Zusätzlicher Kontext
              </label>
              <textarea
                id="context"
                name="context"
                rows={3}
                className="w-full px-4 py-3 border border-[var(--nn-rule)] rounded-sm text-base focus:outline-none focus:border-[var(--nn-green)] transition-colors"
                placeholder="Gibt es weitere Informationen, die für die Überprüfung wichtig sein könnten?"
                maxLength={2000}
              />
            </div>

            <div className="border-t border-[var(--nn-rule)] pt-6">
              <h3 className="text-sm font-semibold text-[var(--nn-ink)] mb-4">
                Kontaktdaten (optional)
              </h3>
              <p className="text-sm text-[var(--nn-ink-muted)] mb-4">
                Wenn Sie informiert werden möchten, sobald wir die Behauptung geprüft haben, geben
                Sie bitte Ihre E-Mail-Adresse an.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="submitter_name"
                    className="block text-sm font-semibold text-[var(--nn-ink)] mb-2"
                  >
                    Name
                  </label>
                  <input
                    type="text"
                    id="submitter_name"
                    name="submitter_name"
                    className="w-full px-4 py-3 border border-[var(--nn-rule)] rounded-sm text-base focus:outline-none focus:border-[var(--nn-green)] transition-colors"
                    placeholder="Ihr Name"
                    maxLength={100}
                  />
                </div>

                <div>
                  <label
                    htmlFor="submitter_email"
                    className="block text-sm font-semibold text-[var(--nn-ink)] mb-2"
                  >
                    E-Mail
                  </label>
                  <input
                    type="email"
                    id="submitter_email"
                    name="submitter_email"
                    className="w-full px-4 py-3 border border-[var(--nn-rule)] rounded-sm text-base focus:outline-none focus:border-[var(--nn-green)] transition-colors"
                    placeholder="ihre.email@beispiel.de"
                    maxLength={255}
                  />
                </div>
              </div>
            </div>

            <div className="bg-gray-50 border border-[var(--nn-rule-light)] rounded-sm p-4">
              <h4 className="text-sm font-semibold text-[var(--nn-ink)] mb-2">
                🔒 Datenschutz
              </h4>
              <p className="text-xs text-[var(--nn-ink-muted)]">
                Ihre Daten werden ausschließlich zur Bearbeitung Ihrer Anfrage verwendet und nicht
                an Dritte weitergegeben. Wenn Sie keine Kontaktdaten angeben, wird Ihre Anfrage
                anonym bearbeitet.
              </p>
            </div>

            <button
              type="submit"
              className="w-full bg-[var(--nn-green)] text-white px-6 py-4 rounded-sm text-lg font-semibold hover:bg-[var(--nn-green-light)] transition-colors"
            >
              Faktencheck-Anfrage einreichen
            </button>
          </form>
        )}

        <div className="mt-12 border-t border-[var(--nn-rule)] pt-8">
          <h2 className="font-serif text-2xl font-bold text-[var(--nn-ink)] mb-4">
            Häufige Fragen
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-[var(--nn-ink)] mb-2">
                Wie lange dauert die Überprüfung?
              </h3>
              <p className="text-sm text-[var(--nn-ink-muted)]">
                Dringende Anfragen werden innerhalb von 48 Stunden bearbeitet. Bei komplexen
                Recherchen kann es länger dauern.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[var(--nn-ink)] mb-2">
                Welche Behauptungen werden geprüft?
              </h3>
              <p className="text-sm text-[var(--nn-ink-muted)]">
                Wir prüfen überprüfbare Faktenbehauptungen über Nottuln und Umgebung. Reine
                Meinungsäußerungen können nicht faktengeprüft werden.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-[var(--nn-ink)] mb-2">
                Wird mein Name veröffentlicht?
              </h3>
              <p className="text-sm text-[var(--nn-ink-muted)]">
                Nein, Ihre Kontaktdaten werden niemals veröffentlicht. Der Faktencheck selbst wird
                anonym publiziert.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
