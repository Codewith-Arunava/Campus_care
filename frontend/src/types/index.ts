export type UserRole = 'student' | 'admin' | 'staff';

export type ComplaintCategory =
  | 'Furniture and Infrastructure'
  | 'Electrical Issues'
  | 'Water and Plumbing'
  | 'Cleanliness and Sanitation'
  | 'Internet and Wi-Fi'
  | 'Classroom Equipment'
  | 'Other Issues';

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Assigned'
  | 'Accepted'
  | 'In Progress'
  | 'Resolved'
  | 'Closed'
  | 'Reopened';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent';

export type DepartmentId =
  | 'maintenance'
  | 'electrical'
  | 'it-support'
  | 'housekeeping'
  | 'plumbing'
  | 'general-admin';

export interface Department {
  id: DepartmentId;
  name: string;
  headName: string;
  email: string;
  phone: string;
  staffCount: number;
  slaHours: number;
  description: string;
}

export interface TimelineEvent {
  id: string;
  status: ComplaintStatus | 'Remark' | 'Delay Reported' | 'Progress Update';
  title: string;
  description: string;
  actor: string;
  actorRole: UserRole | 'System';
  timestamp: string;
}

export interface Complaint {
  id: string;
  title: string;
  category: ComplaintCategory;
  building: string;
  floorRoom: string;
  description: string;
  photoUrl?: string;
  afterRepairPhotoUrl?: string;
  status: ComplaintStatus;
  priority: PriorityLevel;
  studentId: string;
  studentName: string;
  studentRollNo: string;
  studentEmail: string;
  studentPhone: string;
  assignedDepartmentId?: DepartmentId;
  assignedDate?: string;
  expectedResolutionDate?: string;
  submittedAt: string;
  updatedAt: string;
  resolvedAt?: string;
  adminRemarks?: string;
  workRemarks?: string;
  resolutionNotes?: string;
  delayReason?: string;
  reopenReason?: string;
  progressPercent: number;
  rating?: number;
  ratingFeedback?: string;
  timeline: TimelineEvent[];
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole;
  targetDepartmentId?: DepartmentId;
  complaintId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'urgent';
  read: boolean;
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  rollNo: string;
  department: string;
  semester: string;
  email: string;
  phone: string;
  hostelBlock: string;
  avatarInitials: string;
}

export interface AdminProfile {
  id: string;
  name: string;
  designation: string;
  office: string;
  email: string;
  phone: string;
  avatarInitials: string;
}

export interface StaffProfile {
  id: string;
  name: string;
  employeeId: string;
  departmentId: DepartmentId;
  designation: string;
  shift: string;
  email: string;
  phone: string;
  avatarInitials: string;
}

export interface AdminSettings {
  autoReviewOnOpen: boolean;
  emailAlertsEnabled: boolean;
  overdueAlertHours: number;
  defaultSlaDays: number;
  allowStudentReopen: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}

export interface AuthAccount {
  id: string;
  role: UserRole;
  email: string;
  password: string;
  name: string;
  phone: string;
  avatarInitials: string;
  // Student specific
  rollNo?: string;
  academicDepartment?: string;
  semester?: string;
  hostelBlock?: string;
  // Staff specific
  employeeId?: string;
  departmentId?: DepartmentId;
  designation?: string;
  shift?: string;
  // Admin specific
  office?: string;
}

