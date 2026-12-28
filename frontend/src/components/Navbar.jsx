import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  User,
  Waypoints,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function SearchBar({ initialQuery, onSubmitQuery }) {
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onSubmitQuery(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative flex w-full max-w-xl items-center"
      role="search"
    >
      <Sparkles
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-ai"
        aria-hidden="true"
      />
      <input
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Ask Nexus AI or search posts..."
        aria-label="Ask Nexus AI or search posts"
        className="w-full rounded-full border border-border bg-canvas py-2 pl-10 pr-16 text-sm text-ink placeholder:text-muted transition-colors focus:border-highlight focus:outline-none focus:ring-2 focus:ring-highlight/20"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery('')}
          aria-label="Clear search"
          className="absolute right-10 rounded-full p-1 text-muted transition-colors hover:bg-elevated hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        type="submit"
        aria-label="Submit search"
        className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-highlight"
      >
        <Search className="h-4 w-4" />
      </button>
    </form>
  );
}

function Navbar({ onToggleMobileMenu, onCreateClick }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const urlQuery = location.pathname === '/search' ? searchParams.get('q') || '' : '';

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleSearchSubmit = (trimmedQuery) => {
    navigate(`/search?q=${encodeURIComponent(trimmedQuery)}`);
  };

  const handleCreate = () => {
    if (!isAuthenticated) {
      navigate('/auth', { state: { from: location.pathname } });
      return;
    }
    if (onCreateClick) {
      onCreateClick();
    }
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    logout();
    navigate('/');
  };

  const displayName = user?.name?.trim() || user?.username || '';
  const initial = displayName.charAt(0).toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-full w-full items-center justify-between gap-3 px-3 sm:px-5">
        {/* Left: Mobile drawer trigger + Nexus Thread logo */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-muted transition-colors hover:border-border hover:bg-elevated hover:text-ink lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg py-1 pr-1 focus:outline-none focus:ring-2 focus:ring-highlight/30"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-highlight text-white shadow-sm shadow-accent/30">
              <Waypoints className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="hidden text-base font-semibold tracking-tight sm:inline">
              <span className="text-ink">Nexus</span>{' '}
              <span className="text-highlight">Thread</span>
            </span>
          </Link>
        </div>

        {/* Center: Pill AI Search Bar */}
        <div className="flex flex-1 justify-center px-1 sm:px-4">
          <SearchBar
            key={`${location.pathname}:${urlQuery}`}
            initialQuery={urlQuery}
            onSubmitQuery={handleSearchSubmit}
          />
        </div>

        {/* Right: Create button + Auth / Profile dropdown */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-highlight/40 sm:px-4"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Create</span>
          </button>

          {isLoading ? (
            <div
              className="h-9 w-9 animate-pulse rounded-full border border-border bg-elevated sm:w-28"
              aria-label="Loading account"
            />
          ) : isAuthenticated ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-expanded={isMenuOpen}
                aria-haspopup="menu"
                className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-canvas py-1 pl-1 pr-2 text-sm text-ink transition-colors hover:border-highlight/50 hover:bg-elevated focus:outline-none focus:ring-2 focus:ring-highlight/30 sm:pr-3"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent/25 text-xs font-semibold text-highlight ring-1 ring-highlight/30">
                  {initial}
                </span>
                <span className="hidden max-w-[110px] truncate font-medium sm:inline">
                  {user.username}
                </span>
                <ChevronDown
                  className={`hidden h-3.5 w-3.5 text-muted transition-transform sm:inline ${
                    isMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-surface shadow-xl shadow-black/40"
                >
                  <div className="border-b border-border px-4 py-3">
                    <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                    <p className="truncate text-xs text-muted">@{user.username}</p>
                  </div>

                  <div className="p-1.5">
                    <Link
                      to={`/user/${user.id}`}
                      role="menuitem"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-elevated hover:text-highlight"
                    >
                      <User className="h-4 w-4 text-muted" aria-hidden="true" />
                      Profile
                    </Link>

                    <Link
                      to="/settings"
                      role="menuitem"
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-elevated hover:text-highlight"
                    >
                      <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
                      Settings
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-elevated hover:text-red-400"
                    >
                      <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-canvas px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-highlight/60 hover:bg-elevated hover:text-highlight sm:px-4"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Log in</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
