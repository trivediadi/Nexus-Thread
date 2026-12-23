import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Flame,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';

const FEED_LINKS = [
  { key: 'new', label: 'Home', to: '/?sort_by=new', icon: Home },
  { key: 'top', label: 'Popular', to: '/?sort_by=top', icon: TrendingUp },
  { key: 'hot', label: 'Hot', to: '/?sort_by=hot', icon: Flame },
];

function SidebarContent({ isCollapsed, onToggleCollapse, onNavigate }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isFeedRoute = location.pathname === '/';
  const currentSort = searchParams.get('sort_by') || 'new';
  const isSearchActive = location.pathname === '/search';

  return (
    <div className="flex h-full flex-col">
      {/* Navigation links */}
      <nav aria-label="Main navigation" className="flex-1 space-y-6 p-3">
        <div>
          {!isCollapsed && (
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Feeds
            </p>
          )}
          <ul className="space-y-1">
            {FEED_LINKS.map(({ key, label, to, icon: Icon }) => {
              const isActive = isFeedRoute && currentSort === key;
              return (
                <li key={key}>
                  <Link
                    to={to}
                    onClick={onNavigate}
                    title={isCollapsed ? label : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isCollapsed ? 'justify-center px-0' : ''
                    } ${
                      isActive
                        ? 'border border-border bg-elevated text-highlight'
                        : 'border border-transparent text-ink/85 hover:bg-elevated/70 hover:text-ink'
                    }`}
                  >
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-highlight' : 'text-muted'}`}
                      aria-hidden="true"
                    />
                    {!isCollapsed && <span className="truncate">{label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-border pt-5">
          {!isCollapsed && (
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Explore
            </p>
          )}
          <Link
            to="/search"
            onClick={onNavigate}
            title={isCollapsed ? 'AI Search' : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isCollapsed ? 'justify-center px-0' : ''
            } ${
              isSearchActive
                ? 'border border-ai/40 bg-ai/15 text-ai'
                : 'border border-transparent text-ink/85 hover:bg-elevated/70 hover:text-ai'
            }`}
          >
            <Sparkles
              className={`h-4.5 w-4.5 shrink-0 ${isSearchActive ? 'text-ai' : 'text-ai/85'}`}
              aria-hidden="true"
            />
            {!isCollapsed && <span className="truncate">AI Search</span>}
          </Link>
        </div>
      </nav>

      {/* Desktop collapse button */}
      {onToggleCollapse && (
        <div className="hidden border-t border-border p-3 lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-muted transition-colors hover:bg-elevated hover:text-ink ${
              isCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Collapse</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function Sidebar({ isCollapsed, onToggleCollapse, isMobileOpen, onCloseMobile }) {
  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 border-r border-border bg-surface transition-[width] duration-200 lg:flex lg:flex-col ${
          isCollapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        <SidebarContent isCollapsed={isCollapsed} onToggleCollapse={onToggleCollapse} />
      </aside>

      {/* Mobile / tablet slide-over drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-canvas/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative flex h-full w-64 max-w-[80vw] flex-col border-r border-border bg-surface shadow-2xl shadow-black/60">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="text-sm font-semibold text-ink">Navigation</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarContent isCollapsed={false} onNavigate={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}

export default Sidebar;
