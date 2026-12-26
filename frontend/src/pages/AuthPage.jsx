import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  Waypoints,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const USERNAME_PATTERN = /^[a-z0-9_]+$/;

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { key: 'upper', label: 'One uppercase letter (A-Z)', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lower', label: 'One lowercase letter (a-z)', test: (pw) => /[a-z]/.test(pw) },
  { key: 'number', label: 'One number (0-9)', test: (pw) => /\d/.test(pw) },
  {
    key: 'special',
    label: 'One special character (!@#$...)',
    test: (pw) => /[^A-Za-z0-9\s]/.test(pw),
  },
];

function AuthPage() {
  const { isAuthenticated, isLoading, login, register, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState(initialMode);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const redirectTo = location.state?.from || '/';

  if (!isLoading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFormError(null);
    clearAuthError();
    setSearchParams(nextMode === 'register' ? { mode: 'register' } : {}, { replace: true });
  };

  const validate = () => {
    if (!username.trim()) {
      return 'Username is required.';
    }
    if (mode === 'register') {
      const cleanedUsername = username.trim().toLowerCase();
      if (cleanedUsername.length < 3 || cleanedUsername.length > 50) {
        return 'Username must be between 3 and 50 characters.';
      }
      if (!USERNAME_PATTERN.test(cleanedUsername)) {
        return 'Username can only contain letters, numbers, and underscores.';
      }
      if (!email.trim()) {
        return 'Email is required.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return 'Please enter a valid email address.';
      }
      if (new TextEncoder().encode(password).length > 72) {
        return 'Password must be 72 bytes or fewer.';
      }
      const missingRules = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) =>
        rule.label.toLowerCase()
      );
      if (missingRules.length > 0) {
        return `Password must contain ${missingRules.join(', ')}.`;
      }
      if (password !== confirmPassword) {
        return 'Passwords do not match.';
      }
    } else if (!password) {
      return 'Password is required.';
    }
    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);
    clearAuthError();

    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ username, password });
      } else {
        await register({
          name,
          username: username.trim().toLowerCase(),
          email,
          password,
        });
      }
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setFormError(error?.message || 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md py-4 sm:py-8">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-black/30">
        {/* Header */}
        <div className="border-b border-border px-6 pt-6 pb-5 text-center">
          <Link
            to="/"
            className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-highlight text-white shadow-sm shadow-accent/30"
          >
            <Waypoints className="h-5 w-5" aria-hidden="true" />
          </Link>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-ink">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login'
              ? 'Sign in to vote, comment, and generate AI summaries.'
              : 'Join Nexus Thread to start discussions and explore with AI.'}
          </p>

          {/* Mode Tabs */}
          <div className="mt-5 grid grid-cols-2 rounded-full border border-border bg-canvas p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`cursor-pointer rounded-full py-1.5 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-elevated text-highlight shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`cursor-pointer rounded-full py-1.5 text-sm font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-elevated text-highlight shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Register
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-ink/90">
                Display Name <span className="text-muted">(optional)</span>
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-username" className="mb-1.5 block text-xs font-medium text-ink/90">
              Username
            </label>
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted"
                aria-hidden="true"
              >
                @
              </span>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="your_username"
                className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-ink/90">
                Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-ink/90">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={
                  mode === 'login' ? 'Enter your password' : '8+ chars, upper, lower, number, symbol'
                }
                className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-10 pr-10 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-muted transition-colors hover:bg-elevated hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {mode === 'register' && (
              <ul className="mt-2.5 space-y-1" aria-label="Password requirements">
                {PASSWORD_RULES.map((rule) => {
                  const passed = rule.test(password);
                  return (
                    <li
                      key={rule.key}
                      className={`flex items-center gap-2 text-xs transition-colors ${
                        passed ? 'text-highlight' : 'text-muted'
                      }`}
                    >
                      {passed ? (
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <span
                          className="mx-[3px] inline-block h-2 w-2 shrink-0 rounded-full border border-muted/60"
                          aria-hidden="true"
                        />
                      )}
                      <span>{rule.label}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="mb-1.5 block text-xs font-medium text-ink/90"
              >
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-highlight/40 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{mode === 'login' ? 'Log in' : 'Create account'}</span>
          </button>

          <p className="pt-1 text-center text-xs text-muted">
            {mode === 'login' ? (
              <>
                New to Nexus Thread?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="cursor-pointer font-medium text-highlight hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="cursor-pointer font-medium text-highlight hover:underline"
                >
                  Log in
                </button>
              </>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}

export default AuthPage;
