import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { deletePost, summarizePost, updatePost, votePost } from '../api/posts';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VoteButton from './VoteButton';

const MAX_TITLE_LENGTH = 255;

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

function PostCard({
  post,
  initialUserVote = 0,
  onScoreChange,
  onPostUpdated,
  onPostDeleted,
}) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(post.title);
  const [editContent, setEditContent] = useState(post.content);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [summary, setSummary] = useState(null);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState(null);

  const isOwner = Boolean(isAuthenticated && user?.id === post.user_id);
  const authorName = post.author?.username || `user-${post.user_id}`;
  const authorInitial = (post.author?.name?.trim() || authorName).charAt(0).toUpperCase();
  const relativeTime = formatRelativeTime(post.created_at);
  const wasEdited =
    post.updated_at &&
    post.created_at &&
    new Date(post.updated_at).getTime() - new Date(post.created_at).getTime() > 2000;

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

  const handleStartEdit = () => {
    setEditTitle(post.title);
    setEditContent(post.content);
    setConfirmDelete(false);
    setActionError(null);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditTitle(post.title);
    setEditContent(post.content);
    setActionError(null);
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    const trimmedTitle = editTitle.trim();
    const trimmedContent = editContent.trim();

    if (!trimmedTitle) {
      setActionError('Post title cannot be empty.');
      return;
    }
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setActionError(`Title must be ${MAX_TITLE_LENGTH} characters or fewer.`);
      return;
    }
    if (!trimmedContent) {
      setActionError('Post content cannot be empty.');
      return;
    }

    setIsSubmittingEdit(true);
    setActionError(null);
    try {
      const updated = await updatePost(post.id, {
        title: trimmedTitle,
        content: trimmedContent,
      });
      setIsEditing(false);
      if (onPostUpdated) {
        onPostUpdated(updated);
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Failed to update post.'));
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setActionError(null);
    try {
      await deletePost(post.id);
      if (onPostDeleted) {
        onPostDeleted(post.id);
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Failed to delete post.'));
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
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
        text: data?.tldr ?? '',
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
      {/* Author, timestamp metadata & owner controls */}
      <header className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <div className="flex items-center gap-2.5">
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

          {wasEdited && <span className="italic text-muted/80">(edited)</span>}
        </div>

        {isOwner && !isEditing && !confirmDelete && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleStartEdit}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setConfirmDelete(true);
                setActionError(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-rose-400"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        )}

        {isOwner && !isEditing && confirmDelete && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/10 px-2.5 py-0.5 text-xs">
            <span className="text-rose-200">Delete?</span>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="cursor-pointer font-semibold text-rose-400 hover:underline disabled:opacity-60"
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={isDeleting}
              className="cursor-pointer text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        )}
      </header>

      {/* Title & truncated body OR inline edit form */}
      {isEditing ? (
        <form onSubmit={handleEditSubmit} className="mt-3 space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor={`edit-post-title-${post.id}`}
                className="text-xs font-medium text-ink/90"
              >
                Title
              </label>
              <span className="text-[11px] tabular-nums text-muted">
                {editTitle.length}/{MAX_TITLE_LENGTH}
              </span>
            </div>
            <input
              id={`edit-post-title-${post.id}`}
              type="text"
              maxLength={MAX_TITLE_LENGTH}
              value={editTitle}
              onChange={(event) => setEditTitle(event.target.value)}
              disabled={isSubmittingEdit}
              className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor={`edit-post-content-${post.id}`}
              className="mb-1 block text-xs font-medium text-ink/90"
            >
              Body
            </label>
            <textarea
              id={`edit-post-content-${post.id}`}
              rows={5}
              value={editContent}
              onChange={(event) => setEditContent(event.target.value)}
              disabled={isSubmittingEdit}
              className="w-full resize-y rounded-xl border border-border bg-canvas px-3 py-2 text-sm leading-relaxed text-ink focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isSubmittingEdit || !editTitle.trim() || !editContent.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmittingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save
            </button>
            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={isSubmittingEdit}
              className="cursor-pointer rounded-full border border-border px-4 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <Link to={`/posts/${post.id}`} state={{ post }} className="mt-2.5 block focus:outline-none">
          <h2 className="text-base font-semibold leading-snug text-ink transition-colors group-hover:text-highlight sm:text-lg">
            {post.title}
          </h2>
          <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-muted">
            {post.content}
          </p>
        </Link>
      )}

      {/* Expandable inline AI Summary panel */}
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
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ai">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Nexus AI Summary
                </span>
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

      {/* Action feedback (vote / share / edit / delete errors) */}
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
          initialUserVote={initialUserVote}
          onVote={(dir) => votePost(post.id, dir)}
          onScoreChange={(newScore, nextDir) => {
            if (onScoreChange) onScoreChange(post.id, newScore, nextDir);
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
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
            isSummaryOpen && summary
              ? 'border-ai/50 bg-ai/20 text-ai'
              : 'border-ai/35 bg-ai/10 text-ai hover:border-ai/60 hover:bg-ai/20'
          }`}
        >
          {isSummarizing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>Summary</span>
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
