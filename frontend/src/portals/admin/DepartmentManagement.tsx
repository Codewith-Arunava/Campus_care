import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Mail, Phone, Users, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isComplaintOverdue } from '../../utils/formatters';

export const DepartmentManagement: React.FC = () => {
  const { departments, complaints } = useApp();
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Department Management</h1>
        <p className="text-sm text-slate-500">
          Monitor campus service departments, staff capacity, SLA targets, and active workloads.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {departments.map((dept) => {
          const deptComplaints = complaints.filter((c) => c.assignedDepartmentId === dept.id);
          const resolved = deptComplaints.filter((c) =>
            ['Resolved', 'Closed'].includes(c.status)
          ).length;
          const active = deptComplaints.length - resolved;
          const overdue = deptComplaints.filter((c) => isComplaintOverdue(c)).length;

          return (
            <div
              key={dept.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-navy-900">{dept.name}</h2>
                    <p className="text-xs font-medium text-teal-700">Head: {dept.headName}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800">
                    <Users className="h-3.5 w-3.5" />
                    {dept.staffCount} Staff
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{dept.description}</p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-lg font-bold text-navy-900">{active}</p>
                    <p className="text-[11px] text-slate-500">Active</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-teal-700">{resolved}</p>
                    <p className="text-[11px] text-slate-500">Resolved</p>
                  </div>
                  <div>
                    <p className={`text-lg font-bold ${overdue > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                      {overdue}
                    </p>
                    <p className="text-[11px] text-slate-500">Overdue</p>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-teal-600" />
                    SLA Target: <span className="font-semibold">{dept.slaHours} hours</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {dept.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {dept.phone}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/admin/complaints?dept=${dept.id}`)}
                className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-slate-50"
              >
                View Department Complaints
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
