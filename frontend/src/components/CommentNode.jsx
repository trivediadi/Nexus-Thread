import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Loader2,
  MessageSquareReply,
  Pencil,
  Trash2,
} from 'lucide-react';
import { createComment, deleteComment, updateComment, voteComment } from '../api/comments';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VoteButton from './VoteButton';

const MAX_VISUAL_DEPTH = 6;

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

function countDescendants(node) {
  if (!Array.isArray(node.replies) || node.replies.length === 0) return 0;
  return node.replies.reduce((sum, child) => sum + 1 + countDescendants(child), 0);
}

function CommentNode({
  comment,
  postId,
  depth = 0,
  highlightedCommentId = null,
  onReplyAdded,
  onCommentUpdated,
  onCommentDeleted,
}) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [actionError, setActionError] = useState(null);

  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isOwner = Boolean(isAuthenticated && user?.id === comment.user_id);
  const authorName = comment.author?.username || `user-${comment.user_id}`;
  const authorInitial = (comment.author?.name?.trim() || authorName).charAt(0).toUpperCase();
  const relativeTime = formatRelativeTime(comment.created_at);
  const wasEdited =
    comment.updated_at &&
    comment.created_at &&
    new Date(comment.updated_at).getTime() - new Date(comment.created_at).getTime() > 2000;

  const replies = Array.isArray(comment.replies) ? comment.replies : [];
  const totalDescendants = countDescendants(comment);
  const indentClass = depth > 0 && depth <= MAX_VISUAL_DEPTH ? 'ml-3 pl-3 sm:ml-4 sm:pl-4' : '';

  const handleToggleReply = () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    setActionError(null);
    setIsEditing(false);
    setIsReplying((prev) => !prev);
  };

  const handleReplySubmit = async (event) => {
    event.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) {
      setActionError('Reply cannot be empty.');
      return;
    }

    setIsSubmittingReply(true);
    setActionError(null);
    try {
      const createdReply = await createComment(postId, {
        content: trimmed,
        parent_id: comment.id,
      });
      setReplyText('');
      setIsReplying(false);
      setIsCollapsed(false);
      if (onReplyAdded) {
        onReplyAdded(comment.id, createdReply);
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Failed to post reply.'));
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    const trimmed = editText.trim();
    if (!trimmed) {
      setActionError('Comment cannot be empty.');
      return;
    }

    setIsSubmittingEdit(true);
    setActionError(null);
    try {
      const updated = await updateComment(postId, comment.id, { content: trimmed });
      setIsEditing(false);
      if (onCommentUpdated) {
        onCommentUpdated(comment.id, updated);
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Failed to update comment.'));
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteComment(postId, comment.id);
      if (onCommentDeleted) {
        onCommentDeleted(comment.id);
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Failed to delete comment.'));
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const isHighlighted = String(highlightedCommentId) === String(comment.id);

  return (
    <div
      className={`${indentClass} ${
        depth > 0 ? 'border-l border-border transition-colors hover:border-highlight/40' : ''
      }`}
    >
      <article
        id={`comment-${comment.id}`}
        className={`scroll-mt-24 rounded-lg py-2.5 transition-all duration-300 ${
          isHighlighted ? 'bg-highlight/10 px-2 ring-1 ring-highlight/60' : ''
        }`}
      >
        {/* Comment Header */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <button
            type="button"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-label={isCollapsed ? 'Expand comment thread' : 'Collapse comment thread'}
            className="-ml-1 inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded text-muted transition-colors hover:bg-elevated hover:text-highlight"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <Link
            to={`/user/${comment.user_id}`}
            className="flex items-center gap-1.5 rounded-full pr-1 transition-colors hover:text-highlight"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/20 text-[10px] font-semibold text-highlight ring-1 ring-highlight/25">
              {authorInitial}
            </span>
            <span className="font-medium text-ink/90 hover:text-highlight">@{authorName}</span>
          </Link>

          {relativeTime && (
            <>
              <span aria-hidden="true" className="text-border">
                •
              </span>
              <time dateTime={comment.created_at}>{relativeTime}</time>
            </>
          )}

          {wasEdited && <span className="italic text-muted/80">(edited)</span>}

          {isCollapsed && (
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="ml-1 cursor-pointer rounded-full border border-border bg-elevated px-2 py-0.5 text-[11px] font-medium text-highlight hover:border-highlight/40"
            >
              {totalDescendants > 0
                ? `+${totalDescendants + 1} hidden`
                : 'Expand'}
            </button>
          )}
        </div>

        {/* Body & Controls */}
        {!isCollapsed && (
          <div className="mt-1.5 pl-6">
            {isEditing ? (
              <form onSubmit={handleEditSubmit} className="space-y-2">
                <textarea
                  rows={3}
                  value={editText}
                  onChange={(event) => setEditText(event.target.value)}
                  disabled={isSubmittingEdit}
                  className="w-full resize-y rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSubmittingEdit || !editText.trim()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmittingEdit && <Loader2 className="h-3 w-3 animate-spin" />}
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setEditText(comment.content);
                      setActionError(null);
                    }}
                    className="cursor-pointer rounded-full border border-border px-3 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/95">
                {comment.content}
              </p>
            )}

            {/* Inline error feedback */}
            {actionError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-300" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{actionError}</span>
              </p>
            )}

            {/* Action Bar */}
            {!isEditing && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <VoteButton
                  compact
                  score={comment.score}
                  onVote={(dir) => voteComment(postId, comment.id, dir)}
                  onError={setActionError}
                />

                <button
                  type="button"
                  onClick={handleToggleReply}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-highlight"
                >
                  <MessageSquareReply className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reply</span>
                </button>

                {isOwner && !confirmDelete && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditText(comment.content);
                        setIsReplying(false);
                        setIsEditing(true);
                        setActionError(null);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </>
                )}

                {isOwner && confirmDelete && (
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
              </div>
            )}

            {/* Inline Reply Form */}
            {isReplying && (
              <form onSubmit={handleReplySubmit} className="mt-3 space-y-2">
                <textarea
                  rows={3}
                  autoFocus
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  placeholder={`Reply to @${authorName}...`}
                  disabled={isSubmittingReply}
                  className="w-full resize-y rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSubmittingReply || !replyText.trim()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmittingReply && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Post reply
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsReplying(false);
                      setReplyText('');
                      setActionError(null);
                    }}
                    className="cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Recursive Nested Replies */}
            {replies.length > 0 && (
              <div className="mt-1 space-y-0.5">
                {replies.map((reply) => (
                  <CommentNode
                    key={reply.id}
                    comment={reply}
                    postId={postId}
                    depth={depth + 1}
                    highlightedCommentId={highlightedCommentId}
                    onReplyAdded={onReplyAdded}
                    onCommentUpdated={onCommentUpdated}
                    onCommentDeleted={onCommentDeleted}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </article>
    </div>
  );
}

export default CommentNode;
