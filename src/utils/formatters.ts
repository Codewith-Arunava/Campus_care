import { DEPARTMENTS } from '../data/mockData';
import type { Complaint, DepartmentId } from '../types';

export function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDepartmentName(deptId?: DepartmentId): string {
  if (!deptId) return 'Unassigned';
  return DEPARTMENTS.find((d) => d.id === deptId)?.name ?? deptId;
}

export function isComplaintOverdue(complaint: Complaint): boolean {
  if (!complaint.expectedResolutionDate) return false;
  if (complaint.status === 'Resolved' || complaint.status === 'Closed') return false;
  const due = new Date(`${complaint.expectedResolutionDate}T23:59:59`);
  return due.getTime() < Date.now();
}

export function exportComplaintsToCsv(complaints: Complaint[]) {
  const headers = [
    'Complaint ID',
    'Title',
    'Category',
    'Building',
    'Floor & Room',
    'Student',
    'Roll No',
    'Department',
    'Priority',
    'Status',
    'Submitted At',
    'Expected Resolution',
  ];

  const escapeCell = (val: string | undefined) => {
    const str = (val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = complaints.map((c) => [
    c.id,
    c.title,
    c.category,
    c.building,
    c.floorRoom,
    c.studentName,
    c.studentRollNo,
    getDepartmentName(c.assignedDepartmentId),
    c.priority,
    c.status,
    formatDate(c.submittedAt),
    c.expectedResolutionDate ?? '—',
  ]);

  const csv = [headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `campus-care-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
