import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, MessageSquare, Wrench, FileText, RotateCcw } from 'lucide-react';
import type { TimelineEvent } from '../../types';
import { formatDateTime } from '../../utils/formatters';

function getEventIcon(status: TimelineEvent['status']) {
  switch (status) {
    case 'Submitted':
      return FileText;
    case 'Resolved':
    case 'Closed':
      return CheckCircle2;
    case 'Delay Reported':
      return AlertTriangle;
    case 'Reopened':
      return RotateCcw;
    case 'In Progress':
    case 'Progress Update':
      return Wrench;
    case 'Remark':
      return MessageSquare;
    default:
      return Clock;
  }
}

function getEventColors(status: TimelineEvent['status']) {
  switch (status) {
    case 'Resolved':
    case 'Closed':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'Delay Reported':
    case 'Reopened':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'In Progress':
    case 'Progress Update':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    default:
      return 'bg-navy-50 text-navy-800 border-navy-100';
  }
}

export const ComplaintTimeline: React.FC<{ events: TimelineEvent[] }> = ({ events }) => {
  return (
    <div className="space-y-4">
      {events.map((ev, idx) => {
        const Icon = getEventIcon(ev.status);
        const colorCls = getEventColors(ev.status);
        const isLast = idx === events.length - 1;

        return (
          <div key={ev.id} className="relative flex gap-3.5">
            {!isLast && (
              <span
                className="absolute left-4 top-8 -bottom-4 w-px bg-slate-200 dark:bg-slate-700"
                aria-hidden="true"
              />
            )}
            <div
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${colorCls}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy-900 dark:text-slate-100">{ev.title}</p>
                <span className="text-xs text-slate-400">{formatDateTime(ev.timestamp)}</span>
              </div>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{ev.description}</p>
              <p className="mt-1 text-xs font-medium text-slate-400">
                By {ev.actor} ({ev.actorRole})
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
