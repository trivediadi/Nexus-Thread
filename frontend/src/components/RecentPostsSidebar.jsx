import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowBigUp, Clock, MessageSquare, Trash2 } from 'lucide-react';

const RECENT_POSTS_KEY = 'nexus_recent_posts';
const RECENT_POSTS_EVENT = 'nexus:recent-posts-updated';
const MAX_RECENT_POSTS = 5;

function readRecentPosts() {
  try {
    const raw = localStorage.getItem(RECENT_POSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT_POSTS) : [];
  } catch {
    return [];
  }
}

function writeRecentPosts(items) {
  try {
    localStorage.setItem(RECENT_POSTS_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent(RECENT_POSTS_EVENT));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function recordRecentPost(post) {
  if (!post || post.id === undefined || post.id === null) return;

  const entry = {
    id: post.id,
    title: post.title || `Post #${post.id}`,
    score: typeof post.score === 'number' ? post.score : 0,
    authorUsername: post.author?.username || `user-${post.user_id}`,
    commentCount: typeof post.comment_count === 'number' ? post.comment_count : null,
    viewedAt: new Date().toISOString(),
  };

  const existing = readRecentPosts().filter((item) => item.id !== entry.id);
  writeRecentPosts([entry, ...existing].slice(0, MAX_RECENT_POSTS));
}

// eslint-disable-next-line react-refresh/only-export-components
export function removeRecentPost(postId) {
  const existing = readRecentPosts();
  const next = existing.filter((item) => item.id !== postId);
  if (next.length !== existing.length) {
    writeRecentPosts(next);
  }
}

// eslint-disable-next-line react-refresh/only-export-components
export function clearRecentPosts() {
  try {
    localStorage.removeItem(RECENT_POSTS_KEY);
    window.dispatchEvent(new CustomEvent(RECENT_POSTS_EVENT));
  } catch {
    // Ignore storage failures
  }
}

function RecentPostsSidebar() {
  const [recentPosts, setRecentPosts] = useState(() => readRecentPosts());

  useEffect(() => {
    const syncPosts = () => {
      setRecentPosts(readRecentPosts());
    };

    const handleStorage = (event) => {
      if (event.key === RECENT_POSTS_KEY || event.key === null) {
        syncPosts();
      }
    };

    window.addEventListener(RECENT_POSTS_EVENT, syncPosts);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(RECENT_POSTS_EVENT, syncPosts);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return (
    <aside className="hidden w-72 shrink-0 xl:block" aria-label="Recent posts">
      <div className="sticky top-22 rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-highlight" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-ink">Recent Posts</h2>
          </div>

          {recentPosts.length > 0 && (
            <button
              type="button"
              onClick={clearRecentPosts}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-muted transition-colors hover:bg-elevated hover:text-rose-400"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        {recentPosts.length === 0 ? (
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Posts you open will appear here for quick access.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border/60">
            {recentPosts.map((item) => (
              <li key={item.id} className="py-2.5 first:pt-2 last:pb-0">
                <Link
                  to={`/posts/${item.id}`}
                  className="group block rounded-lg focus:outline-none focus:ring-2 focus:ring-highlight/30"
                >
                  <p className="line-clamp-2 text-xs font-medium leading-snug text-ink/90 transition-colors group-hover:text-highlight">
                    {item.title}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2.5 text-[11px] text-muted">
                    <span className="truncate">@{item.authorUsername}</span>
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      <ArrowBigUp className="h-3.5 w-3.5 text-highlight/80" aria-hidden="true" />
                      {item.score}
                    </span>
                    {item.commentCount !== null && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <MessageSquare className="h-3 w-3" aria-hidden="true" />
                        {item.commentCount}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

export default RecentPostsSidebar;
