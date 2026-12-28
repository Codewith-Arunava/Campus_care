import React from 'react';
import { Outlet } from 'react-router-dom';
import {
  Bell,
  FilePlus2,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  UserCircle,
} from 'lucide-react';
import { type NavItem, PortalLayout } from '../../components/layout/PortalLayout';
import { useApp } from '../../context/AppContext';

export const StudentLayout: React.FC = () => {
  const { studentProfile, notifications, complaints } = useApp();

  const unreadNotifs = notifications.filter(
    (n) => n.targetRole === 'student' && !n.read
  ).length;

  const pendingVerify = complaints.filter(
    (c) => c.studentId === studentProfile.id && c.status === 'Resolved'
  ).length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/student', icon: LayoutDashboard },
    { label: 'Raise a Complaint', to: '/student/raise', icon: FilePlus2 },
    {
      label: 'My Complaints',
      to: '/student/complaints',
      icon: ListChecks,
      badge: pendingVerify > 0 ? pendingVerify : undefined,
    },
    {
      label: 'Notifications',
      to: '/student/notifications',
      icon: Bell,
      badge: unreadNotifs > 0 ? unreadNotifs : undefined,
    },
    { label: 'Student Profile', to: '/student/profile', icon: UserCircle },
    { label: 'Help & Support', to: '/student/support', icon: HelpCircle },
  ];

  return (
    <PortalLayout
      role="student"
      portalTitle="Student Portal"
      portalSubtitle={`Roll No: ${studentProfile.rollNo}`}
      navItems={navItems}
      profileName={studentProfile.name}
      profileMeta={studentProfile.department}
      profileInitials={studentProfile.avatarInitials}
      notificationsPath="/student/notifications"
      profilePath="/student/profile"
    >
      <Outlet />
    </PortalLayout>
  );
};
