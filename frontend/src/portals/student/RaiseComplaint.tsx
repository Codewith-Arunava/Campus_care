import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Send, Trash2, ArrowLeft } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CAMPUS_BUILDINGS, COMPLAINT_CATEGORIES } from '../../data/mockData';
import type { ComplaintCategory } from '../../types';

export const RaiseComplaint: React.FC = () => {
  const { generateNextComplaintId, submitComplaint, uploadPhoto } = useApp();
  const navigate = useNavigate();

  const nextId = generateNextComplaintId();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>(COMPLAINT_CATEGORIES[0]);
  const [building, setBuilding] = useState(CAMPUS_BUILDINGS[0]);
  const [floorRoom, setFloorRoom] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Please select an image smaller than 5 MB.');
      return;
    }
    setUploading(true);
    setError('');
    const uploadedUrl = await uploadPhoto(file);
    setUploading(false);
    if (uploadedUrl) {
      setPhotoUrl(uploadedUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !floorRoom.trim() || !description.trim()) {
      setError('Please fill in all required fields before submitting.');
      return;
    }
    const created = await submitComplaint({
      title,
      category,
      building,
      floorRoom,
      description,
      photoUrl,
    });
    if (created) {
      navigate('/student/complaints');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/student')}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </button>
          <h1 className="text-2xl font-bold text-navy-900">Raise a Complaint</h1>
          <p className="text-sm text-slate-500">
            Report a campus facility, equipment, or maintenance issue for prompt resolution.
          </p>
        </div>
        <div className="hidden rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-right sm:block">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
            Auto-Generated ID
          </p>
          <p className="font-mono text-sm font-bold text-navy-900">{nextId}</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy-900">
            Complaint Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Broken ceiling fan in Lecture Hall 302"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy-900">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy-900">
              Building Name <span className="text-rose-500">*</span>
            </label>
            <select
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-500 focus:outline-none"
            >
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy-900">
            Floor &amp; Room Number <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={floorRoom}
            onChange={(e) => setFloorRoom(e.target.value)}
            placeholder="e.g., 2nd Floor, Room 204"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy-900">
            Detailed Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue clearly, including when it started and any safety concerns..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
            required
          />
        </div>

        {/* Optional Photo Upload with Preview */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy-900">
            Attach Photograph <span className="text-xs font-normal text-slate-400">(Optional)</span>
          </label>

          {!photoUrl ? (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/30">
              <ImagePlus className="h-7 w-7 text-slate-400" />
              <span className="mt-2 text-sm font-medium text-navy-900">
                {uploading ? 'Uploading image...' : 'Click to upload an image'}
              </span>
              <span className="mt-0.5 text-xs text-slate-500">PNG, JPG up to 5 MB</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
          ) : (
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <img
                src={photoUrl}
                alt="Complaint preview"
                className="max-h-64 w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setPhotoUrl(undefined)}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-rose-600 shadow-sm hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => navigate('/student')}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-navy-800"
          >
            <Send className="h-4 w-4" />
            Submit Complaint
          </button>
        </div>
      </form>
    </div>
  );
};
