import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  FilePlus2,
  MapPin,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react';
import { ComplaintTimeline } from '../../components/common/ComplaintTimeline';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import type { Complaint, ComplaintStatus } from '../../types';
import { formatDate, getDepartmentName } from '../../utils/formatters';

export const MyComplaints: React.FC = () => {
  const {
    complaints,
    studentProfile,
    globalSearch,
    confirmResolution,
    reopenComplaint,
    adminSettings,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [localSearch, setLocalSearch] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [reopenTarget, setReopenTarget] = useState<Complaint | null>(null);
  const [reopenReason, setReopenReason] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<Complaint | null>(null);
  const [ratingValue, setRatingValue] = useState<number>(5);
  const [ratingFeedback, setRatingFeedback] = useState('');

  const myComplaints = complaints.filter((c) => c.studentId === studentProfile.id);

  useEffect(() => {
    const idParam = searchParams.get('id');
    if (idParam) {
      const found = myComplaints.find((c) => c.id === idParam);
      if (found) setSelectedComplaint(found);
    }
  }, [searchParams, complaints]);

  // Keep selectedComplaint synced with latest state
  const activeDetail = selectedComplaint
    ? myComplaints.find((c) => c.id === selectedComplaint.id) ?? null
    : null;

  const query = (localSearch || globalSearch).trim().toLowerCase();
  const filtered = myComplaints.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (!query) return true;
    return (
      c.id.toLowerCase().includes(query) ||
      c.title.toLowerCase().includes(query) ||
      c.building.toLowerCase().includes(query) ||
      c.category.toLowerCase().includes(query)
    );
  });

  const handleReopenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenTarget || !reopenReason.trim()) return;
    reopenComplaint(reopenTarget.id, reopenReason);
    setReopenReason('');
    setReopenTarget(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Complaints</h1>
          <p className="text-sm text-slate-500">
            Track status, view progress timelines, and verify completed repairs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/student/raise')}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-700"
        >
          <FilePlus2 className="h-4 w-4" />
          New Complaint
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by ID, title, or building..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-500">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ComplaintStatus)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="Submitted">Submitted</option>
            <option value="Under Review">Under Review</option>
            <option value="Assigned">Assigned</option>
            <option value="Accepted">Accepted</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
            <option value="Reopened">Reopened</option>
          </select>
        </div>
      </div>

      {/* Complaints Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching complaints"
          description="Try adjusting your search or status filter, or raise a new complaint."
          action={
            <button
              type="button"
              onClick={() => navigate('/student/raise')}
              className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
            >
              Raise a Complaint
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">Complaint ID</th>
                  <th className="px-4 py-3.5">Title &amp; Location</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-4 py-3.5">Assigned Dept</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
                      {c.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy-900 line-clamp-1">{c.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {c.category} • {c.building} ({c.floorRoom})
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {formatDate(c.submittedAt)}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {getDepartmentName(c.assignedDepartmentId)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {c.status === 'Resolved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmTarget(c);
                              setRatingValue(5);
                              setRatingFeedback('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirm
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedComplaint(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(activeDetail)}
        onClose={() => {
          setSelectedComplaint(null);
          if (searchParams.has('id')) {
            searchParams.delete('id');
            setSearchParams(searchParams);
          }
        }}
        title={activeDetail ? `${activeDetail.id} — ${activeDetail.title}` : ''}
        subtitle={
          activeDetail
            ? `${activeDetail.category} • Submitted ${formatDate(activeDetail.submittedAt)}`
            : ''
        }
        size="xl"
        footer={
          activeDetail && (
            <>
              {(activeDetail.status === 'Resolved' ||
                (activeDetail.status === 'Closed' && adminSettings.allowStudentReopen)) && (
                <button
                  type="button"
                  onClick={() => setReopenTarget(activeDetail)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reopen Complaint
                </button>
              )}
              {activeDetail.status === 'Resolved' && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmTarget(activeDetail);
                    setRatingValue(5);
                    setRatingFeedback('');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Resolution
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedComplaint(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </>
          )
        }
      >
        {activeDetail && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={activeDetail.status} />
              <PriorityBadge priority={activeDetail.priority} />
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-teal-600" />
                {activeDetail.building}, {activeDetail.floorRoom}
              </span>
              <span className="rounded-md bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-800">
                Dept: {getDepartmentName(activeDetail.assignedDepartmentId)}
              </span>
            </div>

            {/* Progress bar */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-navy-900">
                <span>Resolution Progress</span>
                <span>{activeDetail.progressPercent}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all"
                  style={{ width: `${activeDetail.progressPercent}%` }}
                />
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {activeDetail.description}
              </p>
            </div>

            {activeDetail.resolutionNotes && (
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-teal-800">
                  Department Resolution Notes
                </h4>
                <p className="mt-1 text-sm text-slate-700">{activeDetail.resolutionNotes}</p>
              </div>
            )}

            {(activeDetail.photoUrl || activeDetail.afterRepairPhotoUrl) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {activeDetail.photoUrl && (
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <p className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                      Submitted Photo
                    </p>
                    <img
                      src={activeDetail.photoUrl}
                      alt="Submitted issue"
                      className="h-48 w-full object-cover"
                    />
                  </div>
                )}
                {activeDetail.afterRepairPhotoUrl && (
                  <div className="overflow-hidden rounded-xl border border-teal-200">
                    <p className="border-b border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
                      After-Repair Photo
                    </p>
                    <img
                      src={activeDetail.afterRepairPhotoUrl}
                      alt="After repair"
                      className="h-48 w-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Progress Timeline
              </h4>
              <ComplaintTimeline events={activeDetail.timeline} />
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Resolution & Rating Modal */}
      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={`Confirm Resolution — ${confirmTarget?.id ?? ''}`}
        subtitle="Rate the repair quality to close this complaint."
        size="md"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!confirmTarget) return;
            await confirmResolution(confirmTarget.id, ratingValue, ratingFeedback);
            setConfirmTarget(null);
          }}
          className="space-y-4"
        >
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Satisfaction Rating
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingValue(star)}
                  className="rounded-lg p-1.5 transition-transform hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`h-7 w-7 ${
                      star <= ratingValue
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-semibold text-navy-900">{ratingValue} / 5</span>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Feedback (Optional)
            </label>
            <textarea
              rows={3}
              value={ratingFeedback}
              onChange={(e) => setRatingFeedback(e.target.value)}
              placeholder="Share any comments about the repair speed or quality..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm &amp; Close
            </button>
          </div>
        </form>
      </Modal>

      {/* Reopen Reason Modal */}
      <Modal
        open={Boolean(reopenTarget)}
        onClose={() => {
          setReopenTarget(null);
          setReopenReason('');
        }}
        title={`Reopen Complaint ${reopenTarget?.id ?? ''}`}
        subtitle="Please explain why the issue still needs attention."
        size="md"
      >
        <form onSubmit={handleReopenSubmit} className="space-y-4">
          <textarea
            rows={4}
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="e.g., The leak resumed after 2 hours..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
            required
          />
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setReopenTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Submit Reopen Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
