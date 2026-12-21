import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Layers,
  ClipboardList,
  CheckCircle2,
  Clock,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api, { getApiErrorMessage } from '../../services/api.js';
import {
  ErrorBanner,
  LoadingSpinner,
  ProgressBar,
  StatCard,
} from '../../components/UI.jsx';
import { formatDateTime } from '../../utils/formatters.js';

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/analytics/admin/overview');
      setOverview(res.data.overview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) return <LoadingSpinner label="Loading professor analytics..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Professor Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Live submission confirmations and group performance powered by PostgreSQL.
          </p>
        </div>
        <Link
          to="/admin/assignments"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Manage Assignments
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <ErrorBanner message={error} />

      {overview && (
        <>
          {/* Summary KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              title="Total Students"
              value={overview.totalStudents}
              helper={
                overview.ungroupedStudents > 0
                  ? `${overview.ungroupedStudents} not in a group`
                  : 'All students grouped'
              }
              icon={Users}
              tone="slate"
            />
            <StatCard
              title="Total Groups"
              value={overview.totalGroups}
              helper="Active student teams"
              icon={Layers}
              tone="indigo"
            />
            <StatCard
              title="Assignments"
              value={overview.totalAssignments}
              helper={`${overview.totalExpectedSubmissions} group target(s)`}
              icon={ClipboardList}
              tone="slate"
            />
            <StatCard
              title="Submitted"
              value={overview.submittedGroupsCount}
              helper={`${overview.overallCompletionRate}% overall completion`}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              title="Pending"
              value={overview.pendingGroupsCount}
              helper="Awaiting confirmation"
              icon={Clock}
              tone="amber"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Assignment Completion Bar Chart */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900">
                  Submission Status by Assignment
                </h2>
                <p className="text-xs text-slate-500">
                  Confirmed vs. pending target groups for each assignment.
                </p>
              </div>

              {overview.assignmentStats.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">
                  Create your first assignment to see submission analytics.
                </p>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={overview.assignmentStats}
                      margin={{ top: 8, right: 16, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="shortTitle" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar
                        dataKey="submittedGroups"
                        name="Submitted Groups"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="pendingGroups"
                        name="Pending Groups"
                        fill="#f59e0b"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Recent Confirmations */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Recent Confirmations</h2>
              <p className="mb-4 text-xs text-slate-500">Latest self-reported submissions.</p>

              {overview.recentConfirmations.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No submissions confirmed yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {overview.recentConfirmations.map((item) => (
                    <div key={item.id} className="rounded-xl border border-slate-200 p-3">
                      <p className="text-sm font-semibold text-slate-900">{item.groupName}</p>
                      <p className="text-xs text-slate-600">{item.assignmentTitle}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Confirmed by {item.confirmedByName} ({item.confirmedByStudentId}) •{' '}
                        {formatDateTime(item.confirmedAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Group Performance Table */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Group Performance</h2>
                <p className="text-xs text-slate-500">
                  Overall completion percentage across each group&apos;s assigned work.
                </p>
              </div>
              <Link
                to="/admin/groups"
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                View all groups
              </Link>
            </div>

            {overview.groupPerformance.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No student groups have been formed yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="py-3 pr-4">Group</th>
                      <th className="px-4 py-3">Members</th>
                      <th className="px-4 py-3">Submitted / Assigned</th>
                      <th className="w-64 py-3 pl-4">Completion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.groupPerformance.map((gp) => (
                      <tr key={gp.id}>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{gp.name}</td>
                        <td className="px-4 py-3 text-slate-600">{gp.memberCount}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {gp.submittedCount} / {gp.assignedCount}
                        </td>
                        <td className="py-3 pl-4">
                          <ProgressBar value={gp.completionRate} sublabel={`${gp.completionRate}%`} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
