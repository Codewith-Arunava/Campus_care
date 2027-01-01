import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Wrench,
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { formatDate, getDepartmentName, isComplaintOverdue } from '../../utils/formatters';

export const StaffDashboard: React.FC = () => {
  const { complaints, activeDepartmentId, staffProfile } = useApp();
  const navigate = useNavigate();

  const deptTasks = complaints.filter((c) => c.assignedDepartmentId === activeDepartmentId);

  const total = deptTasks.length;
  const pending = deptTasks.filter((c) => ['Assigned', 'Reopened'].includes(c.status)).length;
  const inProgress = deptTasks.filter((c) => ['Accepted', 'In Progress'].includes(c.status)).length;
  const completed = deptTasks.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length;
  const urgent = deptTasks.filter(
    (c) => c.priority === 'Urgent' && !['Resolved', 'Closed'].includes(c.status)
  ).length;

  const upcomingDeadlines = deptTasks
    .filter((c) => !['Resolved', 'Closed'].includes(c.status))
    .sort((a, b) =>
      (a.expectedResolutionDate ?? '9999').localeCompare(b.expectedResolutionDate ?? '9999')
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            {getDepartmentName(activeDepartmentId)}
          </p>
          <h1 className="text-2xl font-bold text-navy-900">
            Staff Dashboard — {staffProfile.name}
          </h1>
          <p className="text-sm text-slate-500">
            Manage assigned campus maintenance tasks, update progress, and submit resolution proof.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/staff/tasks')}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-navy-800"
        >
          Open Task Queue
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Total Assigned" value={total} icon={ClipboardList} tone="navy" />
        <StatCard title="Pending Tasks" value={pending} icon={Clock} tone="amber" />
        <StatCard title="In Progress" value={inProgress} icon={Wrench} tone="slate" />
        <StatCard title="Completed" value={completed} icon={CheckCircle2} tone="teal" />
        <StatCard title="Urgent Tasks" value={urgent} icon={AlertOctagon} tone="rose" />
        <StatCard
          title="Upcoming Deadlines"
          value={upcomingDeadlines.length}
          icon={CalendarClock}
          tone="navy"
        />
      </div>

      {/* Upcoming Deadlines & Active Tasks */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Upcoming Deadlines</h2>
            <p className="text-xs text-slate-500">
              Active tasks ordered by expected completion date
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/staff/tasks')}
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            Manage all tasks →
          </button>
        </div>

        {upcomingDeadlines.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            No pending deadlines for {getDepartmentName(activeDepartmentId)}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {upcomingDeadlines.map((task) => {
              const overdue = isComplaintOverdue(task);
              return (
                <div
                  key={task.id}
                  onClick={() => navigate(`/staff/tasks?id=${task.id}`)}
                  className="flex cursor-pointer flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-navy-900">
                        {task.id}
                      </span>
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                      {overdue && (
                        <span className="rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                          OVERDUE
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-navy-900">
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {task.building} • {task.floorRoom}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">Expected Completion</p>
                    <p
                      className={`text-xs font-bold ${
                        overdue ? 'text-rose-600' : 'text-navy-900'
                      }`}
                    >
                      {formatDate(task.expectedResolutionDate)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
