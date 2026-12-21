import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, LogIn, ShieldCheck, BookOpen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { ErrorBanner } from '../../components/UI.jsx';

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

      // Ensure the user signed in through the matching portal tab (backend remains source of truth)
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
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            Sign in to Joineazy
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Student, Group &amp; Assignment Management Portal
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {/* Role Switcher Tabs */}
          <div
            role="tablist"
            aria-label="Select portal role"
            className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isProfessor}
              onClick={() => handleTabChange('student')}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all ${
                !isProfessor
                  ? 'bg-white text-brand-700 shadow-sm'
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
                  ? 'bg-white text-brand-700 shadow-sm'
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
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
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
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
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
            <p className="mt-5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-center text-xs text-slate-600">
              Professor (Admin) accounts are provisioned securely by the system administrator to
              prevent unauthorized sign-ups.
            </p>
          ) : (
            <p className="mt-5 text-center text-sm text-slate-600">
              New student?{' '}
              <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
                Create an account
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
