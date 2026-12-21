import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GraduationCap, UserPlus, BookOpen, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import { ErrorBanner } from '../../components/UI.jsx';
import { AuthBrandPanel } from '../../components/AuthBrandPanel.jsx';

export default function RegisterPage() {
  const { register, registerProfessor } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialRole = searchParams.get('role') === 'professor' ? 'admin' : 'student';
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [form, setForm] = useState({
    fullName: '',
    studentId: '',
    inviteCode: '',
    email: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isProfessor = selectedRole === 'admin';

  const handleTabChange = (role) => {
    setSelectedRole(role);
    setError('');
    setSearchParams(role === 'admin' ? { role: 'professor' } : {}, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isProfessor) {
        const user = await registerProfessor({
          fullName: form.fullName,
          email: form.email,
          inviteCode: form.inviteCode,
          password: form.password,
        });
        showToast(`Professor account created! Welcome, ${user.fullName}.`);
        navigate('/admin', { replace: true });
      } else {
        const user = await register({
          fullName: form.fullName,
          studentId: form.studentId,
          email: form.email,
          password: form.password,
        });
        showToast(`Account created! Welcome, ${user.fullName}.`);
        navigate('/student', { replace: true });
      }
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
              <p className="text-xs text-slate-500">Create Account</p>
            </div>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isProfessor ? 'Create professor account' : 'Create student account'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isProfessor
                ? 'Requires a valid faculty access code to protect course administration.'
                : 'Form groups, invite classmates, and track assignment confirmations.'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.05)] sm:p-7">
            {/* Role Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Select account role"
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
                <label
                  htmlFor="fullName"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Full name
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder={isProfessor ? 'e.g., Dr. Rohan Kulkarni' : 'e.g., Priya Nair'}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              {isProfessor ? (
                <div>
                  <label
                    htmlFor="inviteCode"
                    className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-brand-600" />
                    Faculty access code
                  </label>
                  <input
                    id="inviteCode"
                    type="password"
                    required
                    value={form.inviteCode}
                    onChange={(e) => setForm({ ...form, inviteCode: e.target.value })}
                    placeholder="Enter course faculty invite code"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Prevents unauthorized students from creating administrator accounts.
                  </p>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="studentId"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Student ID
                  </label>
                  <input
                    id="studentId"
                    type="text"
                    required
                    minLength={2}
                    value={form.studentId}
                    onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                    placeholder="e.g., CS2026-014"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm uppercase text-slate-900 transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              )}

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
                  placeholder={isProfessor ? 'professor@joineazy.edu' : 'priya@student.edu'}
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
                  minLength={8}
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters with letters & numbers"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:border-brand-600 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {submitting
                  ? 'Creating account...'
                  : isProfessor
                    ? 'Create professor account'
                    : 'Create student account'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              Already registered?{' '}
              <Link
                to="/login"
                className="font-semibold text-brand-600 hover:text-brand-700 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
