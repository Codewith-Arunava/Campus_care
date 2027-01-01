import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { formatDate, getDepartmentName } from '../../utils/formatters';

export const CompletedTasks: React.FC = () => {
  const { complaints, activeDepartmentId } = useApp();

  const completed = complaints.filter(
    (c) =>
      c.assignedDepartmentId === activeDepartmentId &&
      ['Resolved', 'Closed'].includes(c.status)
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Completed Tasks</h1>
        <p className="text-sm text-slate-500">
          Resolved and student-verified tasks for {getDepartmentName(activeDepartmentId)}.
        </p>
      </div>

      {completed.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No completed tasks yet"
          description="Tasks marked as Resolved or Closed by students will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {completed.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-navy-900">{c.id}</span>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
              <h2 className="mt-2 text-base font-semibold text-navy-900">{c.title}</h2>
              <p className="mt-1 text-xs text-slate-500">
                {c.building} • {c.floorRoom} • Resolved {formatDate(c.resolvedAt ?? c.updatedAt)}
              </p>
              {c.resolutionNotes && (
                <p className="mt-3 rounded-lg bg-teal-50/70 p-3 text-xs text-slate-700">
                  <span className="font-semibold text-teal-800">Resolution:</span>{' '}
                  {c.resolutionNotes}
                </p>
              )}
              {c.afterRepairPhotoUrl && (
                <img
                  src={c.afterRepairPhotoUrl}
                  alt="After repair"
                  className="mt-3 h-36 w-full rounded-lg border border-slate-200 object-cover"
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
