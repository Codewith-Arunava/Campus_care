import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ADMIN_PROFILE,
  DEFAULT_ADMIN_SETTINGS,
  DEPARTMENTS,
  INITIAL_COMPLAINTS,
  INITIAL_NOTIFICATIONS,
  STAFF_PROFILES,
  STUDENT_PROFILE,
} from '../data/mockData';
import type {
  AdminProfile,
  AdminSettings,
  AuthAccount,
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  Department,
  DepartmentId,
  NotificationItem,
  PriorityLevel,
  StaffProfile,
  StudentProfile,
  TimelineEvent,
  ToastMessage,
  UserRole,
} from '../types';

const STORAGE_KEY = 'campus_care_state_v1';

const DEFAULT_ACCOUNTS: AuthAccount[] = [
  {
    id: STUDENT_PROFILE.id,
    role: 'student',
    email: STUDENT_PROFILE.email,
    password: 'password123',
    name: STUDENT_PROFILE.name,
    phone: STUDENT_PROFILE.phone,
    avatarInitials: STUDENT_PROFILE.avatarInitials,
    rollNo: STUDENT_PROFILE.rollNo,
    academicDepartment: STUDENT_PROFILE.department,
    semester: STUDENT_PROFILE.semester,
    hostelBlock: STUDENT_PROFILE.hostelBlock,
  },
  {
    id: ADMIN_PROFILE.id,
    role: 'admin',
    email: ADMIN_PROFILE.email,
    password: 'password123',
    name: ADMIN_PROFILE.name,
    phone: ADMIN_PROFILE.phone,
    avatarInitials: ADMIN_PROFILE.avatarInitials,
    designation: ADMIN_PROFILE.designation,
    office: ADMIN_PROFILE.office,
  },
  {
    id: STAFF_PROFILES.electrical.id,
    role: 'staff',
    email: STAFF_PROFILES.electrical.email,
    password: 'password123',
    name: STAFF_PROFILES.electrical.name,
    phone: STAFF_PROFILES.electrical.phone,
    avatarInitials: STAFF_PROFILES.electrical.avatarInitials,
    employeeId: STAFF_PROFILES.electrical.employeeId,
    departmentId: 'electrical',
    designation: STAFF_PROFILES.electrical.designation,
    shift: STAFF_PROFILES.electrical.shift,
  },
];

interface StoredState {
  complaints: Complaint[];
  notifications: NotificationItem[];
  adminSettings: AdminSettings;
  activeRole: UserRole;
  activeDepartmentId: DepartmentId;
  theme: 'light' | 'dark';
  isAuthenticated: boolean;
  currentUserId: string | null;
  accounts: AuthAccount[];
}

interface SignUpInput {
  role: UserRole;
  name: string;
  email: string;
  phone: string;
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

interface AppContextValue {
  activeRole: UserRole;
  activeDepartmentId: DepartmentId;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  isAuthenticated: boolean;
  currentUser: AuthAccount | null;
  signIn: (
    role: UserRole,
    identifier: string,
    password: string,
    departmentId?: DepartmentId
  ) => AuthResult;
  signUp: (input: SignUpInput) => AuthResult;
  signOut: () => void;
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
  switchRole: (role: UserRole) => void;
  setActiveDepartmentId: (deptId: DepartmentId) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  generateNextComplaintId: () => string;
  // Student actions
  submitComplaint: (input: SubmitComplaintInput) => Complaint;
  confirmResolution: (complaintId: string) => void;
  reopenComplaint: (complaintId: string, reason: string) => void;
  // Admin actions
  reviewComplaint: (complaintId: string, remarks?: string) => void;
  assignComplaint: (input: AssignComplaintInput) => void;
  addAdminRemark: (complaintId: string, remark: string) => void;
  // Staff actions
  acceptTask: (complaintId: string) => void;
  startWork: (complaintId: string) => void;
  updateTaskProgress: (complaintId: string, progressPercent: number, workRemarks: string) => void;
  reportDelay: (complaintId: string, delayReason: string, newExpectedDate?: string) => void;
  resolveTask: (complaintId: string, resolutionNotes: string, afterRepairPhotoUrl?: string) => void;
  // Notification & settings
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (role: UserRole, deptId?: DepartmentId) => void;
  updateAdminSettings: (partial: Partial<AdminSettings>) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (Array.isArray(parsed.complaints) && Array.isArray(parsed.notifications)) {
        return {
          complaints: parsed.complaints,
          notifications: parsed.notifications,
          adminSettings: parsed.adminSettings ?? DEFAULT_ADMIN_SETTINGS,
          activeRole: parsed.activeRole ?? 'student',
          activeDepartmentId: parsed.activeDepartmentId ?? 'electrical',
          theme: parsed.theme ?? 'light',
          isAuthenticated: parsed.isAuthenticated ?? false,
          currentUserId: parsed.currentUserId ?? null,
          accounts:
            Array.isArray(parsed.accounts) && parsed.accounts.length > 0
              ? parsed.accounts
              : DEFAULT_ACCOUNTS,
        };
      }
    }
  } catch {
    // Fall back to defaults if localStorage is unavailable or malformed
  }
  return {
    complaints: INITIAL_COMPLAINTS,
    notifications: INITIAL_NOTIFICATIONS,
    adminSettings: DEFAULT_ADMIN_SETTINGS,
    activeRole: 'student',
    activeDepartmentId: 'electrical',
    theme: 'light',
    isAuthenticated: false,
    currentUserId: null,
    accounts: DEFAULT_ACCOUNTS,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StoredState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const addToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const switchRole = (role: UserRole) => {
    setState((prev) => ({ ...prev, activeRole: role }));
  };

  const setActiveDepartmentId = (deptId: DepartmentId) => {
    setState((prev) => ({ ...prev, activeDepartmentId: deptId }));
  };

  const generateNextComplaintId = () => {
    const maxNum = state.complaints.reduce((max, c) => {
      const match = c.id.match(/CMP-\d{4}-(\d+)/);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 1048);
    return `CMP-2026-${maxNum + 1}`;
  };

  const makeNotif = (
    targetRole: UserRole,
    complaintId: string,
    title: string,
    message: string,
    type: NotificationItem['type'] = 'info',
    targetDepartmentId?: DepartmentId
  ): NotificationItem => ({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    targetRole,
    targetDepartmentId,
    complaintId,
    title,
    message,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  });

  const makeTimeline = (
    status: TimelineEvent['status'],
    title: string,
    description: string,
    actor: string,
    actorRole: TimelineEvent['actorRole']
  ): TimelineEvent => ({
    id: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    status,
    title,
    description,
    actor,
    actorRole,
    timestamp: new Date().toISOString(),
  });

  const submitComplaint = (input: SubmitComplaintInput): Complaint => {
    const now = new Date().toISOString();
    const id = generateNextComplaintId();
    const newComplaint: Complaint = {
      id,
      title: input.title.trim(),
      category: input.category,
      building: input.building,
      floorRoom: input.floorRoom.trim(),
      description: input.description.trim(),
      photoUrl: input.photoUrl,
      status: 'Submitted',
      priority: 'Medium',
      studentId: activeStudentProfile.id,
      studentName: activeStudentProfile.name,
      studentRollNo: activeStudentProfile.rollNo,
      studentEmail: activeStudentProfile.email,
      studentPhone: activeStudentProfile.phone,
      submittedAt: now,
      updatedAt: now,
      progressPercent: 10,
      timeline: [
        makeTimeline(
          'Submitted',
          'Complaint Submitted',
          `Complaint filed by ${activeStudentProfile.name} (${activeStudentProfile.rollNo}) for ${input.building}, ${input.floorRoom}.`,
          activeStudentProfile.name,
          'student'
        ),
      ],
    };

    const adminNotif = makeNotif(
      'admin',
      id,
      'New Student Complaint Submitted',
      `${activeStudentProfile.name} submitted ${id}: ${newComplaint.title}`,
      'info'
    );

    setState((prev) => ({
      ...prev,
      complaints: [newComplaint, ...prev.complaints],
      notifications: [adminNotif, ...prev.notifications],
    }));

    addToast({
      type: 'success',
      title: `Complaint ${id} Submitted`,
      message: 'Administration has been notified and will review it shortly.',
    });

    return newComplaint;
  };

  const reviewComplaint = (complaintId: string, remarks?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;
      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: 'Under Review' as ComplaintStatus,
              updatedAt: now,
              progressPercent: Math.max(c.progressPercent, 15),
              adminRemarks: remarks?.trim() ? remarks.trim() : c.adminRemarks,
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Under Review',
                  'Reviewed by Administration',
                  remarks?.trim() || 'Administration is reviewing the complaint details.',
                  ADMIN_PROFILE.name,
                  'admin'
                ),
              ],
            }
          : c
      );
      const studentNotif = makeNotif(
        'student',
        complaintId,
        'Complaint Under Review',
        `${complaintId} (${target.title}) is now under review by Administration.`,
        'info'
      );
      return {
        ...prev,
        complaints: updated,
        notifications: [studentNotif, ...prev.notifications],
      };
    });

    addToast({
      type: 'info',
      title: `${complaintId} Marked Under Review`,
    });
  };

  const assignComplaint = ({
    complaintId,
    departmentId,
    priority,
    expectedResolutionDate,
    adminRemarks,
  }: AssignComplaintInput) => {
    const now = new Date().toISOString();
    const dept = DEPARTMENTS.find((d) => d.id === departmentId);
    const deptName = dept?.name ?? departmentId;

    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;
      const isReassign = Boolean(target.assignedDepartmentId && target.assignedDepartmentId !== departmentId);

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: 'Assigned' as ComplaintStatus,
              assignedDepartmentId: departmentId,
              assignedDate: now,
              priority,
              expectedResolutionDate,
              updatedAt: now,
              progressPercent: 25,
              adminRemarks: adminRemarks?.trim() ? adminRemarks.trim() : c.adminRemarks,
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Assigned',
                  isReassign ? `Reassigned to ${deptName}` : `Assigned to ${deptName}`,
                  `Priority: ${priority}. Expected resolution: ${expectedResolutionDate}.${
                    adminRemarks?.trim() ? ` Remarks: ${adminRemarks.trim()}` : ''
                  }`,
                  ADMIN_PROFILE.name,
                  'admin'
                ),
              ],
            }
          : c
      );

      const studentNotif = makeNotif(
        'student',
        complaintId,
        isReassign ? 'Complaint Reassigned' : 'Department Assigned',
        `${complaintId} has been assigned to ${deptName} (${priority} priority).`,
        'info'
      );

      const staffNotif = makeNotif(
        'staff',
        complaintId,
        priority === 'Urgent' ? 'New Urgent Task Assigned' : 'New Task Assigned',
        `${complaintId}: ${target.title} (${target.building}, ${target.floorRoom}) — Due ${expectedResolutionDate}.`,
        priority === 'Urgent' ? 'urgent' : 'info',
        departmentId
      );

      return {
        ...prev,
        complaints: updated,
        notifications: [staffNotif, studentNotif, ...prev.notifications],
      };
    });

    addToast({
      type: 'success',
      title: `Assigned to ${deptName}`,
      message: `${complaintId} updated with ${priority} priority.`,
    });
  };

  const addAdminRemark = (complaintId: string, remark: string) => {
    if (!remark.trim()) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              adminRemarks: remark.trim(),
              updatedAt: now,
              timeline: [
                ...c.timeline,
                makeTimeline('Remark', 'Administrative Remark Added', remark.trim(), ADMIN_PROFILE.name, 'admin'),
              ],
            }
          : c
      ),
    }));
    addToast({ type: 'success', title: 'Administrative remark saved' });
  };

  const getStaffActor = (deptId?: DepartmentId) => {
    const profile = STAFF_PROFILES[deptId ?? state.activeDepartmentId] ?? STAFF_PROFILES.electrical;
    return profile.name;
  };

  const acceptTask = (complaintId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;
      const actor = getStaffActor(target.assignedDepartmentId);
      const deptName = DEPARTMENTS.find((d) => d.id === target.assignedDepartmentId)?.name ?? 'Department';

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: 'Accepted' as ComplaintStatus,
              updatedAt: now,
              progressPercent: Math.max(c.progressPercent, 35),
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Accepted',
                  `Task Accepted by ${deptName}`,
                  `${actor} acknowledged and accepted the assignment.`,
                  actor,
                  'staff'
                ),
              ],
            }
          : c
      );

      const studentNotif = makeNotif(
        'student',
        complaintId,
        'Task Accepted by Staff',
        `${deptName} accepted your complaint ${complaintId}.`,
        'info'
      );
      const adminNotif = makeNotif(
        'admin',
        complaintId,
        'Department Accepted Task',
        `${deptName} (${actor}) accepted ${complaintId}.`,
        'info'
      );

      return {
        ...prev,
        complaints: updated,
        notifications: [adminNotif, studentNotif, ...prev.notifications],
      };
    });

    addToast({ type: 'success', title: `${complaintId} Accepted` });
  };

  const startWork = (complaintId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;
      const actor = getStaffActor(target.assignedDepartmentId);
      const deptName = DEPARTMENTS.find((d) => d.id === target.assignedDepartmentId)?.name ?? 'Department';

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: 'In Progress' as ComplaintStatus,
              updatedAt: now,
              progressPercent: Math.max(c.progressPercent, 50),
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'In Progress',
                  'Work In Progress',
                  `${actor} started on-site inspection and repair work.`,
                  actor,
                  'staff'
                ),
              ],
            }
          : c
      );

      const studentNotif = makeNotif(
        'student',
        complaintId,
        'Repair Work Started',
        `${deptName} has started working on ${complaintId}.`,
        'info'
      );

      return {
        ...prev,
        complaints: updated,
        notifications: [studentNotif, ...prev.notifications],
      };
    });

    addToast({ type: 'info', title: `Work started on ${complaintId}` });
  };

  const updateTaskProgress = (complaintId: string, progressPercent: number, workRemarks: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;
      const actor = getStaffActor(target.assignedDepartmentId);

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: c.status === 'Assigned' || c.status === 'Accepted' ? ('In Progress' as ComplaintStatus) : c.status,
              progressPercent,
              workRemarks: workRemarks.trim() || c.workRemarks,
              updatedAt: now,
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Progress Update',
                  `Progress Updated (${progressPercent}%)`,
                  workRemarks.trim() || `Task progress updated to ${progressPercent}%.`,
                  actor,
                  'staff'
                ),
              ],
            }
          : c
      );

      const adminNotif = makeNotif(
        'admin',
        complaintId,
        `Progress Update: ${complaintId}`,
        `Updated to ${progressPercent}%${workRemarks.trim() ? ` — ${workRemarks.trim()}` : ''}`,
        'info'
      );

      return {
        ...prev,
        complaints: updated,
        notifications: [adminNotif, ...prev.notifications],
      };
    });

    addToast({ type: 'success', title: `Progress updated to ${progressPercent}%` });
  };

  const reportDelay = (complaintId: string, delayReason: string, newExpectedDate?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;
      const actor = getStaffActor(target.assignedDepartmentId);

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              delayReason: delayReason.trim(),
              expectedResolutionDate: newExpectedDate || c.expectedResolutionDate,
              updatedAt: now,
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Delay Reported',
                  'Delay Reported by Department',
                  `${delayReason.trim()}${newExpectedDate ? ` (Revised target: ${newExpectedDate})` : ''}`,
                  actor,
                  'staff'
                ),
              ],
            }
          : c
      );

      const adminNotif = makeNotif(
        'admin',
        complaintId,
        `Delay Reported on ${complaintId}`,
        `${delayReason.trim()}`,
        'warning'
      );
      const studentNotif = makeNotif(
        'student',
        complaintId,
        `Schedule Update for ${complaintId}`,
        `Department reported a delay: ${delayReason.trim()}`,
        'warning'
      );

      return {
        ...prev,
        complaints: updated,
        notifications: [adminNotif, studentNotif, ...prev.notifications],
      };
    });

    addToast({ type: 'warning', title: `Delay reported for ${complaintId}` });
  };

  const resolveTask = (complaintId: string, resolutionNotes: string, afterRepairPhotoUrl?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;
      const actor = getStaffActor(target.assignedDepartmentId);
      const deptName = DEPARTMENTS.find((d) => d.id === target.assignedDepartmentId)?.name ?? 'Department';

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: 'Resolved' as ComplaintStatus,
              progressPercent: 100,
              resolutionNotes: resolutionNotes.trim(),
              afterRepairPhotoUrl: afterRepairPhotoUrl ?? c.afterRepairPhotoUrl,
              resolvedAt: now,
              updatedAt: now,
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Resolved',
                  `Marked Resolved by ${deptName}`,
                  resolutionNotes.trim() || 'Issue has been resolved and is awaiting student verification.',
                  actor,
                  'staff'
                ),
              ],
            }
          : c
      );

      const studentNotif = makeNotif(
        'student',
        complaintId,
        'Complaint Resolved — Verify Resolution',
        `${deptName} marked ${complaintId} as Resolved. Please confirm or reopen if needed.`,
        'success'
      );
      const adminNotif = makeNotif(
        'admin',
        complaintId,
        'Task Marked Resolved',
        `${deptName} resolved ${complaintId}. Awaiting student confirmation.`,
        'success'
      );

      return {
        ...prev,
        complaints: updated,
        notifications: [studentNotif, adminNotif, ...prev.notifications],
      };
    });

    addToast({
      type: 'success',
      title: `${complaintId} Marked Resolved`,
      message: 'Student has been notified to verify the resolution.',
    });
  };

  const confirmResolution = (complaintId: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: 'Closed' as ComplaintStatus,
              updatedAt: now,
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Closed',
                  'Resolution Confirmed & Closed',
                  `Student ${STUDENT_PROFILE.name} verified the repair and closed the complaint.`,
                  STUDENT_PROFILE.name,
                  'student'
                ),
              ],
            }
          : c
      );

      const adminNotif = makeNotif(
        'admin',
        complaintId,
        'Complaint Closed by Student',
        `${STUDENT_PROFILE.name} confirmed resolution for ${complaintId}.`,
        'success'
      );
      const staffNotif = target.assignedDepartmentId
        ? makeNotif(
            'staff',
            complaintId,
            'Resolution Confirmed',
            `Student confirmed resolution and closed ${complaintId}.`,
            'success',
            target.assignedDepartmentId
          )
        : null;

      return {
        ...prev,
        complaints: updated,
        notifications: [
          adminNotif,
          ...(staffNotif ? [staffNotif] : []),
          ...prev.notifications,
        ],
      };
    });

    addToast({
      type: 'success',
      title: `${complaintId} Closed`,
      message: 'Thank you for confirming the resolution.',
    });
  };

  const reopenComplaint = (complaintId: string, reason: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.complaints.find((c) => c.id === complaintId);
      if (!target) return prev;

      const updated = prev.complaints.map((c) =>
        c.id === complaintId
          ? {
              ...c,
              status: 'Reopened' as ComplaintStatus,
              reopenReason: reason.trim(),
              progressPercent: 40,
              updatedAt: now,
              timeline: [
                ...c.timeline,
                makeTimeline(
                  'Reopened',
                  'Complaint Reopened by Student',
                  `Reason: ${reason.trim()}`,
                  STUDENT_PROFILE.name,
                  'student'
                ),
              ],
            }
          : c
      );

      const adminNotif = makeNotif(
        'admin',
        complaintId,
        'Complaint Reopened by Student',
        `${STUDENT_PROFILE.name} reopened ${complaintId}: ${reason.trim()}`,
        'urgent'
      );
      const staffNotif = target.assignedDepartmentId
        ? makeNotif(
            'staff',
            complaintId,
            'Task Reopened by Student',
            `${complaintId} was reopened: ${reason.trim()}`,
            'urgent',
            target.assignedDepartmentId
          )
        : null;

      return {
        ...prev,
        complaints: updated,
        notifications: [
          adminNotif,
          ...(staffNotif ? [staffNotif] : []),
          ...prev.notifications,
        ],
      };
    });

    addToast({
      type: 'warning',
      title: `${complaintId} Reopened`,
      message: 'Administration and assigned staff have been notified.',
    });
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead = (role: UserRole, deptId?: DepartmentId) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => {
        if (n.targetRole !== role) return n;
        if (role === 'staff' && deptId && n.targetDepartmentId && n.targetDepartmentId !== deptId) {
          return n;
        }
        return { ...n, read: true };
      }),
    }));
  };

  const updateAdminSettings = (partial: Partial<AdminSettings>) => {
    setState((prev) => ({
      ...prev,
      adminSettings: { ...prev.adminSettings, ...partial },
    }));
    addToast({ type: 'success', title: 'Settings updated' });
  };

  const currentUser =
    state.accounts.find((a) => a.id === state.currentUserId) ?? null;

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
    currentUser.departmentId === state.activeDepartmentId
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
      : STAFF_PROFILES[state.activeDepartmentId] ?? STAFF_PROFILES.electrical;

  const signIn = (
    role: UserRole,
    identifier: string,
    password: string,
    departmentId?: DepartmentId
  ): AuthResult => {
    const cleanId = identifier.trim().toLowerCase();
    const match = state.accounts.find(
      (a) =>
        a.role === role &&
        (a.email.toLowerCase() === cleanId ||
          (a.rollNo && a.rollNo.toLowerCase() === cleanId) ||
          (a.employeeId && a.employeeId.toLowerCase() === cleanId))
    );

    if (!match) {
      return { ok: false, error: `No ${role} account found with that ID or email.` };
    }
    if (match.password !== password) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }

    const nextDept =
      role === 'staff'
        ? departmentId ?? match.departmentId ?? state.activeDepartmentId
        : state.activeDepartmentId;

    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      currentUserId: match.id,
      activeRole: role,
      activeDepartmentId: nextDept,
    }));

    addToast({
      type: 'success',
      title: `Signed in as ${match.name}`,
      message: `Welcome to the ${role === 'admin' ? 'Administration' : role === 'staff' ? 'Department Staff' : 'Student'} Portal.`,
    });
    return { ok: true };
  };

  const signUp = (input: SignUpInput): AuthResult => {
    const cleanEmail = input.email.trim().toLowerCase();
    if (state.accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const initials = input.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');

    const newAccount: AuthAccount = {
      id: `${input.role.toUpperCase()}-${Date.now()}`,
      role: input.role,
      email: input.email.trim(),
      password: input.password,
      name: input.name.trim(),
      phone: input.phone.trim(),
      avatarInitials: initials || 'CC',
      rollNo: input.rollNo?.trim(),
      academicDepartment: input.academicDepartment?.trim(),
      semester: input.semester?.trim(),
      hostelBlock: input.hostelBlock?.trim(),
      employeeId: input.employeeId?.trim(),
      departmentId: input.departmentId,
      designation: input.designation?.trim(),
      shift: input.shift?.trim(),
      office: input.office?.trim(),
    };

    setState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, newAccount],
      isAuthenticated: true,
      currentUserId: newAccount.id,
      activeRole: input.role,
      activeDepartmentId:
        input.role === 'staff' && input.departmentId
          ? input.departmentId
          : prev.activeDepartmentId,
    }));

    addToast({
      type: 'success',
      title: `Account Created`,
      message: `Welcome to Campus Care, ${newAccount.name}!`,
    });
    return { ok: true };
  };

  const signOut = () => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      currentUserId: null,
    }));
    addToast({ type: 'info', title: 'Signed out' });
  };

  const toggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      complaints: INITIAL_COMPLAINTS,
      notifications: INITIAL_NOTIFICATIONS,
      adminSettings: DEFAULT_ADMIN_SETTINGS,
      activeRole: state.activeRole,
      activeDepartmentId: state.activeDepartmentId,
      theme: state.theme,
      isAuthenticated: state.isAuthenticated,
      currentUserId: state.currentUserId,
      accounts: DEFAULT_ACCOUNTS,
    });
    addToast({
      type: 'info',
      title: 'Demo Data Reset',
      message: 'All sample complaints and notifications have been restored.',
    });
  };

  return (
    <AppContext.Provider
      value={{
        activeRole: state.activeRole,
        activeDepartmentId: state.activeDepartmentId,
        theme: state.theme,
        toggleTheme,
        isAuthenticated: state.isAuthenticated,
        currentUser,
        signIn,
        signUp,
        signOut,
        complaints: state.complaints,
        notifications: state.notifications,
        departments: DEPARTMENTS,
        studentProfile: activeStudentProfile,
        adminProfile: activeAdminProfile,
        staffProfile: activeStaffProfile,
        adminSettings: state.adminSettings,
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
