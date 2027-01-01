import React from 'react';
import { Clock, HelpCircle, Mail, Phone, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const HelpAndSupport: React.FC = () => {
  const { departments } = useApp();

  const faqs = [
    {
      q: 'How long does it take for a complaint to be assigned?',
      a: 'Administration reviews new complaints within 4 working hours and assigns them to the appropriate campus department with an expected resolution date.',
    },
    {
      q: 'What happens after a department marks my complaint as Resolved?',
      a: 'You receive a notification to inspect the fix. You can either click "Confirm Resolution" to close it or "Reopen Complaint" with a reason if the problem persists.',
    },
    {
      q: 'How should I report an urgent electrical or water emergency?',
      a: 'Submit a complaint with clear location details and call the 24/7 Campus Emergency Desk below for immediate on-site dispatch.',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Help &amp; Support</h1>
        <p className="text-sm text-slate-500">
          Department contacts, SLA response commitments, and frequently asked questions.
        </p>
      </div>

      {/* Emergency Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
          <div>
            <h2 className="text-base font-semibold text-rose-900">
              24/7 Campus Emergency Maintenance Desk
            </h2>
            <p className="text-sm text-rose-700">
              For sparking switchboards, major water bursts, or safety hazards, call immediately.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-bold text-rose-700 shadow-xs">
          <Phone className="h-4 w-4" />
          +91 1800-220-9911
        </div>
      </div>

      {/* Department Directory */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {departments.map((d) => (
          <div
            key={d.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <h3 className="text-base font-semibold text-navy-900">{d.name}</h3>
            <p className="mt-1 text-xs text-slate-500">{d.description}</p>
            <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-teal-600" />
                Standard SLA: <span className="font-semibold">{d.slaHours} hours</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-teal-600" />
                {d.email}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-teal-600" />
                {d.phone}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* FAQs */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
          <HelpCircle className="h-5 w-5 text-teal-600" />
          Frequently Asked Questions
        </h2>
        <div className="mt-4 divide-y divide-slate-100">
          {faqs.map((f) => (
            <div key={f.q} className="py-3.5 first:pt-0 last:pb-0">
              <p className="text-sm font-semibold text-navy-900">{f.q}</p>
              <p className="mt-1 text-sm text-slate-600">{f.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
