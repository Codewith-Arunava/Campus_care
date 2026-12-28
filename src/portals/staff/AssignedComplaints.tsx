import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  ImagePlus,
  MapPin,
  Play,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { ComplaintTimeline } from '../../components/common/ComplaintTimeline';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import type { Complaint } from '../../types';
import { formatDate, getDepartmentName, isComplaintOverdue } from '../../utils/formatters';

export const AssignedComplaints: React.FC = () => {
  const {
    complaints,
    activeDepartmentId,
    globalSearch,
    acceptTask,
    startWork,
    updateTaskProgress,
    reportDelay,
    resolveTask,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [showAllDepts, setShowAllDepts] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Task action states
  const [progressInput, setProgressInput] = useState(50);
  const [workRemarks, setWorkRemarks] = useState('');
  const [delayReason, setDelayReason] = useState('');
  const [revisedDate, setRevisedDate] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [afterPhotoUrl, setAfterPhotoUrl] = useState<string | undefined>(undefined);
  const [actionTab, setActionTab] = useState<'progress' | 'delay' | 'resolve'>('progress');

  useEffect(() => {
    const idParam = searchParams.get('id');
    if (idParam) setSelectedId(idParam);
  }, [searchParams]);

  const activeTask: Complaint | null = selectedId
    ? complaints.find((c) => c.id === selectedId) ?? null
    : null;

  useEffect(() => {
    if (activeTask) {
      setProgressInput(activeTask.progressPercent);
      setWorkRemarks(activeTask.workRemarks ?? '');
      setDelayReason('');
      setRevisedDate(activeTask.expectedResolutionDate ?? '');
      setResolutionNotes(activeTask.resolutionNotes ?? '');
      setAfterPhotoUrl(activeTask.afterRepairPhotoUrl);
      setActionTab('progress');
    }
  }, [activeTask?.id]);

  const query = globalSearch.trim().toLowerCase();

  const tasks = complaints.filter((c) => {
    if (!c.assignedDepartmentId) return false;
    if (!showAllDepts && c.assignedDepartmentId !== activeDepartmentId) return false;
    if (['Resolved', 'Closed'].includes(c.status)) return false;
    if (!query) return true;
    return (
      c.id.toLowerCase().includes(query) ||
      c.title.toLowerCase().includes(query) ||
      c.building.toLowerCase().includes(query)
    );
  });

  const handleAfterPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAfterPhotoUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Assigned Complaints</h1>
          <p className="text-sm text-slate-500">
            Active tasks for{' '}
            <span className="font-semibold text-teal-700">
              {showAllDepts ? 'All Departments' : getDepartmentName(activeDepartmentId)}
            </span>
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 shadow-xs">
          <input
            type="checkbox"
            checked={showAllDepts}
            onChange={(e) => setShowAllDepts(e.target.checked)}
            className="h-4 w-4 accent-teal-600"
          />
          Show all departments
        </label>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title="No active tasks in this queue"
          description="All assigned tasks for this department are currently resolved or closed."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">Complaint ID</th>
                  <th className="px-4 py-3.5">Issue &amp; Location</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Assigned Date</th>
                  <th className="px-4 py-3.5">Expected Completion</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const overdue = isComplaintOverdue(task);
                  return (
                    <tr key={task.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
                        {task.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-navy-900 line-clamp-1">{task.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {task.building} • {task.floorRoom}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(task.assignedDate)}
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        <span className={overdue ? 'font-bold text-rose-600' : 'text-slate-700'}>
                          {formatDate(task.expectedResolutionDate)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {(task.status === 'Assigned' || task.status === 'Reopened') && (
                            <button
                              type="button"
                              onClick={() => acceptTask(task.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                              Accept
                            </button>
                          )}
                          {task.status === 'Accepted' && (
                            <button
                              type="button"
                              onClick={() => startWork(task.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Start Work
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedId(task.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Manage
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Task Management Modal */}
      <Modal
        open={Boolean(activeTask)}
        onClose={() => {
          setSelectedId(null);
          if (searchParams.has('id')) {
            searchParams.delete('id');
            setSearchParams(searchParams);
          }
        }}
        title={activeTask ? `${activeTask.id} — ${activeTask.title}` : ''}
        subtitle={
          activeTask
            ? `${getDepartmentName(activeTask.assignedDepartmentId)} • Due ${formatDate(
                activeTask.expectedResolutionDate
              )}`
            : ''
        }
        size="xl"
      >
        {activeTask && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={activeTask.status} />
                <PriorityBadge priority={activeTask.priority} />
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" />
                  {activeTask.building}, {activeTask.floorRoom}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {(activeTask.status === 'Assigned' || activeTask.status === 'Reopened') && (
                  <button
                    type="button"
                    onClick={() => acceptTask(activeTask.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Accept Task
                  </button>
                )}
                {activeTask.status === 'Accepted' && (
                  <button
                    type="button"
                    onClick={() => startWork(activeTask.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Start Work
                  </button>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Issue Description
              </h4>
              <p className="mt-1 text-sm text-slate-700">{activeTask.description}</p>
              {activeTask.adminRemarks && (
                <p className="mt-2 rounded-lg border border-navy-100 bg-navy-50 px-3 py-2 text-xs text-navy-800">
                  <span className="font-semibold">Admin Remarks:</span> {activeTask.adminRemarks}
                </p>
              )}
              {activeTask.reopenReason && (
                <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <span className="font-semibold">Reopened Reason:</span> {activeTask.reopenReason}
                </p>
              )}
            </div>

            {activeTask.photoUrl && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <p className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  Student Uploaded Photo
                </p>
                <img
                  src={activeTask.photoUrl}
                  alt="Reported issue"
                  className="max-h-52 w-full object-contain bg-slate-50"
                />
              </div>
            )}

            {/* Task Action Tabs */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setActionTab('progress')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    actionTab === 'progress'
                      ? 'bg-navy-900 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Update Progress &amp; Remarks
                </button>
                <button
                  type="button"
                  onClick={() => setActionTab('delay')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    actionTab === 'delay'
                      ? 'bg-amber-600 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Report Delay
                </button>
                <button
                  type="button"
                  onClick={() => setActionTab('resolve')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    actionTab === 'resolve'
                      ? 'bg-teal-600 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Mark Resolved
                </button>
              </div>

              {actionTab === 'progress' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateTaskProgress(activeTask.id, progressInput, workRemarks);
                  }}
                  className="space-y-3"
                >
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-navy-900">
                      <span>Completion Progress</span>
                      <span>{progressInput}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={95}
                      step={5}
                      value={progressInput}
                      onChange={(e) => setProgressInput(Number(e.target.value))}
                      className="mt-1.5 w-full accent-teal-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Work Remarks
                    </label>
                    <textarea
                      rows={2}
                      value={workRemarks}
                      onChange={(e) => setWorkRemarks(e.target.value)}
                      placeholder="Describe work completed so far or parts ordered..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                    >
                      Save Progress Update
                    </button>
                  </div>
                </form>
              )}

              {actionTab === 'delay' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!delayReason.trim()) return;
                    reportDelay(activeTask.id, delayReason, revisedDate);
                    setDelayReason('');
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Delay Reason <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={2}
                      value={delayReason}
                      onChange={(e) => setDelayReason(e.target.value)}
                      placeholder="e.g., Replacement spare part awaiting vendor delivery..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Revised Expected Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={revisedDate}
                      onChange={(e) => setRevisedDate(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Submit Delay Report
                    </button>
                  </div>
                </form>
              )}

              {actionTab === 'resolve' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    resolveTask(activeTask.id, resolutionNotes, afterPhotoUrl);
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Resolution Notes <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Summarize the repair performed and verification checks..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      After-Repair Photograph (Optional)
                    </label>
                    {!afterPhotoUrl ? (
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-4 text-xs font-medium text-slate-600 hover:border-teal-500">
                        <ImagePlus className="h-4 w-4 text-teal-600" />
                        Upload after-repair photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAfterPhoto}
                          className="hidden"
                        />
                      </label>
                    ) : (
                      <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <img
                          src={afterPhotoUrl}
                          alt="After repair preview"
                          className="max-h-40 w-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setAfterPhotoUrl(undefined)}
                          className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-white/95 px-2 py-1 text-xs font-semibold text-rose-600 shadow-xs"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Complaint as Resolved
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Task Timeline
              </h4>
              <ComplaintTimeline events={activeTask.timeline} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
