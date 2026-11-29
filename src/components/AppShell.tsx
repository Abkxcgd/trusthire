import React, { useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  ClipboardList,
  FileCheck2,
  HelpCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { StatusIndicator } from '@/src/components/StatusIndicator';
import type { UserRole } from '@/src/types/trusthire';

export type NavTab =
  | 'dashboard'
  | 'offers'
  | 'compensation'
  | 'reports'
  | 'blacklist'
  | 'governance'
  | 'audit'
  | 'profile'
  | 'help';

export function AppShell({
  activeTab,
  onSelectTab,
  children,
}: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: React.ReactNode;
}) {
  const {
    user,
    logout,
    loginDemo,
    resetDemoData,
    getUserNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    searchRecords,
  } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!user) return null;

  const notifications = getUserNotifications();
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const searchResults = searchQuery.trim() ? searchRecords(searchQuery) : null;

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: UserRole[];
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['candidate', 'hr', 'company', 'admin'] },
    { id: 'offers', label: 'Offer Verification', icon: FileCheck2, roles: ['candidate', 'hr', 'company', 'admin'] },
    { id: 'compensation', label: 'Compensation Sharing', icon: Lock, roles: ['candidate', 'hr', 'admin'] },
    { id: 'reports', label: 'Fraud Reports', icon: ShieldAlert, roles: ['candidate', 'hr', 'company', 'admin'] },
    { id: 'blacklist', label: 'Blacklist Registry', icon: ShieldBan, roles: ['candidate', 'hr', 'company', 'admin'] },
    { id: 'governance', label: user.role === 'admin' ? 'Approvals & Orgs' : 'Company & HR Auth', icon: Building2, roles: ['hr', 'company', 'admin'] },
    { id: 'audit', label: 'Audit History', icon: ClipboardList, roles: ['candidate', 'hr', 'company', 'admin'] },
    { id: 'profile', label: 'Profile & Demo Data', icon: UserCircle2, roles: ['candidate', 'hr', 'company', 'admin'] },
    { id: 'help', label: 'Help, Privacy & Terms', icon: HelpCircle, roles: ['candidate', 'hr', 'company', 'admin'] },
  ];

  const visibleNav = navItems.filter((item) => item.roles.includes(user.role));
  const activeLabel = visibleNav.find((n) => n.id === activeTab)?.label || 'Dashboard';

  const roleLabels: Record<UserRole, string> = {
    candidate: 'Candidate',
    hr: 'HR Professional',
    company: 'Company',
    admin: 'Admin',
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#0B1F3A] text-slate-200 dark:bg-slate-900 dark:border-r dark:border-slate-800">
      <div>
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-400">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-white">
              TrustHire
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden rounded-md p-1.5 text-slate-300 hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-white/10">
          <div className="text-xs font-medium text-cyan-300">
            DEMO ROLE · {roleLabels[user.role]}
          </div>
          <div className="mt-0.5 truncate text-sm font-semibold text-white">{user.fullName}</div>
          <div className="truncate text-xs text-slate-400">{user.email}</div>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Workspace navigation">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer ${
                  isActive
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Demo Role Switcher & Reset */}
      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-cyan-300">
            Switch Demo Role
          </div>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Switch demo role">
            {(['candidate', 'hr', 'company', 'admin'] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={user.role === r}
                onClick={() => {
                  loginDemo(r);
                  onSelectTab('dashboard');
                  setMobileNavOpen(false);
                }}
                className={`rounded-md px-2 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer ${
                  user.role === r
                    ? 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'bg-white/10 text-slate-200 hover:bg-white/15 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => resetDemoData()}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Exit
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#0B1F3A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside aria-label="Primary sidebar" className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-68 max-w-[85vw] h-full">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent Clearly Labelled DEMO MODE Banner */}
        <div
          role="region"
          aria-label="Demo mode disclosure"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>
              <strong>DEMO MODE (Local Browser Simulation):</strong> All verification results,
              companies, and fraud records are simulated in{' '}
              <code className="font-mono">localStorage</code> (browser-only, not synced). No entity
              or offer is genuinely verified.
            </span>
            <span className="font-mono text-[11px]">
              Role: {roleLabels[user.role]}
            </span>
          </div>
        </div>

        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-950/95">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-700 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Open navigation menu"
                aria-expanded={mobileNavOpen}
              >
                <Menu className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2 text-sm truncate">
                <span className="text-slate-600 dark:text-slate-400 hidden sm:inline">
                  TrustHire Demo
                </span>
                <span className="text-slate-400 dark:text-slate-600 hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-semibold text-slate-900 dark:text-white truncate">
                  {activeLabel}
                </span>
              </div>
            </div>

            {/* Global Search + Notifications + Theme */}
            <div className="flex items-center gap-2.5">
              <div className="relative w-40 sm:w-64 md:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  onFocus={() => searchQuery.trim() && setSearchOpen(true)}
                  placeholder="Search demo records..."
                  className="h-9 pl-9 text-xs"
                  aria-label="Global verification record search"
                  aria-expanded={Boolean(searchOpen && searchResults)}
                />
                {searchOpen && searchResults && (
                  <div
                    role="region"
                    aria-label="Global search results"
                    className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Global Search Results
                      </span>
                      <button
                        type="button"
                        onClick={() => setSearchOpen(false)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div className="max-h-72 space-y-3 overflow-y-auto text-xs">
                      {searchResults.offers.length === 0 &&
                      searchResults.companies.length === 0 &&
                      searchResults.blacklist.length === 0 &&
                      searchResults.reports.length === 0 ? (
                        <p className="py-4 text-center text-slate-500">
                          No matching records accessible under your demo role.
                        </p>
                      ) : (
                        <>
                          {searchResults.offers.length > 0 && (
                            <div>
                              <div className="mb-1 font-medium text-slate-400">Offers</div>
                              {searchResults.offers.map((o) => (
                                <button
                                  key={o.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectTab('offers');
                                    setSearchOpen(false);
                                  }}
                                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                                >
                                  <span className="truncate font-medium">
                                    {o.offerReferenceCode} · {o.declaredEmployer}
                                  </span>
                                  <StatusIndicator status={o.status} />
                                </button>
                              ))}
                            </div>
                          )}
                          {searchResults.blacklist.length > 0 && (
                            <div>
                              <div className="mb-1 font-medium text-slate-400">Demo Blacklist</div>
                              {searchResults.blacklist.map((b) => (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectTab('blacklist');
                                    setSearchOpen(false);
                                  }}
                                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                                >
                                  <span className="truncate font-medium">{b.entityName}</span>
                                  <StatusIndicator status={b.status} />
                                </button>
                              ))}
                            </div>
                          )}
                          {searchResults.reports.length > 0 && (
                            <div>
                              <div className="mb-1 font-medium text-slate-400">Fraud Reports</div>
                              {searchResults.reports.map((r) => (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => {
                                    onSelectTab('reports');
                                    setSearchOpen(false);
                                  }}
                                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                                >
                                  <span className="truncate font-medium">
                                    {r.reportCode} · {r.targetEntityName}
                                  </span>
                                  <StatusIndicator status={r.status} />
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 relative"
                  onClick={() => setNotifOpen((p) => !p)}
                  aria-expanded={notifOpen}
                  aria-haspopup="true"
                  aria-label={
                    unreadCount > 0 ? `Open notifications (${unreadCount} unread)` : 'Open notifications'
                  }
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-700 dark:bg-cyan-500 px-1 text-[10px] font-bold text-white dark:text-slate-950 tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </Button>

                {notifOpen && (
                  <div
                    role="region"
                    aria-label="Notifications panel"
                    className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Notifications
                      </span>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="text-[11px] font-medium text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-600 dark:text-slate-400">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-lg border p-2.5 text-xs ${
                              n.isRead
                                ? 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40'
                                : 'border-cyan-200 bg-cyan-50/50 dark:border-cyan-900/50 dark:bg-cyan-950/30'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {n.title}
                              </span>
                              {!n.isRead && (
                                <button
                                  type="button"
                                  onClick={() => markNotificationRead(n.id)}
                                  className="text-[11px] font-medium text-cyan-700 dark:text-cyan-400 hover:underline shrink-0 cursor-pointer"
                                >
                                  Mark read
                                </button>
                              )}
                            </div>
                            <p className="mt-1 text-slate-700 dark:text-slate-300">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
