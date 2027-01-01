import React from 'react';
import { Download, Star } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { exportComplaintsToCsv } from '../../utils/formatters';

const PIE_COLORS = ['#0f2942', '#0d9488', '#f59e0b', '#0284c7', '#e11d48', '#10b981', '#6366f1', '#64748b'];

export const ReportsAndAnalytics: React.FC = () => {
  const { complaints, departments } = useApp();

  const statusCounts = complaints.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1;
    return acc;
  }, {});

  const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  const priorityData = (['Low', 'Medium', 'High', 'Urgent'] as const).map((p) => ({
    name: p,
    count: complaints.filter((c) => c.priority === p).length,
  }));

  const deptResolutionRate = departments.map((d) => {
    const all = complaints.filter((c) => c.assignedDepartmentId === d.id);
    const done = all.filter((c) => ['Resolved', 'Closed'].includes(c.status)).length;
    const rate = all.length > 0 ? Math.round((done / all.length) * 100) : 0;
    return {
      name: d.name.replace(' Department', ''),
      Rate: rate,
      Total: all.length,
    };
  });

  const ratedComplaints = complaints.filter((c) => typeof c.rating === 'number');
  const avgRating =
    ratedComplaints.length > 0
      ? (ratedComplaints.reduce((sum, c) => sum + (c.rating ?? 0), 0) / ratedComplaints.length).toFixed(1)
      : '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Reports &amp; Analytics</h1>
          <p className="text-sm text-slate-500">
            Visual breakdown of complaint statuses, priorities, satisfaction ratings, and department resolution rates.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2">
            <Star className="h-4.5 w-4.5 fill-amber-400 text-amber-500" />
            <div className="text-xs">
              <span className="font-bold text-navy-900">{avgRating} / 5</span>
              <span className="ml-1 text-slate-500">({ratedComplaints.length} ratings)</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => exportComplaintsToCsv(complaints)}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-700"
          >
            <Download className="h-4 w-4" />
            Export CSV Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-navy-900">Status Distribution</h2>
          <p className="mb-4 text-xs text-slate-500">Current lifecycle stage of all complaints</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {statusData.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-navy-900">Priority Breakdown</h2>
          <p className="mb-4 text-xs text-slate-500">Complaints grouped by urgency level</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-navy-900">
          Department Resolution Rate (%)
        </h2>
        <p className="mb-4 text-xs text-slate-500">
          Percentage of assigned complaints marked Resolved or Closed
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={deptResolutionRate} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip formatter={(val) => [`${val ?? 0}%`, 'Resolution Rate']} />
              <Bar dataKey="Rate" fill="#0f2942" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
