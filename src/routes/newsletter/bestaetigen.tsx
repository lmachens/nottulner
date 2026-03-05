import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const confirmSubscription = createServerFn({ method: 'GET' }).handler(
  async ({ data: token }: { data: string }) => {
    const { db } = await import('../../lib/db')
    const sub = db
      .query<{ id: number; confirmed: number }, [string]>(
        `SELECT id, confirmed FROM subscribers WHERE confirm_token = ?`,
      )
      .get(token)

    if (!sub) return { status: 'invalid' as const }
    if (sub.confirmed) return { status: 'already' as const }

    db.run(
      `UPDATE subscribers SET confirmed = 1, confirm_token = NULL WHERE id = ?`,
      [sub.id],
    )
    return { status: 'confirmed' as const }
  },
)

export const Route = createFileRoute('/newsletter/bestaetigen')({
  validateSearch: (search: Record<string, unknown>) => ({
    token: (search.token as string) ?? '',
  }),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: ({ deps }) => confirmSubscription({ data: deps.token }),
  component: ConfirmPage,
})

function ConfirmPage() {
  const result = Route.useLoaderData()

  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      <div className="max-w-lg mx-auto text-center">
        {result.status === 'confirmed' ? (
          <>
            <h1 className="headline-display text-3xl mb-3">Willkommen!</h1>
            <p className="text-[var(--nottulner-ink-soft)]">
              Deine Anmeldung ist bestätigt. Du erhältst ab sofort den Nottulner Newsletter.
            </p>
          </>
        ) : result.status === 'already' ? (
          <>
            <h1 className="headline-display text-3xl mb-3">Bereits bestätigt</h1>
            <p className="text-[var(--nottulner-ink-soft)]">
              Deine Anmeldung wurde bereits bestätigt.
            </p>
          </>
        ) : (
          <>
            <h1 className="headline-display text-3xl mb-3">Ungültiger Link</h1>
            <p className="text-[var(--nottulner-ink-soft)]">
              Dieser Bestätigungslink ist ungültig oder abgelaufen.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
