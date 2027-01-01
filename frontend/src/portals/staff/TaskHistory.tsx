import React from 'react';
import { History } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { useApp } from '../../context/AppContext';
import { formatDateTime, getDepartmentName } from '../../utils/formatters';

export const TaskHistory: React.FC = () => {
  const { complaints, activeDepartmentId } = useApp();

  const deptEvents = complaints
    .filter((c) => c.assignedDepartmentId === activeDepartmentId)
    .flatMap((c) =>
      c.timeline.map((ev) => ({
        ...ev,
        complaintId: c.id,
        complaintTitle: c.title,
      }))
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Task History</h1>
        <p className="text-sm text-slate-500">
          Chronological activity log for {getDepartmentName(activeDepartmentId)}.
        </p>
      </div>

      {deptEvents.length === 0 ? (
        <EmptyState
          icon={History}
          title="No task history available"
          description="Activity logs for this department will appear here as tasks progress."
        />
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-xs">
          {deptEvents.map((ev) => (
            <div key={ev.id} className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs font-semibold text-navy-800">
                    {ev.complaintId}
                  </span>
                  <span className="text-sm font-semibold text-navy-900">{ev.title}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{ev.description}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {ev.complaintTitle} • Actor: {ev.actor}
                </p>
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap">
                {formatDateTime(ev.timestamp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
