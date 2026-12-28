import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  Calendar,
  FileText,
  Inbox,
  Mail,
  MessageSquare,
  RefreshCw,
  Settings,
  ThumbsUp,
} from 'lucide-react';
import { getPosts } from '../api/posts';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';

const TABS = [
  { key: 'posts', label: 'Posts', icon: FileText },
  { key: 'comments', label: 'Comments', icon: MessageSquare },
  { key: 'saved', label: 'Saved', icon: Bookmark },
  { key: 'votes', label: 'Votes', icon: ThumbsUp },
];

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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-bold text-ink">{displayName}</h1>
                {isOwnProfile && (
                  <span className="rounded-full border border-highlight/35 bg-highlight/10 px-2.5 py-0.5 text-[11px] font-medium text-highlight">
                    You
                  </span>
                )}
              </div>

              {isOwnProfile && (
                <Link
                  to="/settings/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-highlight/50 hover:bg-elevated hover:text-highlight"
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Settings</span>
                </Link>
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
    </div>
  );
}

export default ProfilePage;
