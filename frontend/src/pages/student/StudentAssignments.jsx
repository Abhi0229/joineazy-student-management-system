import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  ExternalLink,
  Calendar,
  CheckCircle2,
  RotateCcw,
  Users,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  StatusBadge,
} from '../../components/UI.jsx';
import TwoStepConfirmModal from '../../components/TwoStepConfirmModal.jsx';
import { formatDateTime, isValidSafeUrl } from '../../utils/formatters.js';

export default function StudentAssignments() {
  const { showToast } = useToast();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null); // { assignment, group }
  const [filter, setFilter] = useState('all');

  const loadAssignments = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/assignments');
      setAssignments(res.data.assignments);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const handleConfirmSubmission = async (payload) => {
    try {
      await api.post('/submissions/confirm', payload);
      showToast('Submission confirmed for your group!');
      await loadAssignments();
    } catch (err) {
      throw getApiErrorMessage(err);
    }
  };

  const handleRevertSubmission = async (assignmentId, groupId, groupName) => {
    if (
      !window.confirm(
        `Undo submission confirmation for "${groupName}"? You can re-confirm once uploaded.`
      )
    ) {
      return;
    }
    try {
      await api.post('/submissions/revert', { assignmentId, groupId });
      showToast('Submission confirmation reverted.', 'info');
      await loadAssignments();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading assignments..." />;

  const counts = {
    all: assignments.length,
    pending: assignments.filter((a) => a.overallStatus !== 'confirmed').length,
    confirmed: assignments.filter((a) => a.overallStatus === 'confirmed').length,
  };
  const visibleAssignments = assignments.filter((a) => {
    if (filter === 'confirmed') return a.overallStatus === 'confirmed';
    if (filter === 'pending') return a.overallStatus !== 'confirmed';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Assignments</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Upload your work via the OneDrive link, then complete the two-step confirmation for your
            group.
          </p>
        </div>

        {assignments.length > 0 && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                  filter === tab.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <ErrorBanner message={error} />

      {visibleAssignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={assignments.length === 0 ? 'No assignments yet' : 'No matching assignments'}
          description={
            assignments.length === 0
              ? 'Assignments posted by your professor for all students or your groups will appear here.'
              : 'Try switching the status filter above to see all assignments.'
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleAssignments.map((assignment) => (
            <article
              key={assignment.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{assignment.title}</h2>
                    <StatusBadge status={assignment.assignToAll ? 'all' : 'specific'} />
                    {assignment.isPastDue && <StatusBadge status="overdue" />}
                  </div>
                  <p className="max-w-2xl text-sm text-slate-600">{assignment.description}</p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Due: <strong className="text-slate-700">{formatDateTime(assignment.dueDate)}</strong>
                    </span>
                    <span>Posted by {assignment.createdByName}</span>
                  </div>
                </div>

                {isValidSafeUrl(assignment.onedriveLink) && (
                  <a
                    href={assignment.onedriveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-indigo-100"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open OneDrive
                  </a>
                )}
              </div>

              {/* Group-level submission actions */}
              <div className="pt-4">
                {assignment.eligibleGroups.length === 0 ? (
                  <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 shrink-0 text-amber-600" />
                      <span>Join or create a group to confirm submission for this assignment.</span>
                    </div>
                    <Link
                      to="/student/groups"
                      className="inline-flex shrink-0 justify-center rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Go to Groups
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {assignment.eligibleGroups.map((group) => (
                      <div
                        key={group.groupId}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">{group.groupName}</span>
                            <StatusBadge status={group.submissionStatus} />
                          </div>
                          {group.submissionStatus === 'confirmed' ? (
                            <p className="text-xs text-slate-600">
                              Confirmed by <strong>{group.confirmedByName}</strong> on{' '}
                              {formatDateTime(group.confirmedAt)}
                              {group.notes ? ` • "${group.notes}"` : ''}
                            </p>
                          ) : group.submissionStatus === 'reverted' ? (
                            <p className="text-xs text-orange-700">
                              Previous confirmation was reverted on{' '}
                              {formatDateTime(group.revertedAt)}. Please re-confirm once uploaded.
                            </p>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Not confirmed yet — upload to OneDrive first.
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {group.submissionStatus === 'confirmed' ? (
                            !assignment.isPastDue && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleRevertSubmission(
                                    assignment.id,
                                    group.groupId,
                                    group.groupName
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Undo Confirmation
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmTarget({ assignment, group })}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Yes, I have submitted
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <TwoStepConfirmModal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        assignment={confirmTarget?.assignment}
        group={confirmTarget?.group}
        onConfirm={handleConfirmSubmission}
      />
    </div>
  );
}
