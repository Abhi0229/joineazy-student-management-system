import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ClipboardList,
  CheckCircle2,
  Clock,
  Mail,
  ExternalLink,
  ArrowRight,
  Award,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  ProgressBar,
  StatCard,
  StatusBadge,
} from '../../components/UI.jsx';
import { formatDate, getDaysUntil, isValidSafeUrl } from '../../utils/formatters.js';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [respondingId, setRespondingId] = useState(null);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [ovRes, invRes] = await Promise.all([
        api.get('/analytics/student/overview'),
        api.get('/groups/invitations'),
      ]);
      setOverview(ovRes.data.overview);
      setInvites(invRes.data.invitations);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRespond = async (groupId, status) => {
    setRespondingId(groupId);
    try {
      await api.patch(`/groups/${groupId}/members/respond`, { status });
      showToast(status === 'accepted' ? 'Joined group!' : 'Invitation declined.');
      await loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setRespondingId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading student dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Track your groups, pending invitations, and assignment submission progress.
          </p>
        </div>
        <Link
          to="/student/assignments"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          View Assignments
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <ErrorBanner message={error} />

      {/* Pending Group Invitations Banner */}
      {invites.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="mb-3 flex items-center gap-2 text-amber-900">
            <Mail className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-semibold">
              Pending Group Invitations ({invites.length})
            </h2>
          </div>
          <div className="space-y-2.5">
            {invites.map((inv) => (
              <div
                key={inv.membershipId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-white p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-slate-900">{inv.groupName}</p>
                  <p className="text-xs text-slate-500">
                    Invited by {inv.leaderName} ({inv.leaderStudentId}) • {inv.memberCount}{' '}
                    accepted member(s)
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={respondingId === inv.groupId}
                    onClick={() => handleRespond(inv.groupId, 'declined')}
                    className="rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    disabled={respondingId === inv.groupId}
                    onClick={() => handleRespond(inv.groupId, 'accepted')}
                    className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Accept Invite
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* KPI Cards */}
      {overview && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Active Groups"
              value={overview.acceptedGroupCount}
              helper={
                overview.pendingInviteCount > 0
                  ? `${overview.pendingInviteCount} pending invite(s)`
                  : 'All invites resolved'
              }
              icon={Users}
              tone="indigo"
            />
            <StatCard
              title="Assigned Tasks"
              value={overview.totalAssigned}
              helper="Across your groups"
              icon={ClipboardList}
              tone="slate"
            />
            <StatCard
              title="Confirmed"
              value={overview.totalConfirmed}
              helper={`${overview.overallCompletionRate}% completion rate`}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              title="Pending"
              value={overview.totalPending}
              helper="Awaiting confirmation"
              icon={Clock}
              tone="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Group Progress Bars */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Group Progress</h2>
                  <p className="text-xs text-slate-500">
                    Visual completion badges based on confirmed assignments.
                  </p>
                </div>
                <Link
                  to="/student/groups"
                  className="text-sm font-medium text-brand-600 hover:text-brand-700"
                >
                  Manage groups
                </Link>
              </div>

              {overview.groupProgress.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No groups yet"
                  description="Create your own group or accept an invitation to start confirming assignments."
                  action={
                    <Link
                      to="/student/groups"
                      className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                    >
                      Create a group
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {overview.groupProgress.map((gp) => (
                    <div
                      key={gp.groupId}
                      className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-900">{gp.groupName}</h3>
                          <StatusBadge status={gp.myRole} />
                          {gp.assignedCount > 0 && gp.completionRate === 100 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                              <Award className="h-3.5 w-3.5" />
                              All Caught Up
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          {gp.memberCount} member(s)
                        </span>
                      </div>

                      <ProgressBar
                        value={gp.completionRate}
                        label={`${gp.confirmedCount} of ${gp.assignedCount} assignment(s) confirmed`}
                        sublabel={`${gp.completionRate}%`}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Upcoming Assignments */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Upcoming Deadlines</h2>
                <Link
                  to="/student/assignments"
                  className="text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  View all
                </Link>
              </div>

              {overview.upcomingAssignments.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No upcoming assignments right now.
                </p>
              ) : (
                <div className="space-y-3">
                  {overview.upcomingAssignments.map((a) => {
                    const days = getDaysUntil(a.dueDate);
                    return (
                      <div key={a.id} className="rounded-xl border border-slate-200 p-3.5">
                        <p className="font-medium text-slate-900">{a.title}</p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span>Due {formatDate(a.dueDate)}</span>
                          <span
                            className={
                              days <= 2 ? 'font-semibold text-rose-600' : 'text-slate-600'
                            }
                          >
                            {days <= 0 ? 'Due today' : `${days}d left`}
                          </span>
                        </div>
                        {isValidSafeUrl(a.onedriveLink) && (
                          <a
                            href={a.onedriveLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            OneDrive Link
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
