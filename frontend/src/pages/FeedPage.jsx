import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Flame,
  Inbox,
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getPosts } from '../api/posts';
import { getApiErrorMessage } from '../api/client';
import { getPreferences, usePreferences } from '../utils/preferences';
import PostCard from '../components/PostCard';

const PAGE_SIZE = 20;

const SORT_OPTIONS = [
  { key: 'new', label: 'Latest', icon: Sparkles },
  { key: 'top', label: 'Popular', icon: TrendingUp },
  { key: 'hot', label: 'Hot', icon: Flame },
];

const VALID_SORTS = new Set(SORT_OPTIONS.map((option) => option.key));

function appendUniqueById(existing, incoming) {
  const seen = new Set(existing.map((item) => item.id));
  return [...existing, ...incoming.filter((item) => !seen.has(item.id))];
}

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
  const { feedDensity } = usePreferences();
  const [defaultSort] = useState(() => getPreferences().defaultSort);
  const rawSort = searchParams.get('sort_by') || defaultSort;
  const sortBy = VALID_SORTS.has(rawSort) ? rawSort : 'new';
  const isCompact = feedDensity === 'compact';

  const [retryCount, setRetryCount] = useState(0);
  const [feedState, setFeedState] = useState({
    requestKey: null,
    posts: [],
    error: null,
    hasMore: false,
    isLoadingMore: false,
    loadMoreError: null,
  });

  const currentKey = `${sortBy}:${retryCount}`;
  const isLoading = feedState.requestKey !== currentKey;
  const posts = isLoading ? [] : feedState.posts;
  const error = isLoading ? null : feedState.error;
  const hasMore = isLoading ? false : feedState.hasMore;
  const isLoadingMore = isLoading ? false : feedState.isLoadingMore;
  const loadMoreError = isLoading ? null : feedState.loadMoreError;

  useEffect(() => {
    let isCancelled = false;

    const loadPosts = async () => {
      try {
        const data = await getPosts({ sort_by: sortBy, skip: 0, limit: PAGE_SIZE });
        const batch = Array.isArray(data) ? data : [];
        if (!isCancelled) {
          setFeedState({
            requestKey: currentKey,
            posts: batch,
            error: null,
            hasMore: batch.length === PAGE_SIZE,
            isLoadingMore: false,
            loadMoreError: null,
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setFeedState({
            requestKey: currentKey,
            posts: [],
            error: getApiErrorMessage(err, 'Failed to load discussions.'),
            hasMore: false,
            isLoadingMore: false,
            loadMoreError: null,
          });
        }
      }
    };

    loadPosts();

    return () => {
      isCancelled = true;
    };
  }, [sortBy, currentKey]);

  const handleLoadMore = async () => {
    if (isLoading || isLoadingMore || !hasMore) return;

    const activeKey = currentKey;
    const skip = feedState.posts.length;

    setFeedState((prev) =>
      prev.requestKey === activeKey
        ? { ...prev, isLoadingMore: true, loadMoreError: null }
        : prev
    );

    try {
      const data = await getPosts({ sort_by: sortBy, skip, limit: PAGE_SIZE });
      const batch = Array.isArray(data) ? data : [];
      setFeedState((prev) =>
        prev.requestKey === activeKey
          ? {
              ...prev,
              posts: appendUniqueById(prev.posts, batch),
              hasMore: batch.length === PAGE_SIZE,
              isLoadingMore: false,
              loadMoreError: null,
            }
          : prev
      );
    } catch (err) {
      setFeedState((prev) =>
        prev.requestKey === activeKey
          ? {
              ...prev,
              isLoadingMore: false,
              loadMoreError: getApiErrorMessage(err, 'Failed to load more discussions.'),
            }
          : prev
      );
    }
  };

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
        <div className="space-y-4">
          <div className={isCompact ? 'space-y-2' : 'space-y-3'}>
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                density={feedDensity}
                onScoreChange={handleScoreChange}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
              />
            ))}
          </div>

          {loadMoreError && (
            <p
              className="flex items-center justify-center gap-1.5 text-xs text-rose-300"
              role="alert"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{loadMoreError}</span>
            </p>
          )}

          {hasMore && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={isLoadingMore}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-xs font-medium text-ink transition-colors hover:border-highlight/40 hover:bg-elevated hover:text-highlight disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isLoadingMore ? 'Loading...' : 'Load more'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default FeedPage;
