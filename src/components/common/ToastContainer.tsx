import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((t) => {
        const iconMap = {
          success: <CheckCircle2 className="h-5 w-5 text-teal-600" />,
          error: <AlertCircle className="h-5 w-5 text-rose-600" />,
          warning: <AlertTriangle className="h-5 w-5 text-amber-600" />,
          info: <Info className="h-5 w-5 text-navy-700" />,
        };
        const borderMap = {
          success: 'border-teal-200 bg-white dark:border-teal-800 dark:bg-slate-900',
          error: 'border-rose-200 bg-white dark:border-rose-800 dark:bg-slate-900',
          warning: 'border-amber-200 bg-white dark:border-amber-800 dark:bg-slate-900',
          info: 'border-navy-100 bg-white dark:border-slate-700 dark:bg-slate-900',
        };

        return (
          <div
            key={t.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${borderMap[t.type]}`}
          >
            <div className="mt-0.5 shrink-0">{iconMap[t.type]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-navy-900 dark:text-slate-100">{t.title}</p>
              {t.message && <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{t.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
