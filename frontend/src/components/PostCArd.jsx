import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Share2,
  Sparkles,
} from 'lucide-react';
import { summarizePost, votePost } from '../api/posts';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VoteButton from './VoteButton';

function formatRelativeTime(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`;

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function PostCard({ post, onScoreChange }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState(null);

  const [summary, setSummary] = useState(null);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState(null);

  const authorName = post.author?.username || `user-${post.user_id}`;
  const authorInitial = (post.author?.name?.trim() || authorName).charAt(0).toUpperCase();
  const relativeTime = formatRelativeTime(post.created_at);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/posts/${post.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError('Unable to copy link to clipboard.');
    }
  };

  const handleSummarize = async () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    // If summary already fetched, toggle visibility without calling the API again
    if (summary) {
      setIsSummaryOpen((prev) => !prev);
      return;
    }

    setIsSummarizing(true);
    setSummaryError(null);
    setIsSummaryOpen(true);

    try {
      const data = await summarizePost(post.id);
      setSummary({
        text: data?.tldr ?? data?.tldr ?? '',
        tags: Array.isArray(data?.ai_tags) ? data.ai_tags : [],
        cached: Boolean(data?.cached),
      });
    } catch (error) {
      setSummaryError(getApiErrorMessage(error, 'Failed to generate AI summary.'));
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <article className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-highlight/35 sm:p-5">
      {/* Author & timestamp metadata */}
      <header className="flex items-center gap-2.5 text-xs text-muted">
        <Link
          to={`/user/${post.user_id}`}
          className="flex items-center gap-2 rounded-full pr-1 transition-colors hover:text-highlight"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/20 text-[11px] font-semibold text-highlight ring-1 ring-highlight/25">
            {authorInitial}
          </span>
          <span className="font-medium text-ink/90 hover:text-highlight">@{authorName}</span>
        </Link>

        {relativeTime && (
          <>
            <span aria-hidden="true" className="text-border">
              •
            </span>
            <time dateTime={post.created_at} title={new Date(post.created_at).toLocaleString()}>
              {relativeTime}
            </time>
          </>
        )}
      </header>

      {/* Title & truncated body */}
      <Link to={`/posts/${post.id}`} state={{ post }} className="mt-2.5 block focus:outline-none">
        <h2 className="text-base font-semibold leading-snug text-ink transition-colors group-hover:text-highlight sm:text-lg">
          {post.title}
        </h2>
        <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted">
          {post.content}
        </p>
      </Link>

      {/* Expandable inline AI TL;DR panel */}
      {isSummaryOpen && (
        <div className="mt-3.5 rounded-xl border border-ai/35 bg-ai/10 p-3.5">
          {isSummarizing ? (
            <div className="flex items-center gap-2 text-xs font-medium text-ai">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Generating Nexus AI summary...
            </div>
          ) : summaryError ? (
            <div className="flex items-start gap-2 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <div className="flex-1">
                <p>{summaryError}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSummaryError(null);
                  setIsSummaryOpen(false);
                }}
                className="cursor-pointer text-xs font-medium text-muted hover:text-ink"
              >
                Dismiss
              </button>
            </div>
          ) : summary ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ai">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Nexus AI TL;DR
                </span>
                {summary.cached && (
                  <span className="rounded-full border border-ai/30 bg-surface/70 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ai">
                    Cached
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-ink/95">{summary.text}</p>

              {summary.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {summary.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-ai/30 bg-surface/60 px-2.5 py-0.5 text-xs font-medium text-ai"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* Action feedback (vote / share errors) */}
      {actionError && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-300" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{actionError}</span>
        </p>
      )}

      {/* Compact pill action bar */}
      <footer className="mt-4 flex flex-wrap items-center gap-2">
        <VoteButton
          score={post.score}
          onVote={(dir) => votePost(post.id, dir)}
          onScoreChange={(newScore) => {
            if (onScoreChange) onScoreChange(post.id, newScore);
          }}
          onError={setActionError}
        />

        <Link
          to={`/posts/${post.id}#comments`}
          state={{ post }}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-highlight/40 hover:bg-elevated hover:text-ink"
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {typeof post.comment_count === 'number' ? post.comment_count : 'Comments'}
          </span>
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-canvas px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-highlight/40 hover:bg-elevated hover:text-ink"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
              <span className="text-highlight">Copied</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Share</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleSummarize}
          disabled={isSummarizing}
          aria-expanded={isSummaryOpen}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${isSummaryOpen && summary
              ? 'border-ai/50 bg-ai/20 text-ai'
              : 'border-ai/35 bg-ai/10 text-ai hover:border-ai/60 hover:bg-ai/20'
            }`}
        >
          {isSummarizing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>TL;DR</span>
          {summary &&
            (isSummaryOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            ))}
        </button>
      </footer>
    </article>
  );
}

export default PostCard;
