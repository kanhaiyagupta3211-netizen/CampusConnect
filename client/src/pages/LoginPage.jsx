import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/Logo';
import Button from '../components/Button';
import ServerStatusBanner from '../components/ServerStatusBanner';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = form.email.trim();
    if (!trimmedEmail || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await login({ email: trimmedEmail, password: form.password });
      toast.success(data.message || 'Signed in successfully!');
      const fromPath = location.state?.from?.pathname;
      const defaultTarget = data.user.role === 'admin' ? '/admin' : '/dashboard';
      const safeFrom =
        fromPath && !(data.user.role !== 'admin' && fromPath.startsWith('/admin'))
          ? fromPath
          : defaultTarget;
      navigate(safeFrom, { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to sign in. Please verify your credentials.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50">
      {/* Left branding panel */}
      <div className="hidden lg:flex flex-col justify-between bg-navy-950 text-white p-12 relative overflow-hidden">
        <div className="absolute inset-0 hero-grid opacity-20 pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-electric-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <Link to="/">
            <Logo variant="dark" size="lg" />
          </Link>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
            One platform to report, track, and resolve campus issues.
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Sign in with your student or administrator account to access live complaint status
            timelines, notifications, community upvotes, and real-time analytics.
          </p>
          <ul className="space-y-3 text-sm text-slate-200 pt-2">
            {[
              'Role-based JWT authentication',
              'Real-time complaint tracking history',
              'Smart duplicate detection & upvotes',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-electric-400 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Smart Campus Service & Complaint Management Platform
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-7">
          <div className="lg:hidden flex justify-center">
            <Link to="/">
              <Logo variant="light" size="lg" />
            </Link>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
              Welcome back
            </h1>
            <p className="text-sm text-slate-600">
              Sign in to access your CampusConnect portal.
            </p>
          </div>

          <ServerStatusBanner />

          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5"
            noValidate
          >
            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-navy-900">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@campusconnect.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-navy-900">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={submitting} className="w-full" size="md">
              {submitting ? 'Signing in...' : 'Sign in'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </Button>

            <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-[11px] text-slate-600">
              <ShieldCheck className="w-4 h-4 text-electric-500 shrink-0" />
              <span>Administrators and students sign in here. Access is verified on the server.</span>
            </div>
          </form>

          <p className="text-center text-sm text-slate-600">
            New student?{' '}
            <Link to="/register" className="font-semibold text-electric-600 hover:underline">
              Create your account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
