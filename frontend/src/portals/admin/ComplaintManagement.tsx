import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Eye,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Search,
  User,
} from 'lucide-react';
import { ComplaintTimeline } from '../../components/common/ComplaintTimeline';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { COMPLAINT_CATEGORIES } from '../../data/mockData';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintStatus,
  DepartmentId,
  PriorityLevel,
} from '../../types';
import { formatDate, getDepartmentName, isComplaintOverdue } from '../../utils/formatters';

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const ComplaintManagement: React.FC = () => {
  const {
    complaints,
    departments,
    globalSearch,
    reviewComplaint,
    assignComplaint,
    addAdminRemark,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplaintStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ComplaintCategory>('ALL');
  const [deptFilter, setDeptFilter] = useState<'ALL' | 'UNASSIGNED' | DepartmentId>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest');

  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Assignment form state inside modal
  const [assignDept, setAssignDept] = useState<DepartmentId>('maintenance');
  const [assignPriority, setAssignPriority] = useState<PriorityLevel>('Medium');
  const [expectedDate, setExpectedDate] = useState('');
  const [remarkInput, setRemarkInput] = useState('');

  useEffect(() => {
    const idParam = searchParams.get('id');
    const deptParam = searchParams.get('dept');
    if (idParam) setSelectedId(idParam);
    if (deptParam) setDeptFilter(deptParam as DepartmentId);
  }, [searchParams]);

  const activeComplaint: Complaint | null = selectedId
    ? complaints.find((c) => c.id === selectedId) ?? null
    : null;

  useEffect(() => {
    if (activeComplaint) {
      setAssignDept(activeComplaint.assignedDepartmentId ?? 'maintenance');
      setAssignPriority(activeComplaint.priority);
      const defaultDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
      setExpectedDate(activeComplaint.expectedResolutionDate ?? defaultDate);
      setRemarkInput('');
    }
  }, [activeComplaint?.id]);

  const query = (localSearch || globalSearch).trim().toLowerCase();

  const filtered = complaints
    .filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (deptFilter === 'UNASSIGNED' && c.assignedDepartmentId) return false;
      if (deptFilter !== 'ALL' && deptFilter !== 'UNASSIGNED' && c.assignedDepartmentId !== deptFilter) {
        return false;
      }
      if (!query) return true;
      return (
        c.id.toLowerCase().includes(query) ||
        c.title.toLowerCase().includes(query) ||
        c.studentName.toLowerCase().includes(query) ||
        c.building.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
      }
      if (sortBy === 'priority') {
        return PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority];
      }
      return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
    });

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeComplaint || !expectedDate) return;
    assignComplaint({
      complaintId: activeComplaint.id,
      departmentId: assignDept,
      priority: assignPriority,
      expectedResolutionDate: expectedDate,
      adminRemarks: remarkInput,
    });
    setRemarkInput('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Complaint Management</h1>
        <p className="text-sm text-slate-500">
          Review student submissions, set priorities, assign departments, and monitor progress.
        </p>
      </div>

      {/* Search, Filter & Sort Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-2 xl:grid-cols-5">
        <div className="relative xl:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search ID, title, student, or building..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none"
          />
        </div>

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

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ComplaintCategory)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-500 focus:outline-none"
        >
          <option value="ALL">All Categories</option>
          {COMPLAINT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            value={deptFilter}
            onChange={(e) =>
              setDeptFilter(e.target.value as 'ALL' | 'UNASSIGNED' | DepartmentId)
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="ALL">All Depts</option>
            <option value="UNASSIGNED">Unassigned</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="priority">Priority</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No complaints match your filters"
          description="Adjust your search criteria or reset filters to view all campus complaints."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Complaint &amp; Location</th>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  const overdue = isComplaintOverdue(c);
                  return (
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
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        <p className="font-medium text-navy-900">{c.studentName}</p>
                        <p className="text-slate-500">{c.studentRollNo}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {getDepartmentName(c.assignedDepartmentId)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={c.status} />
                          {overdue && (
                            <span
                              title="Past expected resolution date"
                              className="inline-flex items-center rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700"
                            >
                              OVERDUE
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedId(c.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review / Assign
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Review & Assignment Modal */}
      <Modal
        open={Boolean(activeComplaint)}
        onClose={() => {
          setSelectedId(null);
          if (searchParams.has('id')) {
            searchParams.delete('id');
            setSearchParams(searchParams);
          }
        }}
        title={activeComplaint ? `${activeComplaint.id} — ${activeComplaint.title}` : ''}
        subtitle={
          activeComplaint
            ? `${activeComplaint.category} • Submitted ${formatDate(activeComplaint.submittedAt)}`
            : ''
        }
        size="xl"
      >
        {activeComplaint && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={activeComplaint.status} />
                <PriorityBadge priority={activeComplaint.priority} />
                {isComplaintOverdue(activeComplaint) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                    <Clock className="h-3.5 w-3.5" />
                    Overdue (Due {activeComplaint.expectedResolutionDate})
                  </span>
                )}
              </div>

              {activeComplaint.status === 'Submitted' && (
                <button
                  type="button"
                  onClick={() => reviewComplaint(activeComplaint.id)}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  Mark Under Review
                </button>
              )}
            </div>

            {/* Student & Location Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Student Details
                </p>
                <div className="mt-2 space-y-1 text-sm">
                  <p className="flex items-center gap-2 font-semibold text-navy-900">
                    <User className="h-4 w-4 text-teal-600" />
                    {activeComplaint.studentName} ({activeComplaint.studentRollNo})
                  </p>
                  <p className="flex items-center gap-2 text-xs text-slate-600">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {activeComplaint.studentEmail}
                  </p>
                  <p className="flex items-center gap-2 text-xs text-slate-600">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {activeComplaint.studentPhone}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Location &amp; Schedule
                </p>
                <div className="mt-2 space-y-1 text-sm">
                  <p className="flex items-center gap-2 font-semibold text-navy-900">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    {activeComplaint.building}
                  </p>
                  <p className="text-xs text-slate-600 pl-6">{activeComplaint.floorRoom}</p>
                  <p className="flex items-center gap-2 text-xs text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Expected Resolution:{' '}
                    <span className="font-semibold text-navy-900">
                      {activeComplaint.expectedResolutionDate ?? 'Not set'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Complaint Description
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {activeComplaint.description}
              </p>
            </div>

            {/* Photos */}
            {(activeComplaint.photoUrl || activeComplaint.afterRepairPhotoUrl) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {activeComplaint.photoUrl && (
                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <p className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
                      Uploaded Photograph
                    </p>
                    <img
                      src={activeComplaint.photoUrl}
                      alt="Submitted"
                      className="h-44 w-full object-cover"
                    />
                  </div>
                )}
                {activeComplaint.afterRepairPhotoUrl && (
                  <div className="overflow-hidden rounded-xl border border-teal-200">
                    <p className="border-b border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
                      After-Repair Photograph
                    </p>
                    <img
                      src={activeComplaint.afterRepairPhotoUrl}
                      alt="After repair"
                      className="h-44 w-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Assignment & Priority Form */}
            <form
              onSubmit={handleAssignSubmit}
              className="space-y-4 rounded-xl border border-teal-200 bg-teal-50/40 p-4"
            >
              <h4 className="text-sm font-semibold text-navy-900">
                {activeComplaint.assignedDepartmentId
                  ? 'Reassign Department & Update SLA'
                  : 'Assign Department & Set Priority'}
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Department
                  </label>
                  <select
                    value={assignDept}
                    onChange={(e) => setAssignDept(e.target.value as DepartmentId)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Priority Level
                  </label>
                  <select
                    value={assignPriority}
                    onChange={(e) => setAssignPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Expected Resolution Date
                  </label>
                  <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Administrative Remarks
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={remarkInput}
                    onChange={(e) => setRemarkInput(e.target.value)}
                    placeholder="Add instructions or remarks for the department..."
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (remarkInput.trim()) {
                        addAdminRemark(activeComplaint.id, remarkInput);
                        setRemarkInput('');
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Save Remark Only
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
                  >
                    {activeComplaint.assignedDepartmentId ? 'Update / Reassign' : 'Assign Task'}
                  </button>
                </div>
              </div>
            </form>

            {/* Timeline */}
            <div>
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Complaint Timeline
              </h4>
              <ComplaintTimeline events={activeComplaint.timeline} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
