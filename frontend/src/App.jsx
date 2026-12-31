import { useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import RecentPostsSidebar from './components/RecentPostsSidebar';
import CreatePostModal from './components/CreatePostModal';
import FeedPage from './pages/FeedPage';
import PostDetailPage from './pages/PostDetailPage';
import SearchAiPage from './pages/SearchAiPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import AuthPage from './pages/AuthPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import { useAuth } from './context/AuthContext';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="animate-pulse rounded-xl border border-border bg-surface p-6">
        <div className="h-6 w-32 rounded bg-elevated" />
        <div className="mt-4 h-4 w-2/3 rounded bg-elevated" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/auth"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children;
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
              <Route path="/search" element={<SearchAiPage />} />
              <Route path="/user/:userId" element={<ProfilePage />} />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute>
                    <Navigate to="/settings/account" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings/:tab"
                element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Right Sidebar (Desktop Only) */}
          <RecentPostsSidebar />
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
