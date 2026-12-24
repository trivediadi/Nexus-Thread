import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Flame,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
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

  return (
    <div className="flex h-full flex-col">
      {/* Top row: Feeds label + subtle desktop collapse toggle */}
      <nav aria-label="Main navigation" className="flex-1 p-3">
        <div
          className={`mb-2 flex items-center ${
            isCollapsed ? 'justify-center' : 'justify-between pl-3 pr-1'
          }`}
        >
          {!isCollapsed && (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Feeds
            </p>
          )}

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink lg:inline-flex"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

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
      </nav>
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
