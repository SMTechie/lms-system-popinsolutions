import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useBranding } from '../settings/BrandingContext';
import { apiRequest } from '../lib/api';

type FieldErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword', string>>;

const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export default function Login() {
  const { login, signup, user } = useAuth();
  const { branding } = useBranding();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(new URLSearchParams(location.search).get('email') || '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const resetToken = new URLSearchParams(location.search).get('reset');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const from = (location.state as any)?.from?.pathname || '/';
  const mode: 'login' | 'signup' = location.pathname === '/register' ? 'signup' : 'login';
  const schoolName = branding?.schoolName || 'POPIN School';
  const logoUrl = branding?.logoUrl;
  const isLogin = mode === 'login';
  useEffect(() => { if (user && new URLSearchParams(location.search).get('sso') === 'complete') navigate(user.role === 'PARENT' ? '/parent-portal' : user.role === 'TEACHER' ? '/teacher-portal' : '/', { replace: true }); }, [user, location.search, navigate]);
  const clearFieldError = (field: keyof FieldErrors) => {
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextFieldErrors: FieldErrors = {};
    const normalizedEmail = email.trim();
    if (!normalizedEmail) nextFieldErrors.email = 'Enter your email address.';
    else if (!isValidEmail(normalizedEmail)) nextFieldErrors.email = 'Enter a valid email address.';
    if (!password) nextFieldErrors.password = 'Enter your password.';
    else if ((!isLogin || resetToken) && password.length < 12) nextFieldErrors.password = 'Use at least 12 characters for your password.';
    if (!isLogin && !name.trim()) nextFieldErrors.name = 'Enter your full name.';
    if (!isLogin && password !== confirmPassword) nextFieldErrors.confirmPassword = 'Passwords do not match.';
    if (Object.keys(nextFieldErrors).length) {
      setFieldErrors(nextFieldErrors);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      if (resetToken) {
        const result = await apiRequest<{ message: string }>('/auth/recovery', { method: 'POST', auth: false, body: JSON.stringify({ email: normalizedEmail, token: resetToken, password }) });
        setError(result.message);
        navigate('/login', { replace: true });
        return;
      }
      const result = mode === 'login'
        ? await login(normalizedEmail, password, code)
        : await (async () => {
          return signup(normalizedEmail, password, name.trim());
        })();
      const fallbackRoute =
        result.role === 'PARENT' ? '/parent-portal' : result.role === 'STUDENT' ? '/student-portal' : '/';
      navigate(from !== '/' ? from : fallbackRoute, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(37,99,235,0.38),transparent_25%),radial-gradient(circle_at_88%_82%,rgba(14,165,233,0.2),transparent_27%),linear-gradient(135deg,#071226_0%,#101f40_52%,#071226_100%)]" />
      <div className="pointer-events-none absolute -left-20 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full border border-white/10" />
      <div className="pointer-events-none absolute -right-16 top-16 h-56 w-56 rounded-full border border-white/10" />
      <div className="relative mx-auto flex min-h-[calc(100vh-1.5rem)] w-full max-w-xl items-center justify-center sm:min-h-[calc(100vh-2rem)]">
        <div className="w-full overflow-hidden rounded-[2rem] border border-white/15 bg-white shadow-2xl shadow-slate-950/40">
          <section className="flex items-center justify-center bg-white px-5 py-6 sm:px-10 sm:py-6 lg:px-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="w-full max-w-[28rem]"
          >
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-600/25">
                  {logoUrl ? (
                    <img src={logoUrl} alt="" className="h-9 w-9 rounded-md object-cover" />
                  ) : (
                    <GraduationCap className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <p className="font-heading text-lg font-bold text-slate-950">{schoolName}</p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">{isLogin ? 'Welcome back' : 'Get started'}</p>
              <p className="mt-2 text-sm leading-5 text-slate-500">
                {isLogin ? 'Use your school account to continue to the dashboard.' : 'Create a local account for this school workspace.'}
              </p>
            </div>

            <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-3">
              {resetToken && <p>Enter your email and a new password of at least 12 characters.</p>}
              {!isLogin && (
                <div>
                  <label htmlFor="login-name" className="mb-1.5 block text-xs font-semibold text-slate-600">Full name</label>
                  <input id="login-name" value={name} onChange={(e) => { setName(e.target.value); clearFieldError('name'); }} autoComplete="name" aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'login-name-error' : undefined} className={`h-11 w-full rounded-xl border bg-slate-50 px-3.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 ${fieldErrors.name ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10'}`} placeholder="Sarah Khumalo" />
                  {fieldErrors.name && <p id="login-name-error" className="mt-1 text-xs font-medium text-red-600">{fieldErrors.name}</p>}
                </div>
              )}
              <div>
                <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); clearFieldError('email'); }}
                    type="email"
                    autoComplete="email"
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                    className={`h-11 w-full rounded-xl border bg-slate-50 pl-11 pr-3 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 ${fieldErrors.email ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10'}`}
                    placeholder="name@school.org"
                  />
                </div>
                {fieldErrors.email && <p id="login-email-error" className="mt-1 text-xs font-medium text-red-600">{fieldErrors.email}</p>}
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="login-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); clearFieldError('password'); }}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                    className={`h-11 w-full rounded-xl border bg-slate-50 pl-11 pr-12 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 ${fieldErrors.password ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10'}`}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && <p id="login-password-error" className="mt-1 text-xs font-medium text-red-600">{fieldErrors.password}</p>}
              </div>

              {!isLogin && (
                <div>
                  <label htmlFor="register-confirm-password" className="mb-1.5 block text-xs font-semibold text-slate-600">Confirm password</label>
                  <input id="register-confirm-password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); clearFieldError('confirmPassword'); }} type={showPassword ? 'text' : 'password'} autoComplete="new-password" aria-invalid={Boolean(fieldErrors.confirmPassword)} aria-describedby={fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined} className={`h-11 w-full rounded-xl border bg-slate-50 px-3.5 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 ${fieldErrors.confirmPassword ? 'border-red-400 focus:border-red-500 focus:ring-red-500/10' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10'}`} placeholder="Repeat your password" />
                  {fieldErrors.confirmPassword && <p id="register-confirm-password-error" className="mt-1 text-xs font-medium text-red-600">{fieldErrors.confirmPassword}</p>}
                </div>
              )}

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}
              {isLogin && <label className="block text-xs font-semibold text-slate-600">Sign-in code <span className="font-normal text-slate-400">(only if requested)</span><input value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm tracking-[0.2em] text-slate-950 outline-none transition placeholder:tracking-normal hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" /></label>}
              {isLogin && !resetToken && <button type="button" disabled={loading} className="text-sm text-blue-600" onClick={async () => {
                const normalizedEmail = email.trim();
                if (!normalizedEmail) { setFieldErrors({ email: 'Enter your email address first.' }); return; }
                if (!isValidEmail(normalizedEmail)) { setFieldErrors({ email: 'Enter a valid email address.' }); return; }
                setFieldErrors({});
                setError(null);
                setLoading(true);
                try { const response = await apiRequest<{ message: string }>('/auth/recovery', { method: 'POST', auth: false, body: JSON.stringify({ email: normalizedEmail }) }); setError(response.message); }
                catch (error: any) { setError(error.message); }
                finally { setLoading(false); }
              }}>Forgot password?</button>}

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:from-blue-700 hover:to-indigo-700 hover:shadow-xl hover:shadow-blue-600/25 focus:outline-none focus:ring-4 focus:ring-blue-500/25 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{loading ? 'Please wait...' : resetToken ? 'Set new password' : isLogin ? 'Sign in' : 'Create account'}</span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
              <p className="text-center text-xs text-slate-400">Powered by Popinsolutions</p>
            </form>
            <div className="mt-4 flex gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs leading-5 text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <p>Use the account provisioned for your school workspace. Contact your school administrator if you need access.</p>
            </div>
          </motion.div>
          </section>
        </div>
      </div>
    </div>
  );
}
