import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowBigDown,
  ArrowBigUp,
  Calendar,
  FileText,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  Pencil,
  RefreshCw,
  Settings,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserX,
} from 'lucide-react';
import { getPublicProfile } from '../api/auth';
import { getMyVotes, getPosts } from '../api/posts';
import { deleteComment, getUserComments, updateComment } from '../api/comments';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';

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

function ProfileCommentItem({ comment, isOwnProfile, onUpdated, onDeleted }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.content);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const relativeTime = formatRelativeTime(comment.created_at);
  const wasEdited =
    comment.updated_at &&
    comment.created_at &&
    new Date(comment.updated_at).getTime() - new Date(comment.created_at).getTime() > 2000;

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    const trimmed = editText.trim();
    if (!trimmed) {
      setActionError('Comment cannot be empty.');
      return;
    }

    setIsSaving(true);
    setActionError(null);
    try {
      const updated = await updateComment(comment.post_id, comment.id, { content: trimmed });
      setIsEditing(false);
      onUpdated({
        ...comment,
        content: updated.content,
        updated_at: updated.updated_at,
        score: updated.score ?? comment.score,
      });
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to update comment.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setActionError(null);
    try {
      await deleteComment(comment.post_id, comment.id);
      onDeleted(comment.id);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to delete comment.'));
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <article className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-highlight/30">
      {/* Meta row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link
            to={`/posts/${comment.post_id}?comment=${comment.id}`}
            className="max-w-full truncate font-medium text-muted transition-colors hover:text-highlight"
            title={comment.post?.title}
          >
            in: <span className="text-ink/85 hover:text-highlight">{comment.post?.title || `Post #${comment.post_id}`}</span>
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
        </div>

        {isOwnProfile && !isEditing && !confirmDelete && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setEditText(comment.content);
                setActionError(null);
                setIsEditing(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setConfirmDelete(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-rose-400"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        )}

        {isOwnProfile && !isEditing && confirmDelete && (
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/10 px-2.5 py-0.5 text-xs">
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

      {/* Body or inline edit form */}
      {isEditing ? (
        <form onSubmit={handleEditSubmit} className="mt-3 space-y-2">
          <textarea
            rows={3}
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            disabled={isSaving}
            className="w-full resize-y rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20 disabled:opacity-60"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isSaving || !editText.trim()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setEditText(comment.content);
                setActionError(null);
              }}
              disabled={isSaving}
              className="cursor-pointer rounded-full border border-border px-3.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/95">
          {comment.content}
        </p>
      )}

      {actionError && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-300" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{actionError}</span>
        </p>
      )}

      {/* Compact footer with score & context link */}
      <footer className="mt-2.5 flex items-center gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1 tabular-nums">
          {comment.score < 0 ? (
            <ArrowBigDown className="h-4 w-4 text-rose-400" aria-hidden="true" />
          ) : (
            <ArrowBigUp className="h-4 w-4 text-highlight/85" aria-hidden="true" />
          )}
          <span className="font-medium text-ink/90">{comment.score}</span>
        </span>
        <Link
          to={`/posts/${comment.post_id}?comment=${comment.id}`}
          className="text-xs font-medium text-highlight hover:underline"
        >
          View in thread
        </Link>
      </footer>
    </article>
  );
}

function ProfileContent() {
  const { userId } = useParams();
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const isOwnProfile = Boolean(isAuthenticated && String(user?.id) === String(userId));

  const [activeTab, setActiveTab] = useState('posts');
  const [voteFilter, setVoteFilter] = useState('up');
  const [voteNotice, setVoteNotice] = useState(null);
  const noticeTimerRef = useRef(null);

  const [profileRetry, setProfileRetry] = useState(0);
  const [profileState, setProfileState] = useState({
    key: null,
    profile: null,
    notFound: false,
    error: null,
  });

  const [postsRetry, setPostsRetry] = useState(0);
  const [postsState, setPostsState] = useState({
    key: null,
    posts: [],
    error: null,
  });

  const [commentsRetry, setCommentsRetry] = useState(0);
  const [commentsState, setCommentsState] = useState({
    key: null,
    comments: [],
    error: null,
  });

  const [votesRetry, setVotesRetry] = useState(0);
  const [votesState, setVotesState] = useState({
    key: null,
    posts: [],
    error: null,
  });

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // Derive visible tabs (Votes tab is private / owner-only)
  const visibleTabs = [
    { key: 'posts', label: 'Posts', icon: FileText },
    { key: 'comments', label: 'Comments', icon: MessageSquare },
    ...(isOwnProfile ? [{ key: 'votes', label: 'Votes', icon: ThumbsUp }] : []),
  ];

  // Fallback safely if ownership changes (e.g. user logs out while viewing Votes tab)
  const effectiveTab = !isOwnProfile && activeTab === 'votes' ? 'posts' : activeTab;

  // Fetch public profile header for non-owner profiles
  const profileKey = `${userId}:${profileRetry}`;
  const isProfileLoading = !isOwnProfile && !isAuthLoading && profileState.key !== profileKey;
  const profileNotFound = !isOwnProfile && profileState.key === profileKey && profileState.notFound;
  const profileError = !isOwnProfile && profileState.key === profileKey ? profileState.error : null;

  useEffect(() => {
    if (isAuthLoading || isOwnProfile) return;
    let isCancelled = false;

    const loadPublicProfile = async () => {
      try {
        const data = await getPublicProfile(userId);
        if (!isCancelled) {
          setProfileState({
            key: profileKey,
            profile: data,
            notFound: false,
            error: null,
          });
        }
      } catch (err) {
        if (isCancelled) return;
        const isNotFound = err?.response?.status === 404;
        setProfileState({
          key: profileKey,
          profile: null,
          notFound: isNotFound,
          error: isNotFound ? null : getApiErrorMessage(err, 'Failed to load user profile.'),
        });
      }
    };

    loadPublicProfile();
    return () => {
      isCancelled = true;
    };
  }, [userId, profileKey, isOwnProfile, isAuthLoading]);

  // Fetch user's public posts
  const postsKey = `${userId}:${postsRetry}`;
  const isPostsLoading = postsState.key !== postsKey;
  const posts = isPostsLoading ? [] : postsState.posts;
  const postsError = isPostsLoading ? null : postsState.error;

  useEffect(() => {
    let isCancelled = false;

    const loadUserPosts = async () => {
      try {
        const data = await getPosts({ user_id: userId, sort_by: 'new', limit: 50 });
        if (!isCancelled) {
          setPostsState({
            key: postsKey,
            posts: Array.isArray(data) ? data : [],
            error: null,
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setPostsState({
            key: postsKey,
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
  }, [userId, postsKey]);

  // Fetch user's public comments when Comments tab is active
  const commentsKey = `${userId}:${commentsRetry}`;
  const isCommentsLoading = effectiveTab === 'comments' && commentsState.key !== commentsKey;
  const comments = commentsState.key === commentsKey ? commentsState.comments : [];
  const commentsError = commentsState.key === commentsKey ? commentsState.error : null;

  useEffect(() => {
    if (effectiveTab !== 'comments') return;
    let isCancelled = false;

    const loadUserComments = async () => {
      try {
        const data = await getUserComments(userId, { skip: 0, limit: 20 });
        if (!isCancelled) {
          setCommentsState({
            key: commentsKey,
            comments: Array.isArray(data) ? data : [],
            error: null,
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setCommentsState({
            key: commentsKey,
            comments: [],
            error: getApiErrorMessage(err, 'Failed to load comments.'),
          });
        }
      }
    };

    loadUserComments();
    return () => {
      isCancelled = true;
    };
  }, [userId, effectiveTab, commentsKey]);

  // Fetch owner's private voted posts (strictly guarded to prevent 401 calls!)
  const votesKey = `${voteFilter}:${votesRetry}`;
  const isVotesLoading = isOwnProfile && effectiveTab === 'votes' && votesState.key !== votesKey;
  const votedPosts = votesState.key === votesKey ? votesState.posts : [];
  const votesError = votesState.key === votesKey ? votesState.error : null;

  useEffect(() => {
    if (!isOwnProfile || activeTab !== 'votes') return;
    let isCancelled = false;

    const loadMyVotes = async () => {
      try {
        const data = await getMyVotes({ direction: voteFilter, skip: 0, limit: 20 });
        if (!isCancelled) {
          setVotesState({
            key: votesKey,
            posts: Array.isArray(data) ? data : [],
            error: null,
          });
        }
      } catch (err) {
        if (!isCancelled) {
          setVotesState({
            key: votesKey,
            posts: [],
            error: getApiErrorMessage(err, 'Failed to load voted posts.'),
          });
        }
      }
    };

    loadMyVotes();
    return () => {
      isCancelled = true;
    };
  }, [isOwnProfile, activeTab, voteFilter, votesKey]);

  const showVoteNotice = (message) => {
    setVoteNotice(message);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setVoteNotice(null), 2600);
  };

  const handlePostScoreChange = (postId, newScore) => {
    setPostsState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post.id === postId ? { ...post, score: newScore } : post
      ),
    }));
  };

  const handleVoteTabScoreChange = (postId, newScore, nextDir) => {
    const requiredDir = voteFilter === 'up' ? 1 : -1;
    if (nextDir === 0 || nextDir !== requiredDir) {
      setVotesState((prev) => ({
        ...prev,
        posts: prev.posts.filter((post) => post.id !== postId),
      }));
      if (nextDir === 0) {
        showVoteNotice('Vote removed');
      } else {
        showVoteNotice(nextDir === 1 ? 'Moved to Upvoted' : 'Moved to Downvoted');
      }
    } else {
      setVotesState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) =>
          post.id === postId ? { ...post, score: newScore, user_vote: nextDir } : post
        ),
      }));
    }

    // Keep Posts list score synced if already loaded
    handlePostScoreChange(postId, newScore);
  };

  const handlePostUpdated = (updatedPost) => {
    setPostsState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post.id === updatedPost.id ? updatedPost : post
      ),
    }));
    setVotesState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post.id === updatedPost.id ? { ...updatedPost, user_vote: post.user_vote } : post
      ),
    }));
  };

  const handlePostDeleted = (postId) => {
    setPostsState((prev) => ({
      ...prev,
      posts: prev.posts.filter((post) => post.id !== postId),
    }));
    setVotesState((prev) => ({
      ...prev,
      posts: prev.posts.filter((post) => post.id !== postId),
    }));
  };

  const handleCommentUpdated = (updatedComment) => {
    setCommentsState((prev) => ({
      ...prev,
      comments: prev.comments.map((item) =>
        item.id === updatedComment.id ? updatedComment : item
      ),
    }));
  };

  const handleCommentDeleted = (commentId) => {
    setCommentsState((prev) => ({
      ...prev,
      comments: prev.comments.filter((item) => item.id !== commentId),
    }));
  };

  // User not found (404 from GET /user/{user_id})
  if (profileNotFound) {
    return (
      <section className="rounded-xl border border-border bg-surface p-10 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-elevated text-rose-400">
          <UserX className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-3 text-lg font-semibold text-ink">User not found</h1>
        <p className="mt-1 text-sm text-muted">
          We could not find an account with ID #{userId}.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center justify-center rounded-full bg-accent px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Back to feed
        </Link>
      </section>
    );
  }

  // Derive header display data (email is only ever shown for own profile)
  const profileUser = isOwnProfile
    ? user
    : profileState.key === profileKey
      ? profileState.profile
      : posts[0]?.author || null;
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
        {isProfileLoading && !profileUser ? (
          <div className="flex animate-pulse items-center gap-4">
            <div className="h-16 w-16 shrink-0 rounded-2xl bg-elevated" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-40 rounded bg-elevated" />
              <div className="h-3.5 w-24 rounded bg-elevated" />
              <div className="h-3 w-48 rounded bg-elevated" />
            </div>
          </div>
        ) : profileError && !profileUser ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-rose-300">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{profileError}</span>
            </div>
            <button
              type="button"
              onClick={() => setProfileRetry((count) => count + 1)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-elevated"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : (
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
                {isOwnProfile && user?.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {user.email}
                  </span>
                )}
                {joinedDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Joined {joinedDate}
                  </span>
                )}
                {!isPostsLoading && !postsError && (
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-highlight" aria-hidden="true" />
                    <span className="font-medium text-ink">{posts.length}</span>{' '}
                    {posts.length === 1 ? 'post' : 'posts'}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Profile Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1.5">
        {visibleTabs.map(({ key, label, icon: Icon }) => {
          const isActive = effectiveTab === key;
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
      {effectiveTab === 'posts' && (
        <div className="space-y-3">
          {isPostsLoading && (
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

          {!isPostsLoading && postsError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-surface p-6 text-center"
            >
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-semibold text-ink">Unable to load posts</h2>
              <p className="mt-1 text-xs text-muted">{postsError}</p>
              <button
                type="button"
                onClick={() => setPostsRetry((count) => count + 1)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {!isPostsLoading && !postsError && posts.length === 0 && (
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

          {!isPostsLoading && !postsError && posts.length > 0 && (
            <div className="space-y-3">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onScoreChange={handlePostScoreChange}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostDeleted}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Comments Tab Content (public) */}
      {effectiveTab === 'comments' && (
        <div className="space-y-3">
          {isCommentsLoading && (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map((item) => (
                <div key={item} className="rounded-xl border border-border bg-surface p-4">
                  <div className="h-3 w-1/2 rounded bg-elevated" />
                  <div className="mt-2.5 h-3.5 w-full rounded bg-elevated" />
                  <div className="mt-1.5 h-3.5 w-2/3 rounded bg-elevated" />
                </div>
              ))}
            </div>
          )}

          {!isCommentsLoading && commentsError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-surface p-6 text-center"
            >
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-semibold text-ink">Unable to load comments</h2>
              <p className="mt-1 text-xs text-muted">{commentsError}</p>
              <button
                type="button"
                onClick={() => setCommentsRetry((count) => count + 1)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {!isCommentsLoading && !commentsError && comments.length === 0 && (
            <div className="rounded-xl border border-border bg-surface p-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-elevated text-highlight">
                <MessageSquare className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-base font-semibold text-ink">No comments yet</h2>
              <p className="mt-1 text-sm text-muted">
                {isOwnProfile
                  ? 'You have not replied to any discussions yet.'
                  : 'This user has not replied to any discussions yet.'}
              </p>
            </div>
          )}

          {!isCommentsLoading && !commentsError && comments.length > 0 && (
            <div className="space-y-2.5">
              {comments.map((comment) => (
                <ProfileCommentItem
                  key={comment.id}
                  comment={comment}
                  isOwnProfile={isOwnProfile}
                  onUpdated={handleCommentUpdated}
                  onDeleted={handleCommentDeleted}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Votes Tab Content (private, owner-only) */}
      {isOwnProfile && effectiveTab === 'votes' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Filter voted posts"
              className="inline-flex items-center rounded-full border border-border bg-surface p-1"
            >
              {[
                { key: 'up', label: 'Upvoted', icon: ThumbsUp },
                { key: 'down', label: 'Downvoted', icon: ThumbsDown },
              ].map(({ key, label, icon: Icon }) => {
                const isActive = voteFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setVoteFilter(key)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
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

            {voteNotice && (
              <span
                role="status"
                aria-live="polite"
                className="rounded-full border border-highlight/30 bg-highlight/10 px-3 py-1 text-xs font-medium text-highlight"
              >
                {voteNotice}
              </span>
            )}
          </div>

          {isVotesLoading && (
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

          {!isVotesLoading && votesError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-surface p-6 text-center"
            >
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/15 text-rose-400">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-sm font-semibold text-ink">Unable to load votes</h2>
              <p className="mt-1 text-xs text-muted">{votesError}</p>
              <button
                type="button"
                onClick={() => setVotesRetry((count) => count + 1)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {!isVotesLoading && !votesError && votedPosts.length === 0 && (
            <div className="rounded-xl border border-border bg-surface p-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-elevated text-highlight">
                {voteFilter === 'up' ? (
                  <ThumbsUp className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <ThumbsDown className="h-6 w-6" aria-hidden="true" />
                )}
              </span>
              <h2 className="mt-3 text-base font-semibold text-ink">
                No {voteFilter === 'up' ? 'upvoted' : 'downvoted'} posts yet
              </h2>
              <p className="mt-1 text-sm text-muted">
                Posts you {voteFilter === 'up' ? 'upvote' : 'downvote'} will appear privately here.
              </p>
            </div>
          )}

          {!isVotesLoading && !votesError && votedPosts.length > 0 && (
            <div className="space-y-3">
              {votedPosts.map((post) => (
                <PostCard
                  key={`${post.id}-${post.user_vote}`}
                  post={post}
                  initialUserVote={post.user_vote}
                  onScoreChange={handleVoteTabScoreChange}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostDeleted}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProfilePage() {
  const { userId } = useParams();
  return <ProfileContent key={userId} />;
}

export default ProfilePage;
