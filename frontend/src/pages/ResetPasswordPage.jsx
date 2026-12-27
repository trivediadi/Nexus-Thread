import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Waypoints,
} from 'lucide-react';
import { resetPassword } from '../api/auth';
import { getApiErrorMessage } from '../api/client';
import { validatePassword } from '../utils/passwordRules';
import PasswordChecklist from '../components/PasswordChecklist';

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await resetPassword({ token, new_password: newPassword });
      setSuccessMessage(
        data?.message || 'Password has been reset. You can now log in with your new password.'
      );
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Invalid or expired reset link. Please request a new one.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md py-4 sm:py-8">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-black/30">
        <div className="border-b border-border px-6 pt-6 pb-5 text-center">
          <Link
            to="/"
            className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-highlight text-white shadow-sm shadow-accent/30"
          >
            <Waypoints className="h-5 w-5" aria-hidden="true" />
          </Link>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-ink">
            Set a new password
          </h1>
          <p className="mt-1 text-sm text-muted">
            Choose a strong password to secure your Nexus Thread account.
          </p>
        </div>

        <div className="p-6">
          {!token ? (
            <div className="space-y-4">
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-400"
                  aria-hidden="true"
                />
                <span>
                  This password reset link is missing or invalid. Please request a new reset link.
                </span>
              </div>

              <Link
                to="/forgot-password"
                className="flex w-full items-center justify-center rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                Request a new link
              </Link>

              <div className="text-center">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-highlight hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to log in
                </Link>
              </div>
            </div>
          ) : successMessage ? (
            <div className="space-y-4">
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-highlight/35 bg-highlight/10 px-4 py-3 text-sm text-ink"
              >
                <CheckCircle2
                  className="mt-0.5 h-4.5 w-4.5 shrink-0 text-highlight"
                  aria-hidden="true"
                />
                <span>{successMessage}</span>
              </div>

              <Link
                to="/auth"
                className="flex w-full items-center justify-center rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                Go to log in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="space-y-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-400"
                      aria-hidden="true"
                    />
                    <span>{error}</span>
                  </div>
                  <Link
                    to="/forgot-password"
                    className="ml-6 inline-block font-medium text-highlight hover:underline"
                  >
                    Request a new reset link
                  </Link>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-new-password"
                  className="mb-1.5 block text-xs font-medium text-ink/90"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="reset-new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="8+ chars, upper, lower, number, symbol"
                    disabled={isSubmitting}
                    className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-10 pr-10 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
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
                <PasswordChecklist password={newPassword} />
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="mb-1.5 block text-xs font-medium text-ink/90"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="reset-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Re-enter your new password"
                    disabled={isSubmitting}
                    className="w-full rounded-xl border border-border bg-canvas py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-highlight/40 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Reset password</span>
              </button>

              <div className="pt-1 text-center">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-highlight hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to log in
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
