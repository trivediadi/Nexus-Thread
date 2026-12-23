import { useState } from 'react';
import {
  Link,
  Navigate,
  Route,
  Routes,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { Clock, FileText, Lock, MessageSquare, Sparkles, User, X } from 'lucide-react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

function PlaceholderCard({ icon: Icon, title, description, accent = 'text-highlight', children }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-elevated">
          <Icon className={`h-5 w-5 ${accent}`} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-muted">{description}</p>
          {children && <div className="mt-4">{children}</div>}
        </div>
      </div>
    </section>
  );
}

function FeedPlaceholder() {
  const [searchParams] = useSearchParams();
  const sortBy = searchParams.get('sort_by') || 'new';
  const labels = {
    new: 'Home (Latest)',
    top: 'Popular (Top Rated)',
    hot: 'Hot Discussions',
  };

  return (
    <PlaceholderCard
      icon={FileText}
      title={labels[sortBy] || 'Feed'}
      description={`Placeholder for FeedPage wired to GET /posts?sort_by=${sortBy}.`}
    >
      <p className="text-xs text-muted">
        Feed cards, voting, and inline{' '}
        <span className="font-medium text-ai">TL;DR</span> summarization arrive in the next
        phase.
      </p>
    </PlaceholderCard>
  );
}

function PostDetailPlaceholder() {
  const { id } = useParams();
  return (
    <PlaceholderCard
      icon={MessageSquare}
      title={`Post #${id}`}
      description="Placeholder for PostDetailPage with full post view and nested CommentNode tree."
    >
      <Link to="/" className="text-sm font-medium text-highlight hover:underline">
        Back to feed
      </Link>
    </PlaceholderCard>
  );
}

function SearchAiPlaceholder() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  return (
    <PlaceholderCard
      icon={Sparkles}
      accent="text-ai"
      title="Nexus AI Search"
      description={
        query
          ? `Placeholder for semantic vector search results for "${query}".`
          : 'Enter a question in the top search bar to query community posts or web grounding.'
      }
    >
      {query && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ai/30 bg-ai/15 px-3 py-1 text-xs font-medium text-ai">
          GET /search/ai?q={query}
        </span>
      )}
    </PlaceholderCard>
  );
}

function ProfilePlaceholder() {
  const { userId } = useParams();
  return (
    <PlaceholderCard
      icon={User}
      title={`User Profile #${userId}`}
      description={`Placeholder for ProfilePage wired to GET /posts?user_id=${userId}.`}
    />
  );
}

function AuthPlaceholder() {
  return (
    <div className="mx-auto max-w-md py-6">
      <PlaceholderCard
        icon={Lock}
        title="Sign in to Nexus Thread"
        description="Placeholder for AuthPage (Login & Register tabs backed by AuthContext)."
      />
    </div>
  );
}

function App() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showCreateNotice, setShowCreateNotice] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
        onCreateClick={() => setShowCreateNotice(true)}
      />

      <div className="flex flex-1">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        {/* Center content + Desktop right sidebar */}
        <div className="flex min-w-0 flex-1 justify-center gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <main className="w-full min-w-0 max-w-3xl space-y-4">
            {showCreateNotice && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-ink">
                <span>Post composer modal will be added in the next phase.</span>
                <button
                  type="button"
                  onClick={() => setShowCreateNotice(false)}
                  aria-label="Dismiss notice"
                  className="rounded-lg p-1 text-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <Routes>
              <Route path="/" element={<FeedPlaceholder />} />
              <Route path="/posts/:id" element={<PostDetailPlaceholder />} />
              <Route path="/search" element={<SearchAiPlaceholder />} />
              <Route path="/user/:userId" element={<ProfilePlaceholder />} />
              <Route path="/auth" element={<AuthPlaceholder />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Right Sidebar (Desktop Only) */}
          <aside className="hidden w-72 shrink-0 xl:block" aria-label="Recent posts">
            <div className="sticky top-22 rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-highlight" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-ink">Recent Posts</h2>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Recently viewed posts will appear here with a Clear button backed by{' '}
                <code className="rounded bg-elevated px-1 py-0.5 text-ink/90">localStorage</code>.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default App;
