import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Calendar,
  Eye,
  ClipboardList,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  Modal,
  ProgressBar,
  StatusBadge,
} from '../../components/UI.jsx';
import {
  formatDateTime,
  isValidSafeUrl,
  toDateTimeLocalValue,
} from '../../utils/formatters.js';

const EMPTY_FORM = {
  title: '',
  description: '',
  dueDate: '',
  onedriveLink: '',
  assignToAll: true,
  groupIds: [],
};

export default function AdminAssignments() {
  const { showToast } = useToast();

  const [assignments, setAssignments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create/Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Submission Monitor Modal (Group-wise & Student-wise tabs)
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [trackerTab, setTrackerTab] = useState('groups');
  const [trackerData, setTrackerData] = useState(null);
  const [trackerLoading, setTrackerLoading] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [aRes, gRes] = await Promise.all([api.get('/assignments'), api.get('/groups')]);
      setAssignments(aRes.data.assignments);
      setGroups(gRes.data.groups);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (assignment) => {
    setEditingId(assignment.id);
    setForm({
      title: assignment.title,
      description: assignment.description,
      dueDate: toDateTimeLocalValue(assignment.dueDate),
      onedriveLink: assignment.onedriveLink,
      assignToAll: assignment.assignToAll,
      groupIds: assignment.targetGroups?.map((g) => g.id) || [],
    });
    setFormError('');
    setFormOpen(true);
  };

  const toggleGroupSelection = (groupId) => {
    setForm((prev) => {
      const exists = prev.groupIds.includes(groupId);
      return {
        ...prev,
        groupIds: exists
          ? prev.groupIds.filter((id) => id !== groupId)
          : [...prev.groupIds, groupId],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        dueDate: new Date(form.dueDate).toISOString(),
        groupIds: form.assignToAll ? [] : form.groupIds,
      };
      if (editingId) {
        await api.patch(`/assignments/${editingId}`, payload);
        showToast('Assignment updated!');
      } else {
        await api.post('/assignments', payload);
        showToast('Assignment created!');
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      setFormError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (assignment) => {
    if (
      !window.confirm(
        `Delete "${assignment.title}"? All submission confirmations linked to it will also be removed.`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/assignments/${assignment.id}`);
      showToast('Assignment deleted.');
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const openTracker = async (assignmentId) => {
    setTrackerOpen(true);
    setTrackerTab('groups');
    setTrackerLoading(true);
    setTrackerData(null);
    try {
      const res = await api.get(`/submissions/assignment/${assignmentId}`);
      setTrackerData(res.data);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
      setTrackerOpen(false);
    } finally {
      setTrackerLoading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading assignments..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Assignments</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Create, edit, allocate to groups, and track group-wise &amp; student-wise confirmations.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          New Assignment
        </button>
      </div>

      <ErrorBanner message={error} />

      {assignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments created yet"
          description="Post your first assignment with a OneDrive submission link."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Create Assignment
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => (
            <article
              key={a.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{a.title}</h2>
                    <StatusBadge status={a.assignToAll ? 'all' : 'specific'} />
                    {a.isPastDue && <StatusBadge status="overdue" />}
                  </div>
                  <p className="text-sm text-slate-600">{a.description}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Due: <strong className="text-slate-700">{formatDateTime(a.dueDate)}</strong>
                    </span>
                    {!a.assignToAll && a.targetGroups?.length > 0 && (
                      <span>
                        Groups: {a.targetGroups.map((g) => g.name).join(', ')}
                      </span>
                    )}
                    {isValidSafeUrl(a.onedriveLink) && (
                      <a
                        href={a.onedriveLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        OneDrive Link
                      </a>
                    )}
                  </div>
                  <div className="max-w-md pt-2">
                    <ProgressBar
                      value={a.completionRate}
                      label={`${a.submittedGroupCount} of ${a.targetGroupCount} group(s) confirmed`}
                      sublabel={`${a.completionRate}%`}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openTracker(a.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-indigo-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Track Submissions
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(a)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(a)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Assignment' : 'Create New Assignment'}
        subtitle="Provide assignment instructions, deadline, OneDrive link, and target audience."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <ErrorBanner message={formError} />

          <div>
            <label htmlFor="a-title" className="mb-1.5 block text-sm font-medium text-slate-700">
              Title
            </label>
            <input
              id="a-title"
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., System Design Report"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="a-desc" className="mb-1.5 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              id="a-desc"
              rows={3}
              required
              minLength={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe what students should upload to OneDrive..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="a-due" className="mb-1.5 block text-sm font-medium text-slate-700">
                Due date &amp; time
              </label>
              <input
                id="a-due"
                type="datetime-local"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label htmlFor="a-link" className="mb-1.5 block text-sm font-medium text-slate-700">
                OneDrive submission link
              </label>
              <input
                id="a-link"
                type="url"
                required
                value={form.onedriveLink}
                onChange={(e) => setForm({ ...form, onedriveLink: e.target.value })}
                placeholder="https://onedrive.live.com/..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 text-sm font-medium text-slate-900">Assign to</p>
            <div className="flex gap-4 text-sm">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="assignToAll"
                  checked={form.assignToAll}
                  onChange={() => setForm({ ...form, assignToAll: true })}
                />
                All students / groups
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="assignToAll"
                  checked={!form.assignToAll}
                  onChange={() => setForm({ ...form, assignToAll: false })}
                />
                Specific groups
              </label>
            </div>

            {!form.assignToAll && (
              <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2.5">
                {groups.length === 0 ? (
                  <p className="text-xs text-slate-500">No student groups available yet.</p>
                ) : (
                  groups.map((g) => (
                    <label
                      key={g.id}
                      className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.groupIds.includes(g.id)}
                          onChange={() => toggleGroupSelection(g.id)}
                        />
                        {g.name}
                      </span>
                      <span className="text-xs text-slate-400">{g.acceptedCount} members</span>
                    </label>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Group-wise & Student-wise Submission Monitor Modal */}
      <Modal
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        title={trackerData?.assignment?.title || 'Submission Tracker'}
        subtitle={
          trackerData
            ? `${trackerData.summary.confirmedGroups} of ${trackerData.summary.totalTargetGroups} target group(s) confirmed (${trackerData.summary.completionRate}%)`
            : 'Loading...'
        }
        maxWidth="max-w-3xl"
      >
        {trackerLoading ? (
          <LoadingSpinner label="Fetching submission status..." />
        ) : (
          trackerData && (
            <div className="space-y-4">
              <div className="flex gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setTrackerTab('groups')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    trackerTab === 'groups'
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Group-wise ({trackerData.groups.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTrackerTab('students')}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    trackerTab === 'students'
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Student-wise ({trackerData.students.length})
                </button>
              </div>

              {trackerTab === 'groups' ? (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Group</th>
                        <th className="px-4 py-2.5">Members</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Confirmed By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trackerData.groups.map((g) => (
                        <tr key={g.groupId}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{g.groupName}</p>
                            <p className="text-xs text-slate-500">Leader: {g.leaderName}</p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">{g.memberCount}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={g.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {g.status === 'confirmed' ? (
                              <>
                                <p className="font-medium text-slate-800">
                                  {g.confirmedByName} ({g.confirmedByStudentId})
                                </p>
                                <p>{formatDateTime(g.confirmedAt)}</p>
                                {g.notes && <p className="mt-0.5 italic">"{g.notes}"</p>}
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Student</th>
                        <th className="px-4 py-2.5">Group</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Confirmed At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trackerData.students.map((s, idx) => (
                        <tr key={`${s.userId}-${s.groupId || 'none'}-${idx}`}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">
                              {s.fullName}{' '}
                              {s.isConfirmer && (
                                <span className="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Confirmed it
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500">
                              {s.studentId} • {s.email}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {s.groupName || <span className="text-slate-400">Not grouped</span>}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={s.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {s.confirmedAt ? formatDateTime(s.confirmedAt) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
