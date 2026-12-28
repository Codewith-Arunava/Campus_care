import React from 'react';
import type { ComplaintStatus, PriorityLevel } from '../../types';

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  'Under Review': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Assigned: 'bg-sky-50 text-sky-700 border-sky-200',
  Accepted: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Resolved: 'bg-teal-50 text-teal-700 border-teal-200',
  Closed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Reopened: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_DOTS: Record<ComplaintStatus, string> = {
  Submitted: 'bg-slate-500',
  'Under Review': 'bg-indigo-500',
  Assigned: 'bg-sky-500',
  Accepted: 'bg-cyan-500',
  'In Progress': 'bg-amber-500',
  Resolved: 'bg-teal-600',
  Closed: 'bg-emerald-600',
  Reopened: 'bg-rose-600',
};

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Urgent: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
};

export const StatusBadge: React.FC<{ status: ComplaintStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_STYLES[status]} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOTS[status]}`} />
      {status}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel; className?: string }> = ({
  priority,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${PRIORITY_STYLES[priority]} ${className}`}
    >
      {priority}
    </span>
  );
};
