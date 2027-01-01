import React from 'react';
import { Bell, CheckCheck, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { DepartmentId, UserRole } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { EmptyState } from './EmptyState';

interface NotificationsViewProps {
  role: UserRole;
  departmentId?: DepartmentId;
  onSelectComplaint?: (complaintId: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  role,
  departmentId,
  onSelectComplaint,
}) => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();

  const roleNotifications = notifications.filter((n) => {
    if (n.targetRole !== role) return false;
    if (role === 'staff' && departmentId && n.targetDepartmentId && n.targetDepartmentId !== departmentId) {
      return false;
    }
    return true;
  });

  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Notifications</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time updates across complaint submissions, assignments, and resolutions.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllNotificationsRead(role, departmentId)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 shadow-xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <CheckCheck className="h-4 w-4 text-teal-600" />
            Mark all as read ({unreadCount})
          </button>
        )}
      </div>

      {roleNotifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="When complaint statuses change or tasks are assigned, updates will appear here."
        />
      ) : (
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {roleNotifications.map((n) => {
            const Icon =
              n.type === 'urgent' || n.type === 'warning'
                ? AlertTriangle
                : n.type === 'success'
                ? CheckCircle2
                : Info;
            const iconBg =
              n.type === 'urgent'
                ? 'bg-rose-50 text-rose-600'
                : n.type === 'warning'
                ? 'bg-amber-50 text-amber-600'
                : n.type === 'success'
                ? 'bg-teal-50 text-teal-600'
                : 'bg-navy-50 text-navy-700';

            return (
              <div
                key={n.id}
                onClick={() => {
                  markNotificationRead(n.id);
                  if (onSelectComplaint) onSelectComplaint(n.complaintId);
                }}
                className={`flex cursor-pointer items-start gap-4 p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                  !n.read ? 'bg-teal-50/30 dark:bg-teal-950/30' : ''
                }`}
              >
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-navy-900 dark:text-slate-100">{n.title}</p>
                      {!n.read && (
                        <span className="inline-block h-2 w-2 rounded-full bg-teal-600" />
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-navy-800 dark:bg-slate-800 dark:text-teal-300">
                      {n.complaintId}
                    </span>
                    {!n.read && (
                      <span className="text-xs font-medium text-teal-700">Click to mark read</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
