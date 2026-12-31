import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  History,
  Loader2,
  MessageSquare,
  RefreshCw,
  Share2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { deletePost, getPostById, summarizePost, updatePost, votePost } from '../api/posts';
import { createComment, getComments } from '../api/comments';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getPreferences } from '../utils/preferences';
import VoteButton from '../components/VoteButton';
import CommentNode from '../components/CommentNode';
import ActionMenu from '../components/ActionMenu';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import { recordRecentPost, removeRecentPost } from '../components/RecentPostsSidebar';

const MAX_TITLE_LENGTH = 255;

const COMMENT_SORT_OPTIONS = [
  { key: 'new', label: 'Latest', icon: Clock },
  { key: 'top', label: 'Top', icon: TrendingUp },
  { key: 'old', label: 'Oldest', icon: History },
];

const getCommentTime = (item) => new Date(item.created_at).getTime() || 0;

function formatCommentLabel(count) {
  if (typeof count !== 'number') return 'Comments';
  if (count === 1) return '1 comment';
  return `${count} comments`;
}

function getCachedSummaryFromPost(post) {
  if (!post?.tldr) return null;
  return {
    text: post.tldr,
    tags: Array.isArray(post.ai_tags) ? post.ai_tags : [],
    cached: true,
  };
}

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

function countAllComments(comments) {
  return comments.reduce(
    (sum, item) => sum + 1 + countAllComments(Array.isArray(item.replies) ? item.replies : []),
    0
  );
}

function insertReplyIntoTree(comments, parentId, newReply) {
  return comments.map((item) => {
    if (item.id === parentId) {
      const existingReplies = Array.isArray(item.replies) ? item.replies : [];
      return {
        ...item,
        replies: [...existingReplies, { ...newReply, replies: newReply.replies || [] }],
      };
    }
    if (Array.isArray(item.replies) && item.replies.length > 0) {
      return {
        ...item,
        replies: insertReplyIntoTree(item.replies, parentId, newReply),
      };
    }
    return item;
  });
}

function updateCommentInTree(comments, targetId, updatedComment) {
  return comments.map((item) => {
    if (item.id === targetId) {
      return {
        ...updatedComment,
        replies: Array.isArray(item.replies) ? item.replies : [],
      };
    }
    if (Array.isArray(item.replies) && item.replies.length > 0) {
      return {
        ...item,
        replies: updateCommentInTree(item.replies, targetId, updatedComment),
      };
    }
    return item;
  });
}

function updateCommentScoreInTree(comments, targetId, newScore) {
  return comments.map((item) => {
    if (item.id === targetId) {
      return { ...item, score: newScore };
    }
    if (Array.isArray(item.replies) && item.replies.length > 0) {
      return {
        ...item,
        replies: updateCommentScoreInTree(item.replies, targetId, newScore),
      };
    }
    return item;
  });
}

function removeCommentFromTree(comments, targetId) {
  return comments
    .filter((item) => item.id !== targetId)
    .map((item) => ({
      ...item,
      replies: Array.isArray(item.replies)
        ? removeCommentFromTree(item.replies, targetId)
        : [],
    }));
}

function PostDetailContent() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const targetCommentId = searchParams.get('comment');

  const numericPostId = Number(id);
  const statePost =
    location.state?.post && String(location.state.post.id) === String(id)
      ? location.state.post
      : null;

  const [retryCount, setRetryCount] = useState(0);
  const [postState, setPostState] = useState({
    key: null,
    post: null,
    error: null,
  });

  const [commentsState, setCommentsState] = useState({
    key: null,
    comments: [],
    error: null,
  });

  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState(null);

  const [fetchedSummary, setFetchedSummary] = useState(null);
  const [summaryOpenOverride, setSummaryOpenOverride] = useState(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState(null);
  const [autoExpandEnabled] = useState(() => getPreferences().autoExpandTldr);

  const [isEditingPost, setIsEditingPost] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [isDeletingPost, setIsDeletingPost] = useState(false);
  const [deletePostError, setDeletePostError] = useState(null);

  const [highlightedCommentId, setHighlightedCommentId] = useState(null);

  const [newCommentText, setNewCommentText] = useState('');
  const [commentError, setCommentError] = useState(null);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentSort, setCommentSort] = useState('new');

  const postKey = `${id}:${retryCount}`;
  const activePost =
    statePost && postState.key !== postKey
      ? statePost
      : postState.key === postKey
        ? postState.post
        : null;
  const isPostLoading = !statePost && postState.key !== postKey;
  const postError = !statePost && postState.key === postKey ? postState.error : null;

  const isCommentsLoading = commentsState.key !== postKey;
  const comments = useMemo(
    () => (isCommentsLoading ? [] : commentsState.comments),
    [isCommentsLoading, commentsState.comments]
  );
  const commentsError = isCommentsLoading ? null : commentsState.error;
  const totalCommentCount = useMemo(() => countAllComments(comments), [comments]);
  const liveCommentCount = isCommentsLoading
    ? activePost?.comment_count
    : totalCommentCount;

  const summary = fetchedSummary ?? getCachedSummaryFromPost(activePost);
  const isSummaryOpen =
    summaryOpenOverride !== null
      ? summaryOpenOverride
      : Boolean(autoExpandEnabled && summary);
  const sortedComments = useMemo(() => {
    const copy = [...comments];
    if (commentSort === 'top') {
      return copy.sort(
        (a, b) => b.score - a.score || getCommentTime(b) - getCommentTime(a) || b.id - a.id
      );
    }
    if (commentSort === 'old') {
      return copy.sort((a, b) => getCommentTime(a) - getCommentTime(b) || a.id - b.id);
    }
    return copy.sort((a, b) => getCommentTime(b) - getCommentTime(a) || b.id - a.id);
  }, [comments, commentSort]);

  // Load post if not provided via router state
  useEffect(() => {
    if (statePost) return;
    let isCancelled = false;

    const loadPost = async () => {
      try {
        const fetchedPost = await getPostById(id);
        if (!isCancelled) {
          setPostState({ key: postKey, post: fetchedPost, error: null });
        }
      } catch (error) {
        if (!isCancelled) {
          setPostState({
            key: postKey,
            post: null,
            error: getApiErrorMessage(error, 'Failed to load this post.'),
          });
        }
      }
    };

    loadPost();
    return () => {
      isCancelled = true;
    };
  }, [id, statePost, postKey]);

  // Load nested comment tree
  useEffect(() => {
    let isCancelled = false;

    const loadComments = async () => {
      try {
        const fetchedComments = await getComments(id);
        if (!isCancelled) {
          setCommentsState({
            key: postKey,
            comments: Array.isArray(fetchedComments) ? fetchedComments : [],
            error: null,
          });
        }
      } catch (error) {
        if (!isCancelled) {
          setCommentsState({
            key: postKey,
            comments: [],
            error: getApiErrorMessage(error, 'Failed to load comments.'),
          });
        }
      }
    };

    loadComments();
    return () => {
      isCancelled = true;
    };
  }, [id, postKey]);

  // Record viewed post in localStorage-backed Recent Posts sidebar with latest comment count
  useEffect(() => {
    if (!activePost) return;
    recordRecentPost({
      ...activePost,
      comment_count: liveCommentCount,
    });
  }, [activePost, liveCommentCount]);

  // Scroll smoothly to ?comment=<id> and apply a brief highlight ring
  useEffect(() => {
    if (!targetCommentId || isCommentsLoading || comments.length === 0) return;

    const target = document.getElementById(`comment-${targetCommentId}`);
    if (!target) return;

    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const showTimer = setTimeout(() => setHighlightedCommentId(targetCommentId), 0);
    const clearTimer = setTimeout(() => setHighlightedCommentId(null), 2600);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(clearTimer);
    };
  }, [targetCommentId, isCommentsLoading, comments.length]);

  // Scroll to #comments anchor when linked from PostCard
  useEffect(() => {
    if (location.hash === '#comments' && !isPostLoading && !targetCommentId) {
      const target = document.getElementById('comments');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location.hash, isPostLoading, targetCommentId]);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/posts/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError('Unable to copy link to clipboard.');
    }
  };

  const handleSummarize = async () => {
    // Cached summary can be toggled immediately with zero network requests
    if (summary) {
      setSummaryOpenOverride(!isSummaryOpen);
      return;
    }

    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    setIsSummarizing(true);
    setSummaryError(null);
    setSummaryOpenOverride(true);

    try {
      const data = await summarizePost(numericPostId);
      const nextSummary = {
        text: data?.tldr ?? '',
        tags: Array.isArray(data?.ai_tags) ? data.ai_tags : [],
        cached: Boolean(data?.cached),
      };
      setFetchedSummary(nextSummary);
    } catch (error) {
      setSummaryError(getApiErrorMessage(error, 'Failed to generate AI summary.'));
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleStartEditPost = () => {
    if (!activePost) return;
    setEditTitle(activePost.title);
    setEditContent(activePost.content);
    setConfirmDeletePost(false);
    setActionError(null);
    setIsEditingPost(true);
  };

  const handleEditPostSubmit = async (event) => {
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
      const updatedPost = await updatePost(numericPostId, {
        title: trimmedTitle,
        content: trimmedContent,
      });

      // Clear stale local summary when backend cleared tldr on edit
      setSummaryError(null);
      if (updatedPost?.tldr) {
        setFetchedSummary(getCachedSummaryFromPost(updatedPost));
      } else {
        setFetchedSummary(null);
        setSummaryOpenOverride(false);
      }

      setPostState({ key: postKey, post: updatedPost, error: null });
      recordRecentPost({
        ...updatedPost,
        comment_count: liveCommentCount ?? updatedPost.comment_count,
      });
      setIsEditingPost(false);
    } catch (error) {
      setActionError(getApiErrorMessage(error, 'Failed to update post.'));
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handlePostScoreChange = (newScore) => {
    setPostState((prev) => {
      const basePost = prev.key === postKey ? prev.post : statePost;
      if (!basePost) return prev;
      return {
        key: postKey,
        post: { ...basePost, score: newScore },
        error: null,
      };
    });
  };

  const handleDeletePost = async () => {
    setIsDeletingPost(true);
    setDeletePostError(null);
    try {
      await deletePost(numericPostId);
      removeRecentPost(numericPostId);
      setConfirmDeletePost(false);
      navigate('/', { replace: true });
    } catch (error) {
      setDeletePostError(getApiErrorMessage(error, 'Failed to delete post.'));
      setIsDeletingPost(false);
    }
  };

  const handleTopLevelComment = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }

    const trimmed = newCommentText.trim();
    if (!trimmed) {
      setCommentError('Please write a comment before posting.');
      return;
    }

    setIsSubmittingComment(true);
    setCommentError(null);
    try {
      const created = await createComment(numericPostId, { content: trimmed, parent_id: null });
      setCommentsState((prev) => ({
        key: postKey,
        comments: [...(prev.key === postKey ? prev.comments : []), { ...created, replies: [] }],
        error: null,
      }));
      setNewCommentText('');
    } catch (error) {
      setCommentError(getApiErrorMessage(error, 'Failed to submit comment.'));
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleReplyAdded = (parentId, createdReply) => {
    setCommentsState((prev) => ({
      ...prev,
      comments: insertReplyIntoTree(prev.comments, parentId, createdReply),
    }));
  };

  const handleCommentUpdated = (commentId, updatedComment) => {
    setCommentsState((prev) => ({
      ...prev,
      comments: updateCommentInTree(prev.comments, commentId, updatedComment),
    }));
  };

  const handleCommentDeleted = (commentId) => {
    setCommentsState((prev) => ({
      ...prev,
      comments: removeCommentFromTree(prev.comments, commentId),
    }));
  };

  const handleCommentScoreChange = (commentId, newScore) => {
    setCommentsState((prev) => ({
      ...prev,
      comments: updateCommentScoreInTree(prev.comments, commentId, newScore),
    }));
  };

  const isPostOwner = Boolean(activePost && isAuthenticated && user?.id === activePost.user_id);
  const authorName = activePost?.author?.username || `user-${activePost?.user_id}`;
  const authorInitial = (activePost?.author?.name?.trim() || authorName || 'U')
    .charAt(0)
    .toUpperCase();
  const postWasEdited =
    activePost?.updated_at &&
    activePost?.created_at &&
    new Date(activePost.updated_at).getTime() - new Date(activePost.created_at).getTime() > 2000;

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-highlight"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to feed
      </Link>

      {/* Post Loading Skeleton */}
      {isPostLoading && (
        <div className="animate-pulse rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-full bg-elevated" />
            <div className="h-3.5 w-28 rounded bg-elevated" />
          </div>
          <div className="mt-4 h-6 w-3/4 rounded bg-elevated" />
          <div className="mt-3 space-y-2">
            <div className="h-4 w-full rounded bg-elevated" />
            <div className="h-4 w-full rounded bg-elevated" />
            <div className="h-4 w-2/3 rounded bg-elevated" />
          </div>
        </div>
      )}

      {/* Post Error / Not Found */}
      {!isPostLoading && postError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-surface p-6 text-center"
        >
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-3 text-base font-semibold text-ink">Unable to load post</h1>
          <p className="mt-1 text-sm text-muted">{postError}</p>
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

      {/* Full Post Card */}
      {activePost && (
        <article className="rounded-xl border border-border bg-surface p-5 sm:p-6">
          <header className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <div className="flex items-center gap-2.5">
              <Link
                to={`/user/${activePost.user_id}`}
                className="flex items-center gap-2 rounded-full pr-1 transition-colors hover:text-highlight"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/20 text-xs font-semibold text-highlight ring-1 ring-highlight/25">
                  {authorInitial}
                </span>
                <span className="font-medium text-ink/95 hover:text-highlight">
                  @{authorName}
                </span>
              </Link>
              {activePost.created_at && (
                <>
                  <span aria-hidden="true" className="text-border">
                    •
                  </span>
                  <time dateTime={activePost.created_at}>
                    {formatRelativeTime(activePost.created_at)}
                  </time>
                </>
              )}
              {postWasEdited && <span className="italic text-muted/80">(edited)</span>}
            </div>

            {isPostOwner && !isEditingPost && (
              <ActionMenu
                ariaLabel="Post options"
                onEdit={handleStartEditPost}
                onDelete={() => {
                  setDeletePostError(null);
                  setActionError(null);
                  setConfirmDeletePost(true);
                }}
              />
            )}
          </header>

          {isEditingPost ? (
            <form onSubmit={handleEditPostSubmit} className="mt-4 space-y-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="detail-edit-title" className="text-xs font-medium text-ink/90">
                    Title
                  </label>
                  <span className="text-[11px] tabular-nums text-muted">
                    {editTitle.length}/{MAX_TITLE_LENGTH}
                  </span>
                </div>
                <input
                  id="detail-edit-title"
                  type="text"
                  maxLength={MAX_TITLE_LENGTH}
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                  disabled={isSubmittingEdit}
                  className="w-full rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="detail-edit-content"
                  className="mb-1.5 block text-xs font-medium text-ink/90"
                >
                  Body
                </label>
                <textarea
                  id="detail-edit-content"
                  rows={7}
                  value={editContent}
                  onChange={(event) => setEditContent(event.target.value)}
                  disabled={isSubmittingEdit}
                  className="w-full resize-y rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm leading-relaxed text-ink focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isSubmittingEdit || !editTitle.trim() || !editContent.trim()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmittingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingPost(false);
                    setActionError(null);
                  }}
                  disabled={isSubmittingEdit}
                  className="cursor-pointer rounded-full border border-border px-4 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="mt-4 text-xl font-bold leading-snug text-ink sm:text-2xl">
                {activePost.title}
              </h1>

              <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-ink/90 sm:text-[15px]">
                {activePost.content}
              </div>
            </>
          )}

          {/* Expandable AI TL;DR Summary */}
          {isSummaryOpen && (
            <div className="mt-5 rounded-xl border border-ai/35 bg-ai/10 p-4">
              {isSummarizing ? (
                <div className="flex items-center gap-2 text-xs font-medium text-ai">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generating Nexus AI summary...
                </div>
              ) : summaryError ? (
                <div className="flex items-start gap-2 text-xs text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <p className="flex-1">{summaryError}</p>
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
                    <div className="flex flex-wrap gap-1.5">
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

          {actionError && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-rose-300" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>{actionError}</span>
            </p>
          )}

          <footer className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <VoteButton
              score={activePost.score}
              onVote={(dir) => votePost(activePost.id, dir)}
              onScoreChange={handlePostScoreChange}
              onError={setActionError}
            />

            <a
              href="#comments"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-highlight/40 hover:bg-elevated hover:text-ink"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">{formatCommentLabel(liveCommentCount)}</span>
            </a>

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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ai/35 bg-ai/10 px-3 py-1.5 text-xs font-medium text-ai transition-colors hover:border-ai/60 hover:bg-ai/20 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSummarizing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Summary</span>
            </button>
          </footer>
        </article>
      )}

      {/* Comments Section */}
      {!postError && (
        <section
          id="comments"
          className="rounded-xl border border-border bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink sm:text-base">
              <MessageSquare className="h-4 w-4 text-highlight" aria-hidden="true" />
              Discussion
              {!isCommentsLoading && (
                <span className="rounded-full bg-elevated px-2 py-0.5 text-xs font-medium text-muted">
                  {totalCommentCount}
                </span>
              )}
            </h2>

            <div
              role="group"
              aria-label="Sort comments"
              className="flex items-center gap-1 rounded-full border border-border bg-canvas p-1"
            >
              {COMMENT_SORT_OPTIONS.map(({ key, label, icon: Icon }) => {
                const isActive = commentSort === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setCommentSort(key)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      isActive ? 'bg-elevated text-highlight' : 'text-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Top-level Comment Composer */}
          {isAuthenticated ? (
            <form onSubmit={handleTopLevelComment} className="mt-4 space-y-2.5">
              <textarea
                rows={3}
                value={newCommentText}
                onChange={(event) => setNewCommentText(event.target.value)}
                placeholder="Join the discussion..."
                disabled={isSubmittingComment}
                className="w-full resize-y rounded-xl border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
              />
              {commentError && (
                <p className="flex items-center gap-1.5 text-xs text-rose-300" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                  <span>{commentError}</span>
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmittingComment || !newCommentText.trim()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmittingComment && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  Post comment
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-canvas px-4 py-3 text-sm text-muted">
              <span>Sign in to add a comment or reply to this thread.</span>
              <Link
                to="/auth"
                state={{ from: `${location.pathname}${location.search}` }}
                className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                Log in
              </Link>
            </div>
          )}

          {/* Comments List States */}
          <div className="mt-5">
            {isCommentsLoading && (
              <div className="space-y-4 animate-pulse">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded-full bg-elevated" />
                      <div className="h-3 w-24 rounded bg-elevated" />
                    </div>
                    <div className="ml-6 h-3.5 w-5/6 rounded bg-elevated" />
                    <div className="ml-6 h-3.5 w-1/2 rounded bg-elevated" />
                  </div>
                ))}
              </div>
            )}

            {!isCommentsLoading && commentsError && (
              <div className="rounded-xl border border-rose-400/30 bg-canvas p-4 text-center text-xs text-rose-300">
                <p>{commentsError}</p>
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                  className="mt-2 cursor-pointer font-medium text-highlight hover:underline"
                >
                  Retry
                </button>
              </div>
            )}

            {!isCommentsLoading && !commentsError && comments.length === 0 && (
              <p className="py-6 text-center text-sm text-muted">
                No comments yet. Be the first to share your perspective!
              </p>
            )}

            {!isCommentsLoading && !commentsError && sortedComments.length > 0 && (
              <div className="divide-y divide-border/50">
                {sortedComments.map((comment) => (
                  <CommentNode
                    key={comment.id}
                    comment={comment}
                    postId={numericPostId}
                    highlightedCommentId={highlightedCommentId}
                    onReplyAdded={handleReplyAdded}
                    onCommentUpdated={handleCommentUpdated}
                    onCommentDeleted={handleCommentDeleted}
                    onCommentScoreChange={handleCommentScoreChange}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
      <ConfirmDeleteModal
        isOpen={confirmDeletePost}
        title="Delete post?"
        message="Are you sure you want to delete this post? All comments on it will also be removed, and this action cannot be undone."
        isDeleting={isDeletingPost}
        error={deletePostError}
        onConfirm={handleDeletePost}
        onCancel={() => {
          setConfirmDeletePost(false);
          setDeletePostError(null);
        }}
      />
    </div>
  );
}

function PostDetailPage() {
  const { id } = useParams();
  return <PostDetailContent key={id} />;
}

export default PostDetailPage;
