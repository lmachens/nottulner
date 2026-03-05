import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const unsubscribeFn = createServerFn({ method: 'GET' }).handler(
  async ({ data: token }: { data: string }) => {
    const { db } = await import('../../lib/db')
    const sub = db
      .query<{ id: number }, [string]>(
        `SELECT id FROM subscribers WHERE unsubscribe_token = ? AND unsubscribed_at IS NULL`,
      )
      .get(token)

    if (!sub) return { status: 'invalid' as const }

    db.run(
      `UPDATE subscribers SET unsubscribed_at = datetime('now'), confirmed = 0 WHERE id = ?`,
      [sub.id],
    )
    return { status: 'unsubscribed' as const }
  },
)

export const Route = createFileRoute('/newsletter/abmelden')({
  validateSearch: (search: Record<string, unknown>) => ({
    token: (search.token as string) ?? '',
  }),
  loaderDeps: ({ search }) => ({ token: search.token }),
  loader: ({ deps }) => unsubscribeFn({ data: deps.token }),
  component: UnsubscribePage,
})

function UnsubscribePage() {
  const result = Route.useLoaderData()

  return (
    <main className="page-container px-4 sm:px-0 pb-12 pt-8">
      <div className="max-w-lg mx-auto text-center">
        {result.status === 'unsubscribed' ? (
          <>
            <h1 className="headline-display text-3xl mb-3">Abgemeldet</h1>
            <p className="text-[var(--nottulner-ink-soft)]">
              Du wirst keine weiteren Newsletter von uns erhalten.
            </p>
          </>
        ) : (
          <>
            <h1 className="headline-display text-3xl mb-3">Ungültiger Link</h1>
            <p className="text-[var(--nottulner-ink-soft)]">
              Dieser Abmeldelink ist ungültig oder wurde bereits verwendet.
            </p>
          </>
        )}
      </div>
    </main>
  )
}
