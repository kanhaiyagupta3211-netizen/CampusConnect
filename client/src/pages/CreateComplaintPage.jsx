import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Send,
  Upload,
  X,
  Sparkles,
  ThumbsUp,
  MapPin,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import StatusBadge from '../components/StatusBadge';
import { complaintService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';
import {
  CAMPUS_BUILDINGS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  FLOORS,
  ROOM_TYPES,
} from '../utils/constants';
import { formatLocation } from '../utils/formatters';

export default function CreateComplaintPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Electrical',
    priority: 'Medium',
    building: CAMPUS_BUILDINGS[0],
    block: '',
    floor: '1st Floor',
    roomType: 'Classroom',
    roomNumber: '',
    details: '',
    isPublic: true,
  });

  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [upvotingId, setUpvotingId] = useState('');

  // Debounced smart duplicate complaint suggestion lookup
  useEffect(() => {
    const trimmed = form.title.trim();
    if (trimmed.length < 4) {
      setSuggestions([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const { data } = await complaintService.getSuggestions({
          title: trimmed,
          category: form.category,
          building: form.building,
          floor: form.floor,
        });
        setSuggestions(data.suggestions || []);
      } catch {
        setSuggestions([]);
      } finally {
        setLoadingSuggestions(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [form.title, form.category, form.building, form.floor]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const valid = [];

    for (const file of selected) {
      if (!allowed.includes(file.type)) {
        toast.error(`Skipped "${file.name}": only JPG, PNG, or WEBP allowed.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`Skipped "${file.name}": max file size is 5 MB.`);
        continue;
      }
      valid.push(file);
    }

    const combined = [...files, ...valid].slice(0, 4);
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
    e.target.value = '';
  };

  const removeFile = (index) => {
    URL.revokeObjectURL(previews[index]);
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
    setPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpvoteSuggestion = async (id) => {
    setUpvotingId(id);
    try {
      const { data } = await complaintService.toggleUpvote(id);
      setSuggestions((prev) =>
        prev.map((item) =>
          item._id === id
            ? { ...item, hasUpvoted: data.hasUpvoted, upvoteCount: data.upvoteCount }
            : item
        )
      );
      toast.success(data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not upvote complaint.'));
    } finally {
      setUpvotingId('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.title.trim().length < 5) {
      toast.error('Please enter a descriptive title (at least 5 characters).');
      return;
    }
    if (form.description.trim().length < 10) {
      toast.error('Please describe the issue in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', form.title.trim());
      formData.append('description', form.description.trim());
      formData.append('category', form.category);
      formData.append('priority', form.priority);
      formData.append('isPublic', String(form.isPublic));
      formData.append(
        'location',
        JSON.stringify({
          building: form.building,
          block: form.block.trim(),
          floor: form.floor,
          roomType: form.roomType,
          roomNumber: form.roomNumber.trim(),
          details: form.details.trim(),
        })
      );

      files.forEach((file) => formData.append('images', file));

      const { data } = await complaintService.create(formData);
      toast.success(data.message || 'Complaint submitted!');
      navigate(`/complaints/${data.complaint._id}`, { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500 transition-all';

  return (
    <DashboardLayout
      title="Report a Campus Issue"
      subtitle="Provide clear details and location so the maintenance team can resolve it fast"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-6"
        >
          {/* Basic details */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-navy-900 border-b border-slate-100 pb-2.5">
              1. Issue Details
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="title" className="text-xs font-semibold text-navy-900">
                Complaint Title *
              </label>
              <input
                id="title"
                type="text"
                maxLength={140}
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Projector flickering in CS Lab 302"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="category" className="text-xs font-semibold text-navy-900">
                  Category *
                </label>
                <select
                  id="category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={inputClass}
                >
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="priority" className="text-xs font-semibold text-navy-900">
                  Priority Level *
                </label>
                <select
                  id="priority"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className={inputClass}
                >
                  {COMPLAINT_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="description" className="text-xs font-semibold text-navy-900">
                Detailed Description *
              </label>
              <textarea
                id="description"
                rows={4}
                maxLength={2000}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what happened, when you noticed it, and how it affects students..."
                className={inputClass}
              />
              <p className="text-[11px] text-slate-400 text-right">
                {form.description.length} / 2000
              </p>
            </div>
          </div>

          {/* Campus Location */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-navy-900 border-b border-slate-100 pb-2.5 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-electric-500" />
              2. Campus Location
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-navy-900">Building *</label>
                <select
                  value={form.building}
                  onChange={(e) => setForm({ ...form, building: e.target.value })}
                  className={inputClass}
                >
                  {CAMPUS_BUILDINGS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-navy-900">Block / Wing</label>
                <input
                  type="text"
                  value={form.block}
                  onChange={(e) => setForm({ ...form, block: e.target.value })}
                  placeholder="e.g., Block B, East Wing"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-navy-900">Floor</label>
                <select
                  value={form.floor}
                  onChange={(e) => setForm({ ...form, floor: e.target.value })}
                  className={inputClass}
                >
                  {FLOORS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-navy-900">Space Type</label>
                <select
                  value={form.roomType}
                  onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                  className={inputClass}
                >
                  {ROOM_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-navy-900">
                  Classroom / Lab / Room No.
                </label>
                <input
                  type="text"
                  value={form.roomNumber}
                  onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                  placeholder="e.g., CS-302, A-104"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-navy-900">Landmark / Details</label>
                <input
                  type="text"
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                  placeholder="e.g., Near entrance door"
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Image Uploads */}
          <div className="space-y-3">
            <h2 className="text-base font-bold text-navy-900 border-b border-slate-100 pb-2.5">
              3. Photos (optional, up to 4 images)
            </h2>

            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-300 hover:border-electric-400 hover:bg-electric-50/40 rounded-2xl p-6 cursor-pointer transition-colors text-center">
              <div className="w-10 h-10 rounded-xl bg-electric-50 text-electric-600 flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-navy-900">Click to upload photos</p>
                <p className="text-xs text-slate-500">JPG, PNG or WEBP · max 5 MB each</p>
              </div>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>

            {previews.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {previews.map((src, idx) => (
                  <div key={src} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100">
                    <img src={src} alt={`Upload preview ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label="Remove image"
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-navy-950/75 text-white hover:bg-red-600 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Visibility toggle */}
          <label className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
              className="mt-0.5 rounded border-slate-300 text-electric-500 focus:ring-electric-500"
            />
            <div className="text-xs">
              <p className="font-bold text-navy-900">Allow classmates to view and upvote</p>
              <p className="text-slate-500 mt-0.5">
                Public issues help prevent duplicate reports and highlight high-impact problems.
                Uncheck if this issue is private.
              </p>
            </div>
          </label>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" disabled={submitting} size="lg">
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </Button>
            <Button to="/complaints" variant="outline" size="lg">
              Cancel
            </Button>
          </div>
        </form>

        {/* Smart Duplicate Suggestion Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-electric-50 text-electric-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-900">Similar Issues</h3>
                <p className="text-[11px] text-slate-500">Smart duplicate check</p>
              </div>
            </div>

            {form.title.trim().length < 4 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                Start typing a complaint title. We will check open campus reports matching your
                title, category, and location so you can upvote instead of duplicating.
              </p>
            ) : loadingSuggestions ? (
              <p className="text-xs text-slate-500">Checking existing complaints...</p>
            ) : suggestions.length === 0 ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs text-emerald-800">
                No similar open complaints found. You are good to submit this report!
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    We found {suggestions.length} similar open issue{suggestions.length > 1 ? 's' : ''}.
                    Your complaint will <strong>never</strong> be auto-merged.
                  </span>
                </div>

                {suggestions.map((item) => (
                  <div
                    key={item._id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-electric-100 text-electric-700">
                        {item.matchScore}% match
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-xs font-bold text-navy-900 line-clamp-2">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {formatLocation(item.location)}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        disabled={upvotingId === item._id}
                        onClick={() => handleUpvoteSuggestion(item._id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          item.hasUpvoted
                            ? 'bg-electric-500 border-electric-500 text-white'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-electric-300 hover:text-electric-600'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                        {item.upvoteCount}
                      </button>
                      <Link
                        to={`/complaints/${item._id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-electric-600 hover:underline"
                      >
                        Open
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}
