import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ADMIN_PROFILE,
  DEFAULT_ADMIN_SETTINGS,
  DEPARTMENTS,
  STAFF_PROFILES,
  STUDENT_PROFILE,
} from '../data/mockData';
import type {
  AdminProfile,
  AdminSettings,
  AuthAccount,
  Complaint,
  ComplaintCategory,
  Department,
  DepartmentId,
  NotificationItem,
  PriorityLevel,
  StaffProfile,
  StudentProfile,
  ToastMessage,
  UserRole,
} from '../types';

const PREFS_KEY = 'campus_care_prefs_v1';
const TOKEN_KEY = 'campus_care_token';

interface StoredPrefs {
  adminSettings: AdminSettings;
  activeRole: UserRole;
  activeDepartmentId: DepartmentId;
  theme: 'light' | 'dark';
}

interface SubmitComplaintInput {
  title: string;
  category: ComplaintCategory;
  building: string;
  floorRoom: string;
  description: string;
  photoUrl?: string;
}

interface AssignComplaintInput {
  complaintId: string;
  departmentId: DepartmentId;
  priority: PriorityLevel;
  expectedResolutionDate: string;
  adminRemarks?: string;
}

interface SignUpInput {
  role: UserRole;
  name: string;
  email?: string;
  phone?: string;
  password: string;
  rollNo?: string;
  academicDepartment?: string;
  semester?: string;
  hostelBlock?: string;
  employeeId?: string;
  departmentId?: DepartmentId;
  designation?: string;
  shift?: string;
  office?: string;
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AppContextValue {
  activeRole: UserRole;
  activeDepartmentId: DepartmentId;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isAuthenticated: boolean;
  authLoading: boolean;
  currentUser: AuthAccount | null;
  signIn: (
    role: UserRole,
    identifier: string,
    password: string,
    departmentId?: DepartmentId
  ) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signOut: () => void;
  uploadPhoto: (file: File) => Promise<string | null>;
  complaints: Complaint[];
  notifications: NotificationItem[];
  departments: Department[];
  studentProfile: StudentProfile;
  adminProfile: AdminProfile;
  staffProfile: StaffProfile;
  adminSettings: AdminSettings;
  toasts: ToastMessage[];
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  switchRole: (role: UserRole) => Promise<void>;
  setActiveDepartmentId: (deptId: DepartmentId) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  generateNextComplaintId: () => string;
  // Student actions
  submitComplaint: (input: SubmitComplaintInput) => Promise<Complaint | null>;
  confirmResolution: (complaintId: string, rating?: number, ratingFeedback?: string) => Promise<void>;
  reopenComplaint: (complaintId: string, reason: string) => Promise<void>;
  // Admin actions
  reviewComplaint: (complaintId: string, remarks?: string) => Promise<void>;
  assignComplaint: (input: AssignComplaintInput) => Promise<void>;
  addAdminRemark: (complaintId: string, remark: string) => Promise<void>;
  // Staff actions
  acceptTask: (complaintId: string) => Promise<void>;
  startWork: (complaintId: string) => Promise<void>;
  updateTaskProgress: (complaintId: string, progressPercent: number, workRemarks: string) => Promise<void>;
  reportDelay: (complaintId: string, delayReason: string, newExpectedDate?: string) => Promise<void>;
  resolveTask: (complaintId: string, resolutionNotes: string, afterRepairPhotoUrl?: string) => Promise<void>;
  // Notification & settings
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: (role: UserRole, deptId?: DepartmentId) => Promise<void>;
  updateAdminSettings: (partial: Partial<AdminSettings>) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadPrefs(): StoredPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
      return {
        adminSettings: parsed.adminSettings ?? DEFAULT_ADMIN_SETTINGS,
        activeRole: parsed.activeRole ?? 'student',
        activeDepartmentId: parsed.activeDepartmentId ?? 'electrical',
        theme: parsed.theme ?? 'light',
      };
    }
  } catch {
    // ignore
  }
  return {
    adminSettings: DEFAULT_ADMIN_SETTINGS,
    activeRole: 'student',
    activeDepartmentId: 'electrical',
    theme: 'light',
  };
}

function authHeaders(): HeadersInit {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<StoredPrefs>(loadPrefs);
  const [currentUser, setCurrentUser] = useState<AuthAccount | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.theme === 'dark');
  }, [prefs.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const fetchData = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    try {
      const [cRes, nRes] = await Promise.all([
        fetch('/api/complaints', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/notifications', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (cRes.ok) {
        const cData = (await cRes.json()) as { complaints: Complaint[] };
        setComplaints(cData.complaints);
      }
      if (nRes.ok) {
        const nData = (await nRes.json()) as { notifications: NotificationItem[] };
        setNotifications(nData.notifications);
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  // Restore session on mount
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setAuthLoading(false);
      return;
    }

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Session expired');
        const data = (await res.json()) as { user: AuthAccount };
        setCurrentUser(data.user);
        setPrefs((prev) => ({
          ...prev,
          activeRole: data.user.role,
          activeDepartmentId:
            data.user.role === 'staff' && data.user.departmentId
              ? data.user.departmentId
              : prev.activeDepartmentId,
        }));
        await fetchData();
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setCurrentUser(null);
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, [fetchData]);

  // Real-time SSE subscription while authenticated
  useEffect(() => {
    if (!currentUser) return;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    const es = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);
    es.addEventListener('sync', () => {
      void fetchData();
    });
    return () => {
      es.close();
    };
  }, [currentUser?.id, fetchData]);

  const apiPost = async <T,>(url: string, body?: unknown): Promise<T | null> => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = (await res.json()) as T & { error?: string };
      if (!res.ok) {
        addToast({ type: 'error', title: 'Action failed', message: data.error ?? 'Request error' });
        return null;
      }
      await fetchData();
      return data;
    } catch {
      addToast({ type: 'error', title: 'Network error', message: 'Backend server unreachable.' });
      return null;
    }
  };

  const signIn = async (
    role: UserRole,
    identifier: string,
    password: string,
    departmentId?: DepartmentId
  ): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, identifier, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: AuthAccount;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        return { ok: false, error: data.error ?? 'Unable to sign in.' };
      }

      localStorage.setItem(TOKEN_KEY, data.token);
      setCurrentUser(data.user);
      setPrefs((prev) => ({
        ...prev,
        activeRole: data.user!.role,
        activeDepartmentId:
          role === 'staff'
            ? departmentId ?? data.user!.departmentId ?? prev.activeDepartmentId
            : prev.activeDepartmentId,
      }));
      await fetchData();

      addToast({
        type: 'success',
        title: `Signed in as ${data.user.name}`,
        message: `Welcome to the ${role === 'admin' ? 'Administration' : role === 'staff' ? 'Department Staff' : 'Student'} Portal.`,
      });
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Cannot reach the server. Start it with: npm run dev:all',
      };
    }
  };

  const signUp = async (input: SignUpInput): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: AuthAccount;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        return { ok: false, error: data.error ?? 'Unable to create account.' };
      }

      localStorage.setItem(TOKEN_KEY, data.token);
      setCurrentUser(data.user);
      setPrefs((prev) => ({
        ...prev,
        activeRole: data.user!.role,
        activeDepartmentId:
          input.role === 'staff' && input.departmentId
            ? input.departmentId
            : prev.activeDepartmentId,
      }));
      await fetchData();

      addToast({
        type: 'success',
        title: 'Account Created',
        message: `Welcome to Campus Care, ${data.user.name}!`,
      });
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Cannot reach the server. Start it with: npm run dev:all',
      };
    }
  };

  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY);
    setCurrentUser(null);
    setComplaints([]);
    setNotifications([]);
    addToast({ type: 'info', title: 'Signed out' });
  };

  const switchRole = async (role: UserRole) => {
    const data = await apiPost<{ token: string; user: AuthAccount }>('/api/auth/demo-switch', {
      role,
    });
    if (data?.token && data?.user) {
      localStorage.setItem(TOKEN_KEY, data.token);
      setCurrentUser(data.user);
      setPrefs((prev) => ({ ...prev, activeRole: role }));
    }
  };

  const setActiveDepartmentId = (deptId: DepartmentId) => {
    setPrefs((prev) => ({ ...prev, activeDepartmentId: deptId }));
  };

  const toggleTheme = () => {
    setPrefs((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const uploadPhoto = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append('photo', file);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        addToast({ type: 'error', title: 'Upload failed', message: data.error });
        return null;
      }
      return data.url;
    } catch {
      addToast({ type: 'error', title: 'Upload failed', message: 'Could not upload image.' });
      return null;
    }
  };

  const generateNextComplaintId = () => {
    const maxNum = complaints.reduce((max, c) => {
      const match = c.id.match(/CMP-\d{4}-(\d+)/);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 1048);
    return `CMP-2026-${maxNum + 1}`;
  };

  const submitComplaint = async (input: SubmitComplaintInput): Promise<Complaint | null> => {
    const res = await apiPost<{ complaint: Complaint }>('/api/complaints', input);
    if (res?.complaint) {
      addToast({
        type: 'success',
        title: `Complaint ${res.complaint.id} Submitted`,
        message: 'Administration has been notified.',
      });
      return res.complaint;
    }
    return null;
  };

  const reviewComplaint = async (complaintId: string, remarks?: string) => {
    const res = await apiPost(`/api/complaints/${complaintId}/review`, { remarks });
    if (res) addToast({ type: 'info', title: `${complaintId} Marked Under Review` });
  };

  const assignComplaint = async (input: AssignComplaintInput) => {
    const res = await apiPost(`/api/complaints/${input.complaintId}/assign`, input);
    if (res) {
      const deptName = DEPARTMENTS.find((d) => d.id === input.departmentId)?.name ?? input.departmentId;
      addToast({
        type: 'success',
        title: `Assigned to ${deptName}`,
        message: `${input.complaintId} updated with ${input.priority} priority.`,
      });
    }
  };

  const addAdminRemark = async (complaintId: string, remark: string) => {
    if (!remark.trim()) return;
    const res = await apiPost(`/api/complaints/${complaintId}/remark`, { remark });
    if (res) addToast({ type: 'success', title: 'Administrative remark saved' });
  };

  const acceptTask = async (complaintId: string) => {
    const res = await apiPost(`/api/complaints/${complaintId}/accept`);
    if (res) addToast({ type: 'success', title: `${complaintId} Accepted` });
  };

  const startWork = async (complaintId: string) => {
    const res = await apiPost(`/api/complaints/${complaintId}/start`);
    if (res) addToast({ type: 'info', title: `Work started on ${complaintId}` });
  };

  const updateTaskProgress = async (
    complaintId: string,
    progressPercent: number,
    workRemarks: string
  ) => {
    const res = await apiPost(`/api/complaints/${complaintId}/progress`, {
      progressPercent,
      workRemarks,
    });
    if (res) addToast({ type: 'success', title: `Progress updated to ${progressPercent}%` });
  };

  const reportDelay = async (
    complaintId: string,
    delayReason: string,
    newExpectedDate?: string
  ) => {
    const res = await apiPost(`/api/complaints/${complaintId}/delay`, {
      delayReason,
      newExpectedDate,
    });
    if (res) addToast({ type: 'warning', title: `Delay reported for ${complaintId}` });
  };

  const resolveTask = async (
    complaintId: string,
    resolutionNotes: string,
    afterRepairPhotoUrl?: string
  ) => {
    const res = await apiPost(`/api/complaints/${complaintId}/resolve`, {
      resolutionNotes,
      afterRepairPhotoUrl,
    });
    if (res) {
      addToast({
        type: 'success',
        title: `${complaintId} Marked Resolved`,
        message: 'Student has been notified to verify the resolution.',
      });
    }
  };

  const confirmResolution = async (
    complaintId: string,
    rating?: number,
    ratingFeedback?: string
  ) => {
    const res = await apiPost(`/api/complaints/${complaintId}/confirm`, {
      rating,
      ratingFeedback,
    });
    if (res) {
      addToast({
        type: 'success',
        title: `${complaintId} Closed`,
        message: 'Thank you for verifying the resolution.',
      });
    }
  };

  const reopenComplaint = async (complaintId: string, reason: string) => {
    const res = await apiPost(`/api/complaints/${complaintId}/reopen`, { reason });
    if (res) {
      addToast({
        type: 'warning',
        title: `${complaintId} Reopened`,
        message: 'Administration and assigned staff have been notified.',
      });
    }
  };

  const markNotificationRead = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, {
      method: 'PATCH',
      headers: authHeaders(),
    });
    await fetchData();
  };

  const markAllNotificationsRead = async (role: UserRole, deptId?: DepartmentId) => {
    await apiPost('/api/notifications/read-all', { role, departmentId: deptId });
  };

  const updateAdminSettings = (partial: Partial<AdminSettings>) => {
    setPrefs((prev) => ({
      ...prev,
      adminSettings: { ...prev.adminSettings, ...partial },
    }));
    addToast({ type: 'success', title: 'Settings updated' });
  };

  const resetDemoData = () => {
    void fetchData();
    addToast({ type: 'info', title: 'Synced with SQLite database' });
  };

  const activeStudentProfile: StudentProfile =
    currentUser && currentUser.role === 'student'
      ? {
          id: currentUser.id,
          name: currentUser.name,
          rollNo: currentUser.rollNo ?? '22CS000',
          department: currentUser.academicDepartment ?? 'B.Tech',
          semester: currentUser.semester ?? '1st Semester',
          email: currentUser.email,
          phone: currentUser.phone,
          hostelBlock: currentUser.hostelBlock ?? 'Campus Hostel',
          avatarInitials: currentUser.avatarInitials,
        }
      : STUDENT_PROFILE;

  const activeAdminProfile: AdminProfile =
    currentUser && currentUser.role === 'admin'
      ? {
          id: currentUser.id,
          name: currentUser.name,
          designation: currentUser.designation ?? 'Campus Administrator',
          office: currentUser.office ?? 'Administration Block',
          email: currentUser.email,
          phone: currentUser.phone,
          avatarInitials: currentUser.avatarInitials,
        }
      : ADMIN_PROFILE;

  const activeStaffProfile: StaffProfile =
    currentUser &&
    currentUser.role === 'staff' &&
    currentUser.departmentId === prefs.activeDepartmentId
      ? {
          id: currentUser.id,
          name: currentUser.name,
          employeeId: currentUser.employeeId ?? 'EMP-1000',
          departmentId: currentUser.departmentId,
          designation: currentUser.designation ?? 'Department Technician',
          shift: currentUser.shift ?? 'Day (9:00 AM – 5:00 PM)',
          email: currentUser.email,
          phone: currentUser.phone,
          avatarInitials: currentUser.avatarInitials,
        }
      : STAFF_PROFILES[prefs.activeDepartmentId] ?? STAFF_PROFILES.electrical;

  return (
    <AppContext.Provider
      value={{
        activeRole: prefs.activeRole,
        activeDepartmentId: prefs.activeDepartmentId,
        theme: prefs.theme,
        toggleTheme,
        isAuthenticated: Boolean(currentUser),
        authLoading,
        currentUser,
        signIn,
        signUp,
        signOut,
        uploadPhoto,
        complaints,
        notifications,
        departments: DEPARTMENTS,
        studentProfile: activeStudentProfile,
        adminProfile: activeAdminProfile,
        staffProfile: activeStaffProfile,
        adminSettings: prefs.adminSettings,
        toasts,
        globalSearch,
        setGlobalSearch,
        switchRole,
        setActiveDepartmentId,
        addToast,
        dismissToast,
        generateNextComplaintId,
        submitComplaint,
        confirmResolution,
        reopenComplaint,
        reviewComplaint,
        assignComplaint,
        addAdminRemark,
        acceptTask,
        startWork,
        updateTaskProgress,
        reportDelay,
        resolveTask,
        markNotificationRead,
        markAllNotificationsRead,
        updateAdminSettings,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
