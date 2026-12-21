import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import api, { getApiErrorMessage } from '../../services/api.js';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/UI.jsx';
import { formatDate } from '../../utils/formatters.js';

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Students Directory</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          All registered student accounts, their active groups, and submission confirmations.
        </p>
      </div>

      <ErrorBanner message={error} />

      {students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students registered yet"
          description="Registered student accounts will appear here automatically."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Student ID</th>
                  <th className="px-5 py-3">Groups</th>
                  <th className="px-5 py-3">Confirmations Made</th>
                  <th className="px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{s.fullName}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{s.studentId}</td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {s.groupNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {s.groupNames.map((name) => (
                            <span
                              key={name}
                              className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-brand-700"
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No group yet</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-800">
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
