import { useEffect, useState } from 'react';
import { Users, Search } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api.js';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/UI.jsx';
import { formatDate } from '../../utils/formatters.js';

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/users/students')
      .then((res) => setStudents(res.data.students))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading students directory..." />;

  const term = query.trim().toLowerCase();
  const filtered = term
    ? students.filter(
        (s) =>
          s.fullName.toLowerCase().includes(term) ||
          s.email.toLowerCase().includes(term) ||
          (s.studentId || '').toLowerCase().includes(term) ||
          s.groupNames.some((g) => g.toLowerCase().includes(term))
      )
    : students;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Students Directory</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            All registered student accounts, their active groups, and submission confirmations.
          </p>
        </div>

        {students.length > 0 && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, ID, email, or group..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 shadow-sm focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        )}
      </div>

      <ErrorBanner message={error} />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={students.length === 0 ? 'No students registered yet' : 'No matching students'}
          description={
            students.length === 0
              ? 'Registered student accounts will appear here automatically.'
              : 'Try clearing or adjusting your search query.'
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Student ID</th>
                  <th className="px-5 py-3.5">Groups</th>
                  <th className="px-5 py-3.5">Confirmations Made</th>
                  <th className="px-5 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{s.fullName}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                        {s.studentId}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {s.groupNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {s.groupNames.map((name) => (
                            <span
                              key={name}
                              className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-indigo-200/70"
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No group yet</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-semibold tabular-nums text-slate-800">
                      {s.confirmationsCount}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(s.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
