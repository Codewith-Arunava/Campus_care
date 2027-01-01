import React from 'react';
import { BadgeCheck, Clock, Mail, Phone, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDepartmentName } from '../../utils/formatters';

export const StaffProfile: React.FC = () => {
  const { staffProfile, activeDepartmentId } = useApp();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Staff Profile</h1>
        <p className="text-sm text-slate-500">Department technician account and shift details.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="bg-gradient-to-r from-navy-900 to-navy-800 px-6 py-8 text-white">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500 text-xl font-bold text-white">
              {staffProfile.avatarInitials}
            </div>
            <div>
              <h2 className="text-xl font-bold">{staffProfile.name}</h2>
              <p className="text-sm text-teal-300">{staffProfile.designation}</p>
              <p className="mt-0.5 text-xs text-slate-300">
                {getDepartmentName(activeDepartmentId)} • {staffProfile.employeeId}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Mail className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email</p>
              <p className="mt-0.5 text-sm font-medium text-navy-900">{staffProfile.email}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Phone className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Phone</p>
              <p className="mt-0.5 text-sm font-medium text-navy-900">{staffProfile.phone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Clock className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Shift</p>
              <p className="mt-0.5 text-sm font-medium text-navy-900">{staffProfile.shift}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Wrench className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Department
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-navy-900">
                {getDepartmentName(activeDepartmentId)}
                <BadgeCheck className="h-4 w-4 text-teal-600" />
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
