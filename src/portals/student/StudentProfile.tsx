import React from 'react';
import { Building2, Mail, Phone, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const StudentProfile: React.FC = () => {
  const { studentProfile, complaints } = useApp();
  const myCount = complaints.filter((c) => c.studentId === studentProfile.id).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Student Profile</h1>
        <p className="text-sm text-slate-500">Your campus identity and contact information.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="bg-gradient-to-r from-navy-900 to-navy-800 px-6 py-8 text-white">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500 text-xl font-bold text-white shadow-sm">
              {studentProfile.avatarInitials}
            </div>
            <div>
              <h2 className="text-xl font-bold">{studentProfile.name}</h2>
              <p className="text-sm text-teal-300">
                {studentProfile.rollNo} • {studentProfile.semester}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">{studentProfile.department}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Mail className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Campus Email
              </p>
              <p className="mt-0.5 text-sm font-medium text-navy-900">{studentProfile.email}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Phone className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Phone Number
              </p>
              <p className="mt-0.5 text-sm font-medium text-navy-900">{studentProfile.phone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <Building2 className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Residence / Block
              </p>
              <p className="mt-0.5 text-sm font-medium text-navy-900">
                {studentProfile.hostelBlock}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <UserCheck className="mt-0.5 h-5 w-5 text-teal-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Complaints Filed
              </p>
              <p className="mt-0.5 text-sm font-medium text-navy-900">{myCount} total</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
