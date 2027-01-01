import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Wrench,
} from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { formatDate, getDepartmentName } from '../../utils/formatters';

export const StudentDashboard: React.FC = () => {
  const { complaints, studentProfile } = useApp();
  const navigate = useNavigate();

  const myComplaints = complaints.filter((c) => c.studentId === studentProfile.id);

  const total = myComplaints.length;
  const pending = myComplaints.filter((c) =>
    ['Submitted', 'Under Review', 'Assigned', 'Reopened'].includes(c.status)
  ).length;
  const inProgress = myComplaints.filter((c) =>
    ['Accepted', 'In Progress'].includes(c.status)
  ).length;
  const resolved = myComplaints.filter((c) =>
    ['Resolved', 'Closed'].includes(c.status)
  ).length;

  const awaitingConfirmation = myComplaints.filter((c) => c.status === 'Resolved');
  const recentActivity = [...myComplaints]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-navy-100 bg-gradient-to-r from-navy-900 to-navy-800 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
            Student Support Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Welcome back, {studentProfile.name}
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            {studentProfile.department} • {studentProfile.semester} • {studentProfile.hostelBlock}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/student/raise')}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-600"
        >
          <FilePlus2 className="h-4.5 w-4.5" />
          Raise a Complaint
        </button>
      </div>

      {/* Action needed banner for resolved complaints awaiting student verification */}
      {awaitingConfirmation.length > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <p className="text-sm font-semibold text-navy-900">
                {awaitingConfirmation.length} complaint
                {awaitingConfirmation.length > 1 ? 's' : ''} marked Resolved — verification
                required
              </p>
              <p className="text-xs text-slate-600">
                Please inspect the repair and confirm resolution or reopen with a reason if the
                issue persists.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/complaints')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Verify Now
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Complaints"
          value={total}
          subtitle="All submitted requests"
          icon={ClipboardList}
          tone="navy"
          onClick={() => navigate('/student/complaints')}
        />
        <StatCard
          title="Pending"
          value={pending}
          subtitle="Submitted or assigned"
          icon={Clock}
          tone="amber"
          onClick={() => navigate('/student/complaints')}
        />
        <StatCard
          title="In-Progress"
          value={inProgress}
          subtitle="Actively being resolved"
          icon={Wrench}
          tone="slate"
          onClick={() => navigate('/student/complaints')}
        />
        <StatCard
          title="Resolved & Closed"
          value={resolved}
          subtitle="Completed requests"
          icon={CheckCircle2}
          tone="teal"
          onClick={() => navigate('/student/complaints')}
        />
      </div>

      {/* Recent Complaint Activity */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Recent Complaint Activity</h2>
            <p className="text-xs text-slate-500">Latest updates on your submitted issues</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/complaints')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
          >
            View all complaints
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {recentActivity.map((c) => (
            <div
              key={c.id}
              onClick={() => navigate(`/student/complaints?id=${c.id}`)}
              className="flex cursor-pointer flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs font-semibold text-navy-800">
                    {c.id}
                  </span>
                  <StatusBadge status={c.status} />
                  <PriorityBadge priority={c.priority} />
                </div>
                <p className="mt-1.5 truncate text-sm font-semibold text-navy-900">{c.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {c.building} • {c.floorRoom} • Assigned:{' '}
                  <span className="font-medium text-slate-700">
                    {getDepartmentName(c.assignedDepartmentId)}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-4 text-right">
                <div>
                  <p className="text-xs font-medium text-slate-500">Updated</p>
                  <p className="text-xs font-semibold text-navy-900">{formatDate(c.updatedAt)}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
