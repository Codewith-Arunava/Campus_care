import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  Bell,
  CheckSquare,
  ClipboardList,
  History,
  LayoutDashboard,
  UserCircle,
} from 'lucide-react';
import { type NavItem, PortalLayout } from '../../components/layout/PortalLayout';
import { useApp } from '../../context/AppContext';
import { getDepartmentName } from '../../utils/formatters';

export const StaffLayout: React.FC = () => {
  const { staffProfile, activeDepartmentId, notifications, complaints } = useApp();

  const unreadNotifs = notifications.filter(
    (n) =>
      n.targetRole === 'staff' &&
      !n.read &&
      (!n.targetDepartmentId || n.targetDepartmentId === activeDepartmentId)
  ).length;

  const activeTasksCount = complaints.filter(
    (c) =>
      c.assignedDepartmentId === activeDepartmentId &&
      !['Resolved', 'Closed'].includes(c.status)
  ).length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/staff', icon: LayoutDashboard },
    {
      label: 'Assigned Complaints',
      to: '/staff/tasks',
      icon: ClipboardList,
      badge: activeTasksCount > 0 ? activeTasksCount : undefined,
    },
    { label: 'Completed Tasks', to: '/staff/completed', icon: CheckSquare },
    { label: 'Task History', to: '/staff/history', icon: History },
    {
      label: 'Notifications',
      to: '/staff/notifications',
      icon: Bell,
      badge: unreadNotifs > 0 ? unreadNotifs : undefined,
    },
    { label: 'Staff Profile', to: '/staff/profile', icon: UserCircle },
  ];

  return (
    <PortalLayout
      role="staff"
      portalTitle="Department Staff"
      portalSubtitle={getDepartmentName(activeDepartmentId)}
      navItems={navItems}
      profileName={staffProfile.name}
      profileMeta={staffProfile.designation}
      profileInitials={staffProfile.avatarInitials}
      notificationsPath="/staff/notifications"
      profilePath="/staff/profile"
    >
      <Outlet />
    </PortalLayout>
  );
};
