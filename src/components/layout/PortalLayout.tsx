import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LogOut,
  type LucideIcon,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { DepartmentId, UserRole } from '../../types';
import { formatDateTime } from '../../utils/formatters';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  badge?: number;
}

interface PortalLayoutProps {
  role: UserRole;
  portalTitle: string;
  portalSubtitle: string;
  navItems: NavItem[];
  profileName: string;
  profileMeta: string;
  profileInitials: string;
  notificationsPath: string;
  profilePath: string;
  children: React.ReactNode;
}

const ROLE_META: Record<UserRole, { label: string; route: string; icon: LucideIcon }> = {
  student: { label: 'Student Portal', route: '/student', icon: GraduationCap },
  admin: { label: 'Admin Portal', route: '/admin', icon: ShieldCheck },
  staff: { label: 'Staff Portal', route: '/staff', icon: Wrench },
};

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  role,
  portalTitle,
  portalSubtitle,
  navItems,
  profileName,
  profileMeta,
  profileInitials,
  notificationsPath,
  profilePath,
  children,
}) => {
  const {
    notifications,
    departments,
    activeDepartmentId,
    setActiveDepartmentId,
    switchRole,
    signOut,
    theme,
    toggleTheme,
    globalSearch,
    setGlobalSearch,
    markNotificationRead,
  } = useApp();

  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const roleNotifications = notifications.filter((n) => {
    if (n.targetRole !== role) return false;
    if (role === 'staff' && n.targetDepartmentId && n.targetDepartmentId !== activeDepartmentId) {
      return false;
    }
    return true;
  });

  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const handleRoleSwitch = (nextRole: UserRole) => {
    switchRole(nextRole);
    setGlobalSearch('');
    navigate(ROLE_META[nextRole].route);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 text-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-500 text-white shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">Campus Care</p>
              <p className="truncate text-[11px] font-medium text-teal-300">{portalTitle}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Portal subtitle */}
      {!collapsed && (
        <div className="border-b border-white/10 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {portalSubtitle}
          </p>
          {role === 'staff' && (
            <div className="mt-2">
              <label className="block text-[11px] text-slate-300 mb-1">Active Department</label>
              <select
                value={activeDepartmentId}
                onChange={(e) => setActiveDepartmentId(e.target.value as DepartmentId)}
                className="w-full rounded-lg border border-white/15 bg-navy-800 px-2.5 py-1.5 text-xs font-medium text-white focus:border-teal-400 focus:outline-none"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Navigation links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === `/${role}`}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center px-2' : ''}`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
              {!collapsed && item.badge !== undefined && item.badge > 0 && (
                <span className="rounded-full bg-teal-400/20 px-2 py-0.5 text-xs font-semibold text-teal-200">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer user card */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            navigate(profilePath);
            setMobileOpen(false);
          }}
          className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-white/10 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-xs font-bold text-teal-200 ring-1 ring-teal-400/40">
            {profileInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{profileName}</p>
              <p className="truncate text-xs text-slate-400">{profileMeta}</p>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 shrink-0">{SidebarContent}</aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative hidden w-full max-w-md sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search complaints by ID, title, building..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-800"
              />
            </div>
          </div>

          {/* Right controls: Demo Role Switcher + Theme Toggle + Notifications + Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Demo Role Switcher */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              <span className="hidden items-center gap-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 xl:inline-flex dark:text-slate-400">
                <Users className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                Demo Role:
              </span>
              {(Object.keys(ROLE_META) as UserRole[]).map((r) => {
                const MetaIcon = ROLE_META[r].icon;
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleSwitch(r)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-navy-900 text-white shadow-xs dark:bg-teal-600'
                        : 'text-slate-600 hover:bg-white hover:text-navy-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                    }`}
                    title={`Switch to ${ROLE_META[r].label}`}
                  >
                    <MetaIcon className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">{ROLE_META[r].label.replace(' Portal', '')}</span>
                  </button>
                );
              })}
            </div>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-navy-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden xl:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-navy-700" />
                  <span className="hidden xl:inline">Dark</span>
                </>
              )}
            </button>

            {/* Notifications bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifDropdownOpen((o) => !o)}
                className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 hover:text-navy-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifDropdownOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                      <span className="text-sm font-semibold text-navy-900 dark:text-slate-100">
                        Notifications ({unreadCount} unread)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifDropdownOpen(false);
                          navigate(notificationsPath);
                        }}
                        className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                      >
                        View all
                      </button>
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {roleNotifications.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifDropdownOpen(false);
                            navigate(notificationsPath);
                          }}
                          className={`block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${
                            !n.read ? 'bg-teal-50/40 dark:bg-teal-950/30' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-navy-900 dark:text-slate-100">{n.title}</span>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-teal-600" />}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </button>
                      ))}
                      {roleNotifications.length === 0 && (
                        <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                          No notifications yet.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile avatar */}
            <button
              type="button"
              onClick={() => navigate(profilePath)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white dark:bg-teal-600">
                {profileInitials}
              </div>
              <span className="hidden text-xs font-semibold text-navy-900 sm:inline dark:text-slate-100">
                {profileName}
              </span>
            </button>

            {/* Sign Out */}
            <button
              type="button"
              onClick={() => {
                signOut();
                navigate('/auth');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden xl:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Page body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};
