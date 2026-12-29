import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Flame,
  Inbox,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getPosts } from '../api/posts';
import { getApiErrorMessage } from '../api/client';
import { getPreferences } from '../utils/preferences';
import PostCard from '../components/PostCard';

const SORT_OPTIONS = [
  { key: 'new', label: 'Latest', icon: Sparkles },
  { key: 'top', label: 'Popular', icon: TrendingUp },
  { key: 'hot', label: 'Hot', icon: Flame },
];

const VALID_SORTS = new Set(SORT_OPTIONS.map((option) => option.key));

function PostCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-2.5">
        <div className="h-6 w-6 rounded-full bg-elevated" />
        <div className="h-3 w-24 rounded bg-elevated" />
        <div className="h-3 w-12 rounded bg-elevated" />
      </div>
      <div className="mt-3 h-5 w-3/4 rounded bg-elevated" />
      <div className="mt-2 space-y-2">
        <div className="h-3.5 w-full rounded bg-elevated" />
        <div className="h-3.5 w-5/6 rounded bg-elevated" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-8 w-24 rounded-full bg-elevated" />
        <div className="h-8 w-24 rounded-full bg-elevated" />
        <div className="h-8 w-20 rounded-full bg-elevated" />
        <div className="h-8 w-20 rounded-full bg-elevated" />
      </div>
    </div>
  );
}

function FeedPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [defaultSort] = useState(() => getPreferences().defaultSort);
  const rawSort = searchParams.get('sort_by') || defaultSort;
  const sortBy = VALID_SORTS.has(rawSort) ? rawSort : 'new';

  const [retryCount, setRetryCount] = useState(0);
  const [feedState, setFeedState] = useState({
    requestKey: null,
    posts: [],
    error: null,
  });

  const currentKey = `${sortBy}:${retryCount}`;
  const isLoading = feedState.requestKey !== currentKey;
  const posts = isLoading ? [] : feedState.posts;
  const error = isLoading ? null : feedState.error;

  useEffect(() => {
    let isCancelled = false;

    const loadPosts = async () => {
      try {
        const data = await getPosts({ sort_by: sortBy, skip: 0, limit: 20 });
        if (!isCancelled) {
          setFeedState({
            requestKey: currentKey,
            posts: Array.isArray(data) ? data : [],
            error: null,
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setFeedState({
            requestKey: currentKey,
            posts: [],
            error: getApiErrorMessage(err, 'Failed to load discussions.'),
          });
        }
      }
    };

    loadPosts();

    return () => {
      isCancelled = true;
    };
  }, [sortBy, currentKey]);

  const handleSortChange = (nextSort) => {
    setSearchParams({ sort_by: nextSort });
  };

  const handleScoreChange = (postId, newScore) => {
    setFeedState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post.id === postId ? { ...post, score: newScore } : post
      ),
    }));
  };

  const handlePostUpdated = (updatedPost) => {
    setFeedState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post.id === updatedPost.id ? updatedPost : post
      ),
    }));
  };

  const handlePostDeleted = (postId) => {
    setFeedState((prev) => ({
      ...prev,
      posts: prev.posts.filter((post) => post.id !== postId),
    }));
  };

  return (
    <div className="space-y-4">
      {/* Feed Header & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
        <div>
          <h1 className="text-base font-semibold text-ink sm:text-lg">
            {sortBy === 'top'
              ? 'Popular Discussions'
              : sortBy === 'hot'
                ? 'Hot Discussions'
                : 'Latest Discussions'}
          </h1>
          <p className="text-xs text-muted">
            {sortBy === 'top'
              ? 'Highest-rated community posts of all time'
              : sortBy === 'hot'
                ? 'High-scoring posts ranked with newest tie-breakers'
                : 'Fresh threads from the Nexus Thread community'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-border bg-canvas p-1">
          {SORT_OPTIONS.map(({ key, label, icon: Icon }) => {
            const isActive = sortBy === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSortChange(key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-elevated text-highlight'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-3" aria-label="Loading posts">
          <PostCardSkeleton />
          <PostCardSkeleton />
          <PostCardSkeleton />
          <PostCardSkeleton />
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-surface p-6 text-center"
        >
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-sm font-semibold text-ink">Unable to load feed</h2>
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

      {/* Empty State */}
      {!isLoading && !error && posts.length === 0 && (
        <div className="rounded-xl border border-border bg-surface p-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-elevated text-highlight">
            <Inbox className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-ink">No discussions yet</h2>
          <p className="mt-1 text-sm text-muted">
            When community members start threads, they will appear right here.
          </p>
        </div>
      )}

      {/* Posts List */}
      {!isLoading && !error && posts.length > 0 && (
        <div className="space-y-3">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onScoreChange={handleScoreChange}
              onPostUpdated={handlePostUpdated}
              onPostDeleted={handlePostDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default FeedPage;
