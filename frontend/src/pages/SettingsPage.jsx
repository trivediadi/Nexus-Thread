import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { changePassword, updateMyProfile } from '../api/auth';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PasswordChecklist from '../components/PasswordChecklist';
import { validatePassword } from '../utils/passwordRules';
import { getPreferences, savePreferences } from '../utils/preferences';

const SETTINGS_TABS = [
  { key: 'account', label: 'Account', icon: Lock },
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
];

const VALID_TABS = new Set(SETTINGS_TABS.map((tab) => tab.key));

function AccountTab({ user }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setSuccess(data?.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update password. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* General account info (read-only) */}
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink sm:text-base">General</h2>
        <p className="mt-0.5 text-xs text-muted">
          Core identity details linked to your Nexus Thread account.
        </p>

        <dl className="mt-4 divide-y divide-border/70">
          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="flex items-center gap-2 text-sm text-muted">
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              Email address
            </dt>
            <dd className="text-sm font-medium text-ink">{user?.email || '—'}</dd>
          </div>

          <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <dt className="flex items-center gap-2 text-sm text-muted">
              <User className="h-4 w-4 shrink-0" aria-hidden="true" />
              Username
            </dt>
            <dd className="text-sm font-medium text-ink">
              {user?.username ? `@${user.username}` : '—'}
            </dd>
          </div>

          <div className="flex flex-col gap-1 py-3.5 pb-1 sm:flex-row sm:items-center sm:justify-between">
            <dt className="flex items-center gap-2 text-sm text-muted">
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              Member since
            </dt>
            <dd className="text-sm font-medium text-ink">{memberSince}</dd>
          </div>
        </dl>
      </section>

      {/* Change Password */}
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 text-highlight">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink sm:text-base">Change Password</h2>
              <p className="text-xs text-muted">
                Update your password to keep your account secure.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            {showPasswords ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Show</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 max-w-md space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-highlight/35 bg-highlight/10 px-3.5 py-2.5 text-xs text-ink"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-highlight"
                aria-hidden="true"
              />
              <span>{success}</span>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="settings-current-password"
                className="block text-xs font-medium text-ink/90"
              >
                Current Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-highlight hover:underline"
              >
                Forgot current password?
              </Link>
            </div>
            <input
              id="settings-current-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              placeholder="Enter your current password"
              disabled={isSubmitting}
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="settings-new-password"
              className="mb-1.5 block text-xs font-medium text-ink/90"
            >
              New Password
            </label>
            <input
              id="settings-new-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="8+ chars, upper, lower, number, symbol"
              disabled={isSubmitting}
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
            <PasswordChecklist password={newPassword} />
          </div>

          <div>
            <label
              htmlFor="settings-confirm-password"
              className="mb-1.5 block text-xs font-medium text-ink/90"
            >
              Confirm New Password
            </label>
            <input
              id="settings-confirm-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your new password"
              disabled={isSubmitting}
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-highlight/40 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Update Password</span>
          </button>
        </form>
      </section>
    </div>
  );
}

const MAX_DISPLAY_NAME_LENGTH = 100;

function ProfileTab({ user, onUserUpdated }) {
  const [name, setName] = useState(user?.name || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const initial = (user?.name?.trim() || user?.username || 'U').charAt(0).toUpperCase();
  const trimmedName = name.trim();
  const currentSavedName = (user?.name || '').trim();
  const isUnchanged = trimmedName === currentSavedName;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!trimmedName) {
      setError('Display name cannot be empty.');
      return;
    }
    if (trimmedName.length > MAX_DISPLAY_NAME_LENGTH) {
      setError(`Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer.`);
      return;
    }

    setIsSaving(true);
    try {
      const updatedUser = await updateMyProfile({ name: trimmedName });
      setName(updatedUser?.name || trimmedName);
      onUserUpdated?.(updatedUser);
      setSuccess('Display name updated.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update display name. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-ink sm:text-base">Display Name</h2>
        <p className="mt-0.5 text-xs text-muted">
          The name shown alongside your handle across Nexus Thread.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-4 max-w-md space-y-3">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-highlight/35 bg-highlight/10 px-3.5 py-2.5 text-xs text-ink"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-highlight"
                aria-hidden="true"
              />
              <span>{success}</span>
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="settings-display-name" className="text-xs font-medium text-ink/90">
                Display Name
              </label>
              <span className="text-[11px] tabular-nums text-muted">
                {name.length}/{MAX_DISPLAY_NAME_LENGTH}
              </span>
            </div>
            <input
              id="settings-display-name"
              type="text"
              maxLength={MAX_DISPLAY_NAME_LENGTH}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (success) setSuccess(null);
              }}
              placeholder="Enter your display name"
              disabled={isSaving}
              className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving || !trimmedName || isUnchanged}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-highlight/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{isSaving ? 'Saving...' : 'Save'}</span>
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent/35 to-highlight/25 text-xl font-bold text-highlight ring-1 ring-highlight/35">
            {initial}
          </div>
          <div>
            <h2 className="text-sm font-semibold text-ink sm:text-base">Avatar &amp; Bio</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Custom profile avatars and account bios are planned for a future update. For now,
              your profile uses your first initial.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function PreferencesTab() {
  const [preferences, setPreferences] = useState(() => getPreferences());
  const [savedVisible, setSavedVisible] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const updatePreference = (partial) => {
    const next = savePreferences(partial);
    setPreferences(next);
    setSavedVisible(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSavedVisible(false), 2000);
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <h2 className="text-sm font-semibold text-ink sm:text-base">Feed &amp; Reading</h2>
          <p className="mt-0.5 text-xs text-muted">
            Stored locally in this browser via{' '}
            <code className="rounded bg-elevated px-1 py-0.5 text-[11px] text-ink/90">
              localStorage
            </code>
            .
          </p>
        </div>

        <span
          role="status"
          aria-live="polite"
          className={`inline-flex items-center gap-1 rounded-full border border-highlight/30 bg-highlight/10 px-2.5 py-0.5 text-[11px] font-medium text-highlight transition-opacity ${
            savedVisible ? 'opacity-100' : 'opacity-65'
          }`}
        >
          <Check className="h-3 w-3" aria-hidden="true" />
          Saved automatically
        </span>
      </div>

      <div className="mt-2 divide-y divide-border/70">
        {/* Default Feed Sort */}
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <label htmlFor="pref-default-sort" className="text-sm font-medium text-ink">
              Default feed sort
            </label>
            <p className="text-xs text-muted">
              Initial ordering applied when you visit the home feed.
            </p>
          </div>
          <select
            id="pref-default-sort"
            value={preferences.defaultSort}
            onChange={(event) => updatePreference({ defaultSort: event.target.value })}
            className="w-full cursor-pointer rounded-xl border border-border bg-canvas px-3.5 py-2 text-sm text-ink transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 sm:w-40"
          >
            <option value="new">New</option>
            <option value="top">Top</option>
            <option value="hot">Hot</option>
          </select>
        </div>

        {/* Feed Density */}
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-ink">Feed density</p>
            <p className="text-xs text-muted">
              Choose between spacious cards or a tighter compact layout.
            </p>
          </div>

          <div
            role="group"
            aria-label="Feed density"
            className="inline-flex w-fit items-center rounded-full border border-border bg-canvas p-1"
          >
            {[
              { value: 'card', label: 'Card' },
              { value: 'compact', label: 'Compact' },
            ].map((option) => {
              const isActive = preferences.feedDensity === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => updatePreference({ feedDensity: option.value })}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-elevated text-highlight shadow-sm'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Auto-expand AI TL;DR */}
        <div className="flex items-center justify-between gap-4 py-4 pb-1">
          <div>
            <p id="pref-auto-tldr-label" className="text-sm font-medium text-ink">
              Auto-expand AI TL;DR
            </p>
            <p className="text-xs text-muted">
              Automatically open the AI summary box when available on posts.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={preferences.autoExpandTldr}
            aria-labelledby="pref-auto-tldr-label"
            onClick={() => updatePreference({ autoExpandTldr: !preferences.autoExpandTldr })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-highlight/30 ${
              preferences.autoExpandTldr
                ? 'border-accent bg-accent'
                : 'border-border bg-canvas'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                preferences.autoExpandTldr ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
    </section>
  );
}

function SettingsPage() {
  const { tab } = useParams();
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  if (!tab || !VALID_TABS.has(tab)) {
    return <Navigate to="/settings/account" replace />;
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Manage your account security, profile details, and local feed preferences.
        </p>
      </div>

      {/* Horizontal Tab Strip */}
      <nav
        aria-label="Settings sections"
        className="flex items-center gap-1 overflow-x-auto border-b border-border"
      >
        {SETTINGS_TABS.map(({ key, label, icon: Icon }) => {
          const isActive = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => navigate(`/settings/${key}`)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'border-highlight text-highlight'
                  : 'border-transparent text-muted hover:border-border hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Tab Content */}
      {tab === 'account' && <AccountTab user={user} />}
      {tab === 'profile' && (
        <ProfileTab key={user?.id} user={user} onUserUpdated={updateUser} />
      )}
      {tab === 'preferences' && <PreferencesTab />}
    </div>
  );
}

export default SettingsPage;
