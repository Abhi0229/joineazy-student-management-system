import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Plus,
  UserPlus,
  Trash2,
  Search,
  Crown,
  LogOut,
  Check,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  Modal,
  ProgressBar,
  StatusBadge,
} from '../../components/UI.jsx';

export default function StudentGroups() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Group Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);

  // Invite Member State
  const [inviteQuery, setInviteQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [inviting, setInviting] = useState(false);

  const loadGroups = useCallback(async (keepGroupId = null) => {
    setError('');
    try {
      const res = await api.get('/groups');
      const list = res.data.groups;
      setGroups(list);

      const targetId = keepGroupId || list[0]?.id;
      if (targetId && list.some((g) => g.id === targetId)) {
        const detail = await api.get(`/groups/${targetId}`);
        setSelectedGroup(detail.data.group);
      } else {
        setSelectedGroup(null);
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const selectGroup = async (groupId) => {
    try {
      const res = await api.get(`/groups/${groupId}`);
      setSelectedGroup(res.data.group);
      setInviteQuery('');
      setSearchResults([]);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.post('/groups', createForm);
      showToast(`Group "${res.data.group.name}" created!`);
      setCreateForm({ name: '', description: '' });
      setCreateOpen(false);
      await loadGroups(res.data.group.id);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleSearchStudents = async (value) => {
    setInviteQuery(value);
    if (value.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await api.get('/users/search', { params: { q: value.trim() } });
      setSearchResults(res.data.students);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleInvite = async (identifier) => {
    if (!selectedGroup || !identifier.trim()) return;
    setInviting(true);
    try {
      const res = await api.post(`/groups/${selectedGroup.id}/members`, {
        identifier: identifier.trim(),
      });
      setSelectedGroup(res.data.group);
      setInviteQuery('');
      setSearchResults([]);
      showToast('Invitation sent!');
      await loadGroups(selectedGroup.id);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setInviting(false);
    }
  };

  const handleRespondInvite = async (groupId, status) => {
    try {
      await api.patch(`/groups/${groupId}/members/respond`, { status });
      showToast(status === 'accepted' ? 'Joined the group!' : 'Invitation declined.');
      await loadGroups(status === 'accepted' ? groupId : null);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleRemoveMember = async (groupId, targetUserId, isSelf) => {
    const confirmMsg = isSelf
      ? 'Are you sure you want to leave this group?'
      : 'Remove this member/invitation from the group?';
    if (!window.confirm(confirmMsg)) return;

    try {
      await api.delete(`/groups/${groupId}/members/${targetUserId}`);
      showToast(isSelf ? 'You left the group.' : 'Member removed.');
      await loadGroups(isSelf ? null : groupId);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDeleteGroup = async (groupId, name) => {
    if (!window.confirm(`Permanently delete "${name}" and its submission records?`)) return;
    try {
      await api.delete(`/groups/${groupId}`);
      showToast('Group deleted.');
      await loadGroups(null);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading groups..." />;

  const isLeader = selectedGroup?.leaderId === user?.id;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Groups</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Form teams (up to 6 members) and invite classmates using email or student ID.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Create Group
        </button>
      </div>

      <ErrorBanner message={error} />

      {groups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="You are not in any group yet"
          description="Create a group as the leader and invite your teammates by email or student ID."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" />
              Create your first group
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Group List */}
          <div className="space-y-3">
            {groups.map((g) => {
              const active = selectedGroup?.id === g.id;
              const pct =
                g.assignedCount > 0 ? Math.round((g.confirmedCount / g.assignedCount) * 100) : 0;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => selectGroup(g.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all ${
                    active
                      ? 'border-brand-600 bg-indigo-50/40 ring-1 ring-brand-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">{g.name}</h3>
                    <StatusBadge status={g.myStatus === 'pending' ? 'pending' : g.myRole} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {g.acceptedCount} accepted
                    {g.pendingCount > 0 ? ` • ${g.pendingCount} pending` : ''}
                  </p>
                  {g.myStatus === 'accepted' && (
                    <div className="mt-3">
                      <ProgressBar value={pct} sublabel={`${pct}%`} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Group Detail Panel */}
          <div className="lg:col-span-2">
            {selectedGroup && (
              <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-900">{selectedGroup.name}</h2>
                      <StatusBadge
                        status={
                          selectedGroup.myStatus === 'pending' ? 'pending' : selectedGroup.myRole
                        }
                      />
                    </div>
                    {selectedGroup.description && (
                      <p className="mt-1 text-sm text-slate-600">{selectedGroup.description}</p>
                    )}
                    <p className="mt-1.5 text-xs text-slate-500">
                      Leader: {selectedGroup.leaderName} ({selectedGroup.leaderEmail})
                    </p>
                  </div>

                  {isLeader ? (
                    <button
                      type="button"
                      onClick={() => handleDeleteGroup(selectedGroup.id, selectedGroup.name)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Group
                    </button>
                  ) : selectedGroup.myStatus === 'accepted' ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(selectedGroup.id, user.id, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Leave Group
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleRespondInvite(selectedGroup.id, 'declined')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRespondInvite(selectedGroup.id, 'accepted')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept Invite
                      </button>
                    </div>
                  )}
                </div>

                {/* Progress Bar */}
                {selectedGroup.myStatus === 'accepted' && (
                  <ProgressBar
                    label="Assignment Completion Progress"
                    value={
                      selectedGroup.assignedCount > 0
                        ? (selectedGroup.confirmedCount / selectedGroup.assignedCount) * 100
                        : 0
                    }
                    sublabel={`${selectedGroup.confirmedCount}/${selectedGroup.assignedCount} confirmed`}
                  />
                )}

                {/* Invite Member Box (Leader Only) */}
                {isLeader && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <UserPlus className="h-4 w-4 text-brand-600" />
                      Invite a Student (Email or Student ID)
                    </h3>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={inviteQuery}
                          onChange={(e) => handleSearchStudents(e.target.value)}
                          placeholder="e.g., CS2026-003 or diya@student.edu"
                          className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={inviting || inviteQuery.trim().length < 2}
                        onClick={() => handleInvite(inviteQuery)}
                        className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {inviting ? 'Sending...' : 'Send Invite'}
                      </button>
                    </div>

                    {searching && <p className="mt-2 text-xs text-slate-500">Searching...</p>}
                    {!searching && searchResults.length > 0 && (
                      <div className="mt-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                        {searchResults.map((student) => (
                          <div
                            key={student.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                          >
                            <div>
                              <p className="font-medium text-slate-900">{student.fullName}</p>
                              <p className="text-xs text-slate-500">
                                {student.studentId} • {student.email}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={inviting}
                              onClick={() => handleInvite(student.email)}
                              className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-indigo-100"
                            >
                              Invite
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Members Table */}
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">
                    Members ({selectedGroup.members.length})
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5">Student</th>
                          <th className="px-4 py-2.5">ID</th>
                          <th className="px-4 py-2.5">Role</th>
                          <th className="px-4 py-2.5">Status</th>
                          {isLeader && <th className="px-4 py-2.5 text-right">Action</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedGroup.members.map((m) => (
                          <tr key={m.userId} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-900">{m.fullName}</p>
                              <p className="text-xs text-slate-500">{m.email}</p>
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-slate-700">
                              {m.studentId}
                            </td>
                            <td className="px-4 py-3">
                              {m.memberRole === 'leader' ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                                  <Crown className="h-3.5 w-3.5" /> Leader
                                </span>
                              ) : (
                                <span className="text-xs text-slate-600">Member</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={m.status} />
                            </td>
                            {isLeader && (
                              <td className="px-4 py-3 text-right">
                                {m.memberRole !== 'leader' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveMember(selectedGroup.id, m.userId, false)
                                    }
                                    className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                  >
                                    {m.status === 'pending' ? 'Cancel' : 'Remove'}
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a New Group"
        subtitle="You will automatically become the group leader."
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <label htmlFor="group-name" className="mb-1.5 block text-sm font-medium text-slate-700">
              Group name
            </label>
            <input
              id="group-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="e.g., Byte Crafters"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <div>
            <label htmlFor="group-desc" className="mb-1.5 block text-sm font-medium text-slate-700">
              Description (optional)
            </label>
            <textarea
              id="group-desc"
              rows={3}
              maxLength={500}
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder="Short description of your project or course section"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
