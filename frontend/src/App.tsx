import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { NotificationsView } from './components/common/NotificationsView';
import { ToastContainer } from './components/common/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { AuthPage } from './pages/AuthPage';
import { AdminDashboard } from './portals/admin/AdminDashboard';
import { AdminLayout } from './portals/admin/AdminLayout';
import { AdminProfile } from './portals/admin/AdminProfile';
import { AdminSettingsPage } from './portals/admin/AdminSettingsPage';
import { ComplaintManagement } from './portals/admin/ComplaintManagement';
import { DepartmentManagement } from './portals/admin/DepartmentManagement';
import { ReportsAndAnalytics } from './portals/admin/ReportsAndAnalytics';
import { AssignedComplaints } from './portals/staff/AssignedComplaints';
import { CompletedTasks } from './portals/staff/CompletedTasks';
import { StaffDashboard } from './portals/staff/StaffDashboard';
import { StaffLayout } from './portals/staff/StaffLayout';
import { StaffProfile } from './portals/staff/StaffProfile';
import { TaskHistory } from './portals/staff/TaskHistory';
import { HelpAndSupport } from './portals/student/HelpAndSupport';
import { MyComplaints } from './portals/student/MyComplaints';
import { RaiseComplaint } from './portals/student/RaiseComplaint';
import { StudentDashboard } from './portals/student/StudentDashboard';
import { StudentLayout } from './portals/student/StudentLayout';
import { StudentProfile } from './portals/student/StudentProfile';

const RoleRedirect: React.FC = () => {
  const { activeRole, isAuthenticated, authLoading } = useApp();
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500 dark:bg-slate-950 dark:text-slate-300">
        Restoring session...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return <Navigate to={`/${activeRole}`} replace />;
};

const ProtectedPortal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, authLoading } = useApp();
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500 dark:bg-slate-950 dark:text-slate-300">
        Restoring session...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
};

const StudentNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <NotificationsView
      role="student"
      onSelectComplaint={(id) => navigate(`/student/complaints?id=${id}`)}
    />
  );
};

const AdminNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <NotificationsView
      role="admin"
      onSelectComplaint={(id) => navigate(`/admin/complaints?id=${id}`)}
    />
  );
};

const StaffNotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeDepartmentId } = useApp();
  return (
    <NotificationsView
      role="staff"
      departmentId={activeDepartmentId}
      onSelectComplaint={(id) => navigate(`/staff/tasks?id=${id}`)}
    />
  );
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoleRedirect />} />
          <Route path="/auth" element={<AuthPage />} />

          {/* Student Portal */}
          <Route
            path="/student"
            element={
              <ProtectedPortal>
                <StudentLayout />
              </ProtectedPortal>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="raise" element={<RaiseComplaint />} />
            <Route path="complaints" element={<MyComplaints />} />
            <Route path="notifications" element={<StudentNotificationsPage />} />
            <Route path="profile" element={<StudentProfile />} />
            <Route path="support" element={<HelpAndSupport />} />
          </Route>

          {/* Administration Portal */}
          <Route
            path="/admin"
            element={
              <ProtectedPortal>
                <AdminLayout />
              </ProtectedPortal>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="complaints" element={<ComplaintManagement />} />
            <Route path="departments" element={<DepartmentManagement />} />
            <Route path="reports" element={<ReportsAndAnalytics />} />
            <Route path="notifications" element={<AdminNotificationsPage />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          {/* Department Staff Portal */}
          <Route
            path="/staff"
            element={
              <ProtectedPortal>
                <StaffLayout />
              </ProtectedPortal>
            }
          >
            <Route index element={<StaffDashboard />} />
            <Route path="tasks" element={<AssignedComplaints />} />
            <Route path="completed" element={<CompletedTasks />} />
            <Route path="history" element={<TaskHistory />} />
            <Route path="notifications" element={<StaffNotificationsPage />} />
            <Route path="profile" element={<StaffProfile />} />
          </Route>

          <Route path="*" element={<RoleRedirect />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
