import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import {
  getAllSubmissions,
  updateSubmission,
  createFactCheck,
  getPendingSubmissionsCount,
} from '../../lib/factcheck.server'
import type { FactSubmission, SubmissionStatus } from '../../lib/types'

const getSubmissionsAction = createServerFn({ method: 'GET' }).handler(
  async (status?: string) => {
    const submissions = getAllSubmissions(status) as FactSubmission[]
    return submissions
  }
)

const updateStatusAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const id = Number(data.get('id'))
    const status = data.get('status') as SubmissionStatus
    const rejection_reason = data.get('rejection_reason') as string | undefined

    updateSubmission(id, { status, rejection_reason })
    return { success: true }
  }
)

const createFactCheckFromSubmissionAction = createServerFn({ method: 'POST' }).handler(
  async ({ data }: { data: FormData }) => {
    const submissionId = Number(data.get('submissionId'))
    const claim = data.get('claim') as string
    const verdict = data.get('verdict') as any
    const explanation = data.get('explanation') as string
    const context = data.get('context') as string | undefined

    const factCheckId = createFactCheck({
      claim,
      verdict,
      explanation,
      context,
      status: 'review',
    })

    updateSubmission(submissionId, {
      status: 'completed',
      assigned_fact_check_id: factCheckId,
    })

    return { success: true, factCheckId }
  }
)

export const Route = createFileRoute('/admin/submissions')({
  component: SubmissionsAdminPage,
  loader: async () => {
    const submissions = await getSubmissionsAction()
    return { submissions }
  },
})

function SubmissionsAdminPage() {
  const { submissions: initialSubmissions } = Route.useLoaderData()
  const [filter, setFilter] = useState<string>('all')
  const [selectedSubmission, setSelectedSubmission] = useState<FactSubmission | null>(null)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const filteredSubmissions =
    filter === 'all'
      ? initialSubmissions
      : initialSubmissions.filter((s) => s.status === filter)

  const stats = {
    pending: initialSubmissions.filter((s) => s.status === 'pending').length,
    approved: initialSubmissions.filter((s) => s.status === 'approved').length,
    in_progress: initialSubmissions.filter((s) => s.status === 'in_progress').length,
    completed: initialSubmissions.filter((s) => s.status === 'completed').length,
    rejected: initialSubmissions.filter((s) => s.status === 'rejected').length,
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'approved':
        return 'bg-blue-100 text-blue-800'
      case 'in_progress':
        return 'bg-purple-100 text-purple-800'
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'rejected':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Ausstehend'
      case 'approved':
        return 'Genehmigt'
      case 'in_progress':
        return 'In Bearbeitung'
      case 'completed':
        return 'Abgeschlossen'
      case 'rejected':
        return 'Abgelehnt'
      default:
        return status
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-3xl font-bold text-[var(--nn-ink)]">
          Faktencheck-Anfragen
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-yellow-50 border border-yellow-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-yellow-800">{stats.pending}</div>
          <div className="text-xs text-yellow-700">Ausstehend</div>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-blue-800">{stats.approved}</div>
          <div className="text-xs text-blue-700">Genehmigt</div>
        </div>
        <div className="bg-purple-50 border border-purple-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-purple-800">{stats.in_progress}</div>
          <div className="text-xs text-purple-700">In Bearbeitung</div>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-green-800">{stats.completed}</div>
          <div className="text-xs text-green-700">Abgeschlossen</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-sm p-4">
          <div className="text-2xl font-bold text-red-800">{stats.rejected}</div>
          <div className="text-xs text-red-700">Abgelehnt</div>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
            filter === 'all'
              ? 'bg-[var(--nn-green)] text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Alle ({initialSubmissions.length})
        </button>
        <button
          onClick={() => setFilter('pending')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
            filter === 'pending'
              ? 'bg-yellow-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Ausstehend ({stats.pending})
        </button>
        <button
          onClick={() => setFilter('approved')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
            filter === 'approved'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Genehmigt ({stats.approved})
        </button>
        <button
          onClick={() => setFilter('in_progress')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
            filter === 'in_progress'
              ? 'bg-purple-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          In Bearbeitung ({stats.in_progress})
        </button>
        <button
          onClick={() => setFilter('completed')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
            filter === 'completed'
              ? 'bg-green-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Abgeschlossen ({stats.completed})
        </button>
        <button
          onClick={() => setFilter('rejected')}
          className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-colors whitespace-nowrap ${
            filter === 'rejected'
              ? 'bg-red-500 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Abgelehnt ({stats.rejected})
        </button>
      </div>

      {/* Submissions list */}
      {filteredSubmissions.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 border border-[var(--nn-rule)] rounded-sm">
          <p className="text-[var(--nn-ink-muted)]">Keine Anfragen gefunden.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSubmissions.map((submission) => {
            const submittedDate = submission.submitted_at
              ? new Date(submission.submitted_at).toLocaleDateString('de-DE', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : null

            return (
              <div
                key={submission.id}
                className="bg-white border border-[var(--nn-rule)] rounded-sm p-4"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span
                      className={`inline-block px-2 py-1 rounded-sm text-xs font-semibold ${getStatusColor(submission.status)}`}
                    >
                      {getStatusLabel(submission.status)}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--nn-ink-muted)]">{submittedDate}</div>
                </div>

                <h3 className="font-semibold text-[var(--nn-ink)] mb-2">
                  "{submission.claim}"
                </h3>

                {submission.source_url && (
                  <div className="text-sm text-[var(--nn-ink-muted)] mb-2">
                    <strong>Quelle:</strong> {submission.source_url}
                  </div>
                )}

                {submission.context && (
                  <div className="text-sm text-[var(--nn-ink-muted)] mb-2">
                    <strong>Kontext:</strong> {submission.context}
                  </div>
                )}

                {submission.submitter_name && (
                  <div className="text-sm text-[var(--nn-ink-muted)] mb-2">
                    <strong>Eingereicht von:</strong> {submission.submitter_name}
                    {submission.submitter_email && ` (${submission.submitter_email})`}
                  </div>
                )}

                {submission.rejection_reason && (
                  <div className="bg-red-50 border border-red-200 rounded-sm p-3 mt-3">
                    <div className="text-xs font-semibold text-red-800 mb-1">Ablehnungsgrund:</div>
                    <div className="text-sm text-red-700">{submission.rejection_reason}</div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 mt-4 pt-4 border-t border-[var(--nn-rule)]">
                  {submission.status === 'pending' && (
                    <>
                      <form action={updateStatusAction.url} method="POST">
                        <input type="hidden" name="id" value={submission.id} />
                        <input type="hidden" name="status" value="approved" />
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-blue-600 text-white rounded-sm text-sm hover:bg-blue-700 transition-colors"
                        >
                          Genehmigen
                        </button>
                      </form>
                      <button
                        onClick={() => {
                          setSelectedSubmission(submission)
                          setShowRejectModal(true)
                        }}
                        className="px-3 py-1.5 bg-red-600 text-white rounded-sm text-sm hover:bg-red-700 transition-colors"
                      >
                        Ablehnen
                      </button>
                    </>
                  )}

                  {submission.status === 'approved' && (
                    <>
                      <form action={updateStatusAction.url} method="POST">
                        <input type="hidden" name="id" value={submission.id} />
                        <input type="hidden" name="status" value="in_progress" />
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-purple-600 text-white rounded-sm text-sm hover:bg-purple-700 transition-colors"
                        >
                          Bearbeitung starten
                        </button>
                      </form>
                    </>
                  )}

                  {(submission.status === 'approved' || submission.status === 'in_progress') && (
                    <button
                      onClick={() => {
                        setSelectedSubmission(submission)
                        setShowCreateModal(true)
                      }}
                      className="px-3 py-1.5 bg-[var(--nn-green)] text-white rounded-sm text-sm hover:bg-[var(--nn-green-light)] transition-colors"
                    >
                      Faktencheck erstellen
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedSubmission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-sm max-w-md w-full p-6">
            <h3 className="font-serif text-xl font-bold text-[var(--nn-ink)] mb-4">
              Anfrage ablehnen
            </h3>
            <form action={updateStatusAction.url} method="POST">
              <input type="hidden" name="id" value={selectedSubmission.id} />
              <input type="hidden" name="status" value="rejected" />

              <div className="mb-4">
                <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-2">
                  Ablehnungsgrund *
                </label>
                <textarea
                  name="rejection_reason"
                  rows={4}
                  required
                  className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)]"
                  placeholder="Warum wird diese Anfrage abgelehnt?"
                />
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-sm text-sm hover:bg-gray-300 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-600 text-white rounded-sm text-sm hover:bg-red-700 transition-colors"
                  onClick={() => setShowRejectModal(false)}
                >
                  Ablehnen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Fact-Check Modal */}
      {showCreateModal && selectedSubmission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-sm max-w-2xl w-full p-6 my-8">
            <h3 className="font-serif text-xl font-bold text-[var(--nn-ink)] mb-4">
              Faktencheck erstellen
            </h3>
            <form action={createFactCheckFromSubmissionAction.url} method="POST">
              <input type="hidden" name="submissionId" value={selectedSubmission.id} />
              <input type="hidden" name="claim" value={selectedSubmission.claim} />

              <div className="bg-gray-50 border border-[var(--nn-rule)] rounded-sm p-4 mb-4">
                <div className="text-xs font-semibold text-[var(--nn-ink-muted)] mb-1">
                  Behauptung:
                </div>
                <div className="text-sm text-[var(--nn-ink)]">"{selectedSubmission.claim}"</div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-2">
                  Bewertung *
                </label>
                <select
                  name="verdict"
                  required
                  className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)]"
                >
                  <option value="">Bitte wählen...</option>
                  <option value="richtig">✓ Richtig</option>
                  <option value="falsch">✗ Falsch</option>
                  <option value="teilweise-richtig">≈ Teilweise richtig</option>
                  <option value="unbelegt">? Unbelegt</option>
                  <option value="veraltet">⏱ Veraltet</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-2">
                  Erklärung *
                </label>
                <textarea
                  name="explanation"
                  rows={6}
                  required
                  className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)]"
                  placeholder="Detaillierte Erklärung der Bewertung..."
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-[var(--nn-ink)] mb-2">
                  Kontext
                </label>
                <textarea
                  name="context"
                  rows={3}
                  className="w-full px-3 py-2 border border-[var(--nn-rule)] rounded-sm text-sm focus:outline-none focus:border-[var(--nn-green)]"
                  placeholder="Zusätzlicher Kontext (optional)..."
                  defaultValue={selectedSubmission.context || ''}
                />
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-sm text-sm hover:bg-gray-300 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[var(--nn-green)] text-white rounded-sm text-sm hover:bg-[var(--nn-green-light)] transition-colors"
                  onClick={() => setShowCreateModal(false)}
                >
                  Faktencheck erstellen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
