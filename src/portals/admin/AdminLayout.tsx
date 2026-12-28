import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  Settings,
  UserCircle,
} from 'lucide-react';
import { type NavItem, PortalLayout } from '../../components/layout/PortalLayout';
import { useApp } from '../../context/AppContext';

export const AdminLayout: React.FC = () => {
  const { adminProfile, notifications, complaints } = useApp();

  const unreadNotifs = notifications.filter(
    (n) => n.targetRole === 'admin' && !n.read
  ).length;

  const newComplaintsCount = complaints.filter((c) =>
    ['Submitted', 'Under Review', 'Reopened'].includes(c.status)
  ).length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
    {
      label: 'Complaint Management',
      to: '/admin/complaints',
      icon: ClipboardCheck,
      badge: newComplaintsCount > 0 ? newComplaintsCount : undefined,
    },
    { label: 'Departments', to: '/admin/departments', icon: Building2 },
    { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
    {
      label: 'Notifications',
      to: '/admin/notifications',
      icon: Bell,
      badge: unreadNotifs > 0 ? unreadNotifs : undefined,
    },
    { label: 'Admin Profile', to: '/admin/profile', icon: UserCircle },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ];

  return (
    <PortalLayout
      role="admin"
      portalTitle="Administration Portal"
      portalSubtitle="Central Operations"
      navItems={navItems}
      profileName={adminProfile.name}
      profileMeta={adminProfile.designation}
      profileInitials={adminProfile.avatarInitials}
      notificationsPath="/admin/notifications"
      profilePath="/admin/profile"
    >
      <Outlet />
    </PortalLayout>
  );
};
