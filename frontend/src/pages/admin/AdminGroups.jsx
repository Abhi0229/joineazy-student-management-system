import { useCallback, useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api.js';
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  Modal,
  ProgressBar,
  StatusBadge,
} from '../../components/UI.jsx';

export default function AdminGroups() {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadGroups = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/groups');
      setGroups(res.data.groups);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const openGroupDetails = async (groupId) => {
    try {
      const res = await api.get(`/groups/${groupId}`);
      setSelectedGroup(res.data.group);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading groups..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Groups</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Inspect all formed groups, their members, and assignment completion progress.
        </p>
      </div>

      <ErrorBanner message={error} />

      {groups.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No groups formed yet"
          description="Groups created by students will appear here automatically."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const pct =
              g.assignedCount > 0 ? Math.round((g.confirmedCount / g.assignedCount) * 100) : 0;
            return (
              <div
                key={g.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{g.name}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Leader: {g.leaderName}</p>
                  {g.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{g.description}</p>
                  )}
                  <p className="mt-3 text-xs font-medium text-slate-600">
                    {g.acceptedCount} accepted member(s)
                    {g.pendingCount > 0 ? ` • ${g.pendingCount} pending` : ''}
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  <ProgressBar
                    value={pct}
                    label={`${g.confirmedCount}/${g.assignedCount} confirmed`}
                    sublabel={`${pct}%`}
                  />
                  <button
                    type="button"
                    onClick={() => openGroupDetails(g.id)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    View Members
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedGroup)}
        onClose={() => setSelectedGroup(null)}
        title={selectedGroup?.name || 'Group Details'}
        subtitle={
          selectedGroup ? `Leader: ${selectedGroup.leaderName} (${selectedGroup.leaderEmail})` : ''
        }
      >
        {selectedGroup && (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">ID</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedGroup.members.map((m) => (
                  <tr key={m.userId}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{m.fullName}</p>
                      <p className="text-xs text-slate-500">{m.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{m.studentId}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.memberRole} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
