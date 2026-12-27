import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Inbox,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  RefreshCw,
  ThumbsUp,
} from 'lucide-react';
import { getPosts } from '../api/posts';
import { changePassword } from '../api/auth';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import PasswordChecklist from '../components/PasswordChecklist';
import { validatePassword } from '../utils/passwordRules';

const TABS = [
  { key: 'posts', label: 'Posts', icon: FileText },
  { key: 'comments', label: 'Comments', icon: MessageSquare },
  { key: 'saved', label: 'Saved', icon: Bookmark },
  { key: 'votes', label: 'Votes', icon: ThumbsUp },
];

function ChangePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/20 text-highlight">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink sm:text-base">Change Password</h2>
            <p className="text-xs text-muted">Update your password to keep your account secure.</p>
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
              <span className="hidden sm:inline">Hide</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Show</span>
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
          <label
            htmlFor="profile-current-password"
            className="mb-1.5 block text-xs font-medium text-ink/90"
          >
            Current Password
          </label>
          <input
            id="profile-current-password"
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
            htmlFor="profile-new-password"
            className="mb-1.5 block text-xs font-medium text-ink/90"
          >
            New Password
          </label>
          <input
            id="profile-new-password"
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
            htmlFor="profile-confirm-password"
            className="mb-1.5 block text-xs font-medium text-ink/90"
          >
            Confirm New Password
          </label>
          <input
            id="profile-confirm-password"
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
  );
}

function ProfilePage() {
  const { userId } = useParams();
  const { user, isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState('posts');
  const [retryCount, setRetryCount] = useState(0);
  const [postsState, setPostsState] = useState({
    key: null,
    posts: [],
    error: null,
  });

  const isOwnProfile = Boolean(isAuthenticated && String(user?.id) === String(userId));
  const currentKey = `${userId}:${retryCount}`;
  const isLoading = postsState.key !== currentKey;
  const posts = isLoading ? [] : postsState.posts;
  const error = isLoading ? null : postsState.error;

  useEffect(() => {
    let isCancelled = false;

    const loadUserPosts = async () => {
      try {
        const data = await getPosts({ user_id: userId, sort_by: 'new', limit: 50 });
        if (!isCancelled) {
          setPostsState({
            key: currentKey,
            posts: Array.isArray(data) ? data : [],
            error: null,
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setPostsState({
            key: currentKey,
            posts: [],
            error: getApiErrorMessage(err, 'Failed to load user posts.'),
          });
        }
      }
    };

    loadUserPosts();
    return () => {
      isCancelled = true;
    };
  }, [userId, currentKey]);

  const handleScoreChange = (postId, newScore) => {
    setPostsState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post.id === postId ? { ...post, score: newScore } : post
      ),
    }));
  };

  // Prefer AuthContext when viewing own profile; otherwise derive author from their posts
  const profileUser = isOwnProfile ? user : posts[0]?.author || null;
  const displayName =
    profileUser?.name?.trim() || profileUser?.username || `User #${userId}`;
  const username = profileUser?.username || null;
  const initial = displayName.charAt(0).toUpperCase();
  const joinedDate = profileUser?.created_at
    ? new Date(profileUser.created_at).toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      })
    : null;

  return (
    <div className="space-y-4">
      {/* Account Header */}
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent/35 to-highlight/25 text-2xl font-bold text-highlight ring-1 ring-highlight/35">
            {initial}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-bold text-ink">{displayName}</h1>
              {isOwnProfile && (
                <span className="rounded-full border border-highlight/35 bg-highlight/10 px-2.5 py-0.5 text-[11px] font-medium text-highlight">
                  You
                </span>
              )}
            </div>

            {username && <p className="text-sm text-muted">@{username}</p>}

            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              {isOwnProfile && profileUser?.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {profileUser.email}
                </span>
              )}
              {joinedDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Joined {joinedDate}
                </span>
              )}
              {!isLoading && !error && (
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
                  <span className="font-medium text-ink">{posts.length}</span>{' '}
                  {posts.length === 1 ? 'post' : 'posts'}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Profile Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1.5">
        {TABS.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                isActive
                  ? 'bg-elevated text-highlight'
                  : 'text-muted hover:bg-elevated/50 hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Posts Tab Content */}
      {activeTab === 'posts' && (
        <div className="space-y-3">
          {isLoading && (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((item) => (
                <div key={item} className="rounded-xl border border-border bg-surface p-5">
                  <div className="h-4 w-2/3 rounded bg-elevated" />
                  <div className="mt-2.5 h-3.5 w-full rounded bg-elevated" />
                  <div className="mt-1.5 h-3.5 w-4/5 rounded bg-elevated" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-surface p-6 text-center"
            >
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-semibold text-ink">Unable to load posts</h2>
              <p className="mt-1 text-xs text-muted">{error}</p>
              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {!isLoading && !error && posts.length === 0 && (
            <div className="rounded-xl border border-border bg-surface p-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-elevated text-highlight">
                <Inbox className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-base font-semibold text-ink">No posts yet</h2>
              <p className="mt-1 text-sm text-muted">
                {isOwnProfile
                  ? 'You have not published any discussions yet.'
                  : 'This user has not published any discussions yet.'}
              </p>
            </div>
          )}

          {!isLoading && !error && posts.length > 0 && (
            <div className="space-y-3">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} onScoreChange={handleScoreChange} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Placeholder tabs for future backend endpoints */}
      {activeTab !== 'posts' && (
        <section className="rounded-xl border border-border bg-surface p-8 text-center">
          <h2 className="text-sm font-semibold capitalize text-ink">{activeTab} coming soon</h2>
          <p className="mt-1 text-xs text-muted">
            The backend does not expose a user {activeTab} endpoint yet.
          </p>
        </section>
      )}

      {/* Own Profile Security Section */}
      {isOwnProfile && <ChangePasswordSection />}
    </div>
  );
}

export default ProfilePage;
