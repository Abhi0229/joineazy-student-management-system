import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, LogIn, ShieldCheck, BookOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { ErrorBanner } from '../../components/UI.jsx';
import { AuthBrandPanel } from '../../components/AuthBrandPanel.jsx';

export default function LoginPage() {
  const { login, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('student');
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isProfessor = selectedRole === 'admin';

  const handleTabChange = (role) => {
    setSelectedRole(role);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(form);

      if (user.role !== selectedRole) {
        logout();
        setError(
          user.role === 'admin'
            ? 'This is a Professor (Admin) account. Please switch to the Professor tab to sign in.'
            : 'This is a Student account. Please switch to the Student tab to sign in.'
        );
        return;
      }

      showToast(`Welcome back, ${user.fullName}!`);
      navigate(user.role === 'admin' ? '/admin' : '/student', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#f8fafc]">
      <AuthBrandPanel />

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">Joineazy</p>
              <p className="text-xs text-slate-500">Student, Group &amp; Assignment Portal</p>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-500">
              Choose your portal role and sign in with your account credentials.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-7">
            <div
              role="tablist"
              aria-label="Select portal role"
              className="mb-6 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isProfessor}
                onClick={() => handleTabChange('student')}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                  !isProfessor
                    ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="h-4 w-4" />
                Student
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isProfessor}
                onClick={() => handleTabChange('admin')}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                  isProfessor
                    ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                Professor
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <ErrorBanner message={error} />

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                  {isProfessor ? 'Professor email address' : 'Student email address'}
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={isProfessor ? 'admin@joineazy.edu' : 'you@student.edu'}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {submitting
                  ? 'Signing in...'
                  : isProfessor
                    ? 'Sign in to Professor Portal'
                    : 'Sign in to Student Portal'}
              </button>
            </form>

            {isProfessor ? (
              <p className="mt-5 text-center text-sm text-slate-600">
                New professor?{' '}
                <Link
                  to="/register?role=professor"
                  className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                >
                  Create a faculty account
                </Link>
              </p>
            ) : (
              <p className="mt-5 text-center text-sm text-slate-600">
                New student?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
