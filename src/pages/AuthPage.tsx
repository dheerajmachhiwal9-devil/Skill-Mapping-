import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth, type UserRole } from '../context/AuthContext';
import { api } from '../services/api';

type AuthMode = 'login' | 'register' | 'admin';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = (searchParams.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(
    initialMode === 'register' || initialMode === 'admin' ? initialMode : 'login'
  );
  const navigate = useNavigate();
  const { user, login, register, claimAdmin, startDemoSession } = useAuth();

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '', rememberMe: true });
  const [registerForm, setRegisterForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student' as 'student' | 'recruiter',
    collegeName: 'National Institute of Technology',
    department: 'Computer Science & Engineering',
    graduationYear: String(new Date().getFullYear() + 1),
    companyName: '',
  });
  const [adminForm, setAdminForm] = useState({
    fullName: '',
    email: '',
    password: '',
    collegeName: 'National Institute of Technology',
    adminPasscode: '',
  });
  const [adminStatus, setAdminStatus] = useState<{ adminExists: boolean; envPasscodeConfigured: boolean } | null>(null);

  useEffect(() => {
    if (user) {
      redirectByRole(user.role);
    }
  }, [user]);

  useEffect(() => {
    api
      .get('/auth/admin-status')
      .then((res) => setAdminStatus(res.data.data))
      .catch(() => null);
  }, []);

  const redirectByRole = (role: UserRole) => {
    if (role === 'college_admin') navigate('/admin', { replace: true });
    else if (role === 'recruiter') navigate('/recruiter', { replace: true });
    else navigate('/student', { replace: true });
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await login(loginForm.email, loginForm.password, loginForm.rememberMe);
      redirectByRole(signedIn.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (registerForm.password !== registerForm.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await register({
        ...registerForm,
        graduationYear: Number(registerForm.graduationYear),
      });
      redirectByRole(created.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const admin = await claimAdmin(adminForm);
      redirectByRole(admin.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: 'student' | 'recruiter') => {
    setError(null);
    setSubmitting(true);
    try {
      const demoUser = await startDemoSession(role);
      redirectByRole(demoUser.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1A] text-[#F8FAFC] flex flex-col">
      <header className="border-b border-slate-800/80 px-6 py-4">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <Link to="/" className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            SKILLMAP
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#06B6D4] mb-2">Role-Based Workspace Access</p>
            <h1 className="text-3xl font-bold text-white text-balance">
              Enter your SKILLMAP intelligence workspace.
            </h1>
            <p className="mt-3 text-sm text-[#94A3B8] leading-relaxed">
              Students analyze PDF resumes and build learning roadmaps. Recruiters discover opt-in talent.
              Authorized college administrators manage role benchmarks and institutional analytics.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111827] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#3B82F6] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-white">Protected Role Boundaries</h2>
                <p className="text-xs text-[#94A3B8] mt-1 leading-relaxed">
                  Public registration is strictly scoped to Students and Recruiters. College Administrator access
                  requires first-run claim verification or an environment passcode.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-2.5">
              <p className="text-xs font-medium text-slate-300">Quick Local Preview Workspaces</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('student')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#172033] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-[#3B82F6] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
                  Demo Student
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo('recruiter')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#172033] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-[#06B6D4] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#06B6D4]" />
                  Demo Recruiter
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111827] p-6 sm:p-8">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080D1A] border border-slate-800 mb-6">
            {([
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Create Account' },
              { id: 'admin', label: 'College Admin Setup' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError(null);
                }}
                className={`flex-1 py-2 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === tab.id ? 'bg-[#3B82F6] text-white' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  placeholder="name@college.edu"
                  className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Password</label>
                <input
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={loginForm.rememberMe}
                  onChange={(e) => setLoginForm({ ...loginForm, rememberMe: e.target.checked })}
                  className="rounded border-slate-700 bg-[#080D1A] text-[#3B82F6]"
                />
                <span>Remember session (7 days via secure HttpOnly cookie)</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#3B82F6] py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Account Role</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['student', 'recruiter'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRegisterForm({ ...registerForm, role: r })}
                      className={`rounded-lg border py-2.5 px-4 text-xs font-semibold transition-colors cursor-pointer ${
                        registerForm.role === r
                          ? 'border-[#3B82F6] bg-[#3B82F6]/15 text-white'
                          : 'border-slate-700 bg-[#080D1A] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {r === 'student' ? 'Student' : 'Recruiter / Partner'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={registerForm.fullName}
                    onChange={(e) => setRegisterForm({ ...registerForm, fullName: e.target.value })}
                    placeholder="Ananya Verma"
                    className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={registerForm.email}
                    onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                    placeholder="ananya@college.edu"
                    className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              {registerForm.role === 'student' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">College Name</label>
                    <input
                      type="text"
                      required
                      value={registerForm.collegeName}
                      onChange={(e) => setRegisterForm({ ...registerForm, collegeName: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Department</label>
                    <input
                      type="text"
                      required
                      value={registerForm.department}
                      onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Graduation Year</label>
                    <input
                      type="number"
                      min={2020}
                      max={2032}
                      required
                      value={registerForm.graduationYear}
                      onChange={(e) => setRegisterForm({ ...registerForm, graduationYear: e.target.value })}
                      className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm font-mono text-white focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Company / Organization</label>
                  <input
                    type="text"
                    required
                    value={registerForm.companyName}
                    onChange={(e) => setRegisterForm({ ...registerForm, companyName: e.target.value })}
                    placeholder="Acme Technologies"
                    className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={registerForm.password}
                    onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={registerForm.confirmPassword}
                    onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#3B82F6] py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'admin' && (
            <div className="space-y-4">
              {adminStatus?.adminExists && !adminStatus.envPasscodeConfigured ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <Lock className="w-4 h-4" />
                    College Admin Access Already Claimed
                  </div>
                  <p>
                    An institutional administrator account is already registered on this server. Please use the Sign
                    In tab with your administrator credentials.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleClaimAdmin} className="space-y-4">
                  <p className="text-xs text-[#94A3B8]">
                    {adminStatus?.envPasscodeConfigured
                      ? 'An administrator passcode is configured on the server. Enter it below to provision a College Admin account.'
                      : 'First-run setup: claim the initial College Administrator account for this institution.'}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Admin Full Name</label>
                      <input
                        type="text"
                        required
                        value={adminForm.fullName}
                        onChange={(e) => setAdminForm({ ...adminForm, fullName: e.target.value })}
                        placeholder="Dr. Kavita Rao"
                        className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Institution Email</label>
                      <input
                        type="email"
                        required
                        value={adminForm.email}
                        onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                        placeholder="placement.admin@college.edu"
                        className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">College Name</label>
                      <input
                        type="text"
                        required
                        value={adminForm.collegeName}
                        onChange={(e) => setAdminForm({ ...adminForm, collegeName: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Password (min 8 chars)</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={adminForm.password}
                        onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  </div>

                  {adminStatus?.envPasscodeConfigured && (
                    <div>
                      <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Server Admin Passcode</label>
                      <input
                        type="password"
                        required
                        value={adminForm.adminPasscode}
                        onChange={(e) => setAdminForm({ ...adminForm, adminPasscode: e.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-[#080D1A] px-3.5 py-2.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-[#3B82F6] py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Provisioning Admin...' : 'Claim College Admin Access'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
