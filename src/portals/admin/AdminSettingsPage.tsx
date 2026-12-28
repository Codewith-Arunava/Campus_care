import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminSettingsPage: React.FC = () => {
  const { adminSettings, updateAdminSettings, resetDemoData } = useApp();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Portal Settings</h1>
        <p className="text-sm text-slate-500">
          Configure SLA thresholds, workflow policies, and prototype demo data.
        </p>
      </div>

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-navy-900">Allow Students to Reopen Closed Complaints</p>
            <p className="text-xs text-slate-500">
              Permits students to reopen a closed complaint with a reason if an issue recurs.
            </p>
          </div>
          <input
            type="checkbox"
            checked={adminSettings.allowStudentReopen}
            onChange={(e) => updateAdminSettings({ allowStudentReopen: e.target.checked })}
            className="h-4.5 w-4.5 accent-teal-600"
          />
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-navy-900">Email &amp; In-App Escalation Alerts</p>
            <p className="text-xs text-slate-500">
              Notify administration and department heads when tasks approach SLA deadlines.
            </p>
          </div>
          <input
            type="checkbox"
            checked={adminSettings.emailAlertsEnabled}
            onChange={(e) => updateAdminSettings({ emailAlertsEnabled: e.target.checked })}
            className="h-4.5 w-4.5 accent-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold text-navy-900">Default Expected Resolution Window (Days)</p>
            <p className="text-xs text-slate-500">Suggested SLA days when assigning new complaints.</p>
          </div>
          <input
            type="number"
            min={1}
            max={14}
            value={adminSettings.defaultSlaDays}
            onChange={(e) =>
              updateAdminSettings({ defaultSlaDays: Math.max(1, Number(e.target.value) || 3) })
            }
            className="w-24 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-navy-900 focus:border-teal-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-5">
          <div>
            <p className="text-sm font-semibold text-navy-900">Reset Prototype Demo Data</p>
            <p className="text-xs text-slate-500">
              Restore the initial sample complaints and notifications in localStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
};
