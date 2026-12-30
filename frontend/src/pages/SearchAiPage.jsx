import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ExternalLink,
  Globe,
  Loader2,
  MessageSquareText,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { searchAI } from '../api/search';
import { getApiErrorMessage } from '../api/client';
import { usePreferences } from '../utils/preferences';
import PostCard from '../components/PostCard';

function getHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function SearchAiContent({ rawQuery }) {
  const navigate = useNavigate();
  const { feedDensity } = usePreferences();
  const isCompact = feedDensity === 'compact';

  const [localInput, setLocalInput] = useState(rawQuery);
  const [retryCount, setRetryCount] = useState(0);
  const [searchState, setSearchState] = useState({
    key: null,
    data: null,
    error: null,
  });

  const isValidQuery = rawQuery.length >= 2 && rawQuery.length <= 200;
  const currentKey = isValidQuery ? `${rawQuery}:${retryCount}` : null;
  const isLoading = Boolean(currentKey && searchState.key !== currentKey);
  const result = currentKey && searchState.key === currentKey ? searchState.data : null;
  const error = currentKey && searchState.key === currentKey ? searchState.error : null;

  useEffect(() => {
    if (!currentKey) return;
    let isCancelled = false;

    const runSearch = async () => {
      try {
        const data = await searchAI(rawQuery);
        if (!isCancelled) {
          setSearchState({ key: currentKey, data, error: null });
        }
      } catch (err) {
        if (!isCancelled) {
          setSearchState({
            key: currentKey,
            data: null,
            error: getApiErrorMessage(err, 'AI search failed. Please try again.'),
          });
        }
      }
    };

    runSearch();
    return () => {
      isCancelled = true;
    };
  }, [rawQuery, currentKey]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = localInput.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleScoreChange = (postId, newScore) => {
    setSearchState((prev) => {
      if (!prev.data?.recommended_posts) return prev;
      return {
        ...prev,
        data: {
          ...prev.data,
          recommended_posts: prev.data.recommended_posts.map((post) =>
            post.id === postId ? { ...post, score: newScore } : post
          ),
        },
      };
    });
  };

  const handlePostUpdated = (updatedPost) => {
    setSearchState((prev) => {
      if (!prev.data?.recommended_posts) return prev;
      return {
        ...prev,
        data: {
          ...prev.data,
          recommended_posts: prev.data.recommended_posts.map((post) =>
            post.id === updatedPost.id ? updatedPost : post
          ),
        },
      };
    });
  };

  const handlePostDeleted = (postId) => {
    setSearchState((prev) => {
      if (!prev.data?.recommended_posts) return prev;
      return {
        ...prev,
        data: {
          ...prev.data,
          recommended_posts: prev.data.recommended_posts.filter((post) => post.id !== postId),
        },
      };
    });
  };

  const isCommunitySource = result?.source_type === 'community_posts';
  const recommendedPosts = Array.isArray(result?.recommended_posts)
    ? result.recommended_posts
    : [];
  const webSources = Array.isArray(result?.web_sources) ? result.web_sources : [];

  return (
    <div className="space-y-5">
      {/* Page Header & Search Input */}
      <section className="rounded-xl border border-ai/30 bg-surface p-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ai/15 text-ai ring-1 ring-ai/30">
            <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-base font-semibold text-ink sm:text-lg">Nexus AI Search</h1>
            <p className="text-xs text-muted">
              Semantic vector search across community discussions with Google Search grounding.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="relative mt-4 flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              value={localInput}
              onChange={(event) => setLocalInput(event.target.value)}
              placeholder="Ask a question or search topics..."
              maxLength={200}
              className="w-full rounded-full border border-border bg-canvas py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ai focus:outline-none focus:ring-2 focus:ring-ai/20"
            />
          </div>
          <button
            type="submit"
            disabled={localInput.trim().length < 2}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Ask AI</span>
          </button>
        </form>
      </section>

      {/* Empty Query / Validation Message */}
      {!rawQuery && (
        <section className="rounded-xl border border-border bg-surface p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-ai/30 bg-ai/10 text-ai">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-ink">Ask Nexus Thread anything</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">
            We search embedded community threads first using pgvector. If nothing matches closely
            enough, Gemini answers using grounded Google Search results.
          </p>
        </section>
      )}

      {rawQuery && !isValidQuery && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-rose-400/35 bg-surface px-4 py-3 text-sm text-rose-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>Search query must be between 2 and 200 characters.</span>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="space-y-4">
          <div className="rounded-xl border border-ai/35 bg-ai/10 p-5">
            <div className="flex items-center gap-2.5 text-sm font-medium text-ai">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Searching community vectors and synthesizing answer...</span>
            </div>
            <div className="mt-4 animate-pulse space-y-2.5">
              <div className="h-3.5 w-full rounded bg-ai/20" />
              <div className="h-3.5 w-11/12 rounded bg-ai/20" />
              <div className="h-3.5 w-3/4 rounded bg-ai/20" />
            </div>
          </div>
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
          <h2 className="mt-3 text-sm font-semibold text-ink">AI search failed</h2>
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

      {/* AI Synthesized Answer Card */}
      {!isLoading && !error && result && (
        <>
          <section className="rounded-xl border border-ai/40 bg-ai/10 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-ai" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-ink sm:text-base">
                  AI Answer for{' '}
                  <span className="text-ai">&ldquo;{result.query}&rdquo;</span>
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                  isCommunitySource
                    ? 'border-ai/40 bg-surface/80 text-ai'
                    : 'border-highlight/40 bg-surface/80 text-highlight'
                }`}
              >
                {isCommunitySource ? (
                  <>
                    <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>community_posts</span>
                  </>
                ) : (
                  <>
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>google_search</span>
                  </>
                )}
              </span>
            </div>

            <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-ink/95">
              {result.answer || 'No synthesis was returned for this query.'}
            </div>
          </section>

          {/* Recommended Community Posts */}
          {recommendedPosts.length > 0 && (
            <section className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <MessageSquareText className="h-4 w-4 text-ai" aria-hidden="true" />
                Matching Community Discussions
                <span className="rounded-full bg-elevated px-2 py-0.5 text-xs font-medium text-muted">
                  {recommendedPosts.length}
                </span>
              </h3>
              <div className={isCompact ? 'space-y-2' : 'space-y-3'}>
                {recommendedPosts.map((post) => (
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
            </section>
          )}

          {/* Grounded Web Sources */}
          {webSources.length > 0 && (
            <section className="rounded-xl border border-border bg-surface p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Globe className="h-4 w-4 text-highlight" aria-hidden="true" />
                Web Sources
                <span className="rounded-full bg-elevated px-2 py-0.5 text-xs font-medium text-muted">
                  {webSources.length}
                </span>
              </h3>
              <ul className="mt-3 space-y-2">
                {webSources.map((url) => (
                  <li key={url}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-xs transition-colors hover:border-highlight/40 hover:bg-elevated"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-highlight">
                          {getHostname(url)}
                        </p>
                        <p className="truncate text-[11px] text-muted">{url}</p>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function SearchAiPage() {
  const [searchParams] = useSearchParams();
  const rawQuery = (searchParams.get('q') || '').trim();
  return <SearchAiContent key={rawQuery} rawQuery={rawQuery} />;
}

export default SearchAiPage;
