import { useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { Clock, Sparkles, User } from 'lucide-react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import CreatePostModal from './components/CreatePostModal';
import FeedPage from './pages/FeedPage';
import PostDetailPage from './pages/PostDetailPage';
import AuthPage from './pages/AuthPage';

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
          GET /search/ai?query={query}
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
      description={`Placeholder for ProfilePage wired to GET /posts/?user_id=${userId}.`}
    />
  );
}

function App() {
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const handlePostCreated = (createdPost) => {
    setIsCreateOpen(false);
    if (createdPost?.id) {
      navigate(`/posts/${createdPost.id}`, { state: { post: createdPost } });
    } else {
      navigate('/');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar
        onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
        onCreateClick={() => setIsCreateOpen(true)}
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
            <Routes>
              <Route path="/" element={<FeedPage />} />
              <Route path="/posts/:id" element={<PostDetailPage />} />
              <Route path="/search" element={<SearchAiPlaceholder />} />
              <Route path="/user/:userId" element={<ProfilePlaceholder />} />
              <Route path="/auth" element={<AuthPage />} />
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

      <CreatePostModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onPostCreated={handlePostCreated}
      />
    </div>
  );
}

export default App;
