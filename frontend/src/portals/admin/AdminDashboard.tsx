import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  Send,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../../components/common/StatCard';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { COMPLAINT_CATEGORIES } from '../../data/mockData';
import { formatDate, getDepartmentName, isComplaintOverdue } from '../../utils/formatters';

export const AdminDashboard: React.FC = () => {
  const { complaints, departments } = useApp();
  const navigate = useNavigate();

  const total = complaints.length;
  const newCount = complaints.filter((c) =>
    ['Submitted', 'Under Review', 'Reopened'].includes(c.status)
  ).length;
  const assignedCount = complaints.filter((c) =>
    ['Assigned', 'Accepted'].includes(c.status)
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter((c) =>
    ['Resolved', 'Closed'].includes(c.status)
  ).length;
  const overdueCount = complaints.filter((c) => isComplaintOverdue(c)).length;

  const categoryData = COMPLAINT_CATEGORIES.map((cat) => ({
    name: cat.split(' ')[0],
    fullName: cat,
    count: complaints.filter((c) => c.category === cat).length,
  }));

  const deptPerformanceData = departments.map((dept) => {
    const deptComplaints = complaints.filter((c) => c.assignedDepartmentId === dept.id);
    const resolved = deptComplaints.filter((c) =>
      ['Resolved', 'Closed'].includes(c.status)
    ).length;
    const active = deptComplaints.length - resolved;
    return {
      name: dept.name.replace(' Department', ''),
      Active: active,
      Resolved: resolved,
    };
  });

  const recentComplaints = [...complaints]
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Administration Dashboard</h1>
          <p className="text-sm text-slate-500">
            Campus-wide complaint intake, department assignment, and SLA monitoring.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/complaints')}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-navy-800"
        >
          Manage Complaints
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Total Received" value={total} icon={ClipboardList} tone="navy" />
        <StatCard title="New / Review" value={newCount} icon={Inbox} tone="amber" />
        <StatCard title="Assigned" value={assignedCount} icon={Send} tone="slate" />
        <StatCard title="In Progress" value={inProgressCount} icon={Wrench} tone="navy" />
        <StatCard title="Resolved" value={resolvedCount} icon={CheckCircle2} tone="teal" />
        <StatCard title="Overdue" value={overdueCount} icon={AlertTriangle} tone="rose" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Category-wise Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-navy-900">Category-Wise Complaints</h2>
            <p className="text-xs text-slate-500">Distribution of reported campus issues</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip
                  formatter={(value) => [value ?? 0, 'Complaints']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                />
                <Bar dataKey="count" fill="#0f2942" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department-wise Performance Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-navy-900">
              Department-Wise Performance
            </h2>
            <p className="text-xs text-slate-500">Active workload vs. resolved complaints</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deptPerformanceData}
                margin={{ top: 10, right: 12, left: -16, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Active" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Resolved" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Complaints Queue */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-navy-900">Latest Student Submissions</h2>
            <p className="text-xs text-slate-500">Click any complaint to review or assign</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/complaints')}
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            Open full queue →
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {recentComplaints.map((c) => {
            const overdue = isComplaintOverdue(c);
            return (
              <div
                key={c.id}
                onClick={() => navigate(`/admin/complaints?id=${c.id}`)}
                className="flex cursor-pointer flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-navy-900">{c.id}</span>
                    <StatusBadge status={c.status} />
                    <PriorityBadge priority={c.priority} />
                    {overdue && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                        <Clock className="h-3 w-3" />
                        Overdue
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-navy-900">{c.title}</p>
                  <p className="text-xs text-slate-500">
                    {c.studentName} ({c.studentRollNo}) • {c.building} •{' '}
                    {getDepartmentName(c.assignedDepartmentId)}
                  </p>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  {formatDate(c.submittedAt)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
