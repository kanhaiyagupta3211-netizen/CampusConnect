import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  ThumbsUp,
  Edit3,
  Trash2,
  Star,
  User,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Save,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import StatusTimeline from '../components/StatusTimeline';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { complaintService, feedbackService, userService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../utils/constants';
import { formatDateTime, formatLocation, getAssetUrl } from '../utils/formatters';

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [upvoting, setUpvoting] = useState(false);

  // Admin panel state
  const [staff, setStaff] = useState([]);
  const [adminForm, setAdminForm] = useState({
    status: 'Pending',
    priority: 'Medium',
    assignedTo: '',
    resolutionNote: '',
    note: '',
  });
  const [savingAdmin, setSavingAdmin] = useState(false);

  // Student edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    priority: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation modal
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Feedback form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Image lightbox
  const [activeImage, setActiveImage] = useState('');

  const loadComplaint = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await complaintService.getById(id);
      const c = data.complaint;
      setComplaint(c);
      setAdminForm({
        status: c.status,
        priority: c.priority,
        assignedTo: c.assignedTo?._id || '',
        resolutionNote: c.resolutionNote || '',
        note: '',
      });
      setEditForm({
        title: c.title,
        description: c.description,
        category: c.category,
        priority: c.priority,
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load complaint details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  useEffect(() => {
    if (!isAdmin) return;
    userService
      .getStaff()
      .then(({ data }) => setStaff(data.staff || []))
      .catch(() => {});
  }, [isAdmin]);

  const handleUpvote = async () => {
    if (!complaint) return;
    setUpvoting(true);
    try {
      const { data } = await complaintService.toggleUpvote(complaint._id);
      setComplaint((prev) => ({
        ...prev,
        hasUpvoted: data.hasUpvoted,
        upvoteCount: data.upvoteCount,
      }));
      toast.success(data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update upvote.'));
    } finally {
      setUpvoting(false);
    }
  };

  const handleAdminUpdate = async (e) => {
    e.preventDefault();
    setSavingAdmin(true);
    try {
      const { data } = await complaintService.update(complaint._id, {
        status: adminForm.status,
        priority: adminForm.priority,
        assignedTo: adminForm.assignedTo || null,
        resolutionNote: adminForm.resolutionNote,
        note: adminForm.note,
      });
      setComplaint((prev) => ({ ...data.complaint, feedback: prev.feedback }));
      setAdminForm((prev) => ({ ...prev, note: '' }));
      toast.success('Complaint updated and student notified!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update complaint.'));
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleStudentEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const { data } = await complaintService.update(complaint._id, editForm);
      setComplaint((prev) => ({ ...data.complaint, feedback: prev.feedback }));
      setEditOpen(false);
      toast.success('Complaint updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update complaint.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await complaintService.remove(complaint._id);
      toast.success('Complaint deleted.');
      navigate('/complaints', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete complaint.'));
      setDeleting(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setSubmittingFeedback(true);
    try {
      const { data } = await feedbackService.submit(complaint._id, { rating, comment });
      setComplaint((prev) => ({ ...prev, feedback: data.feedback }));
      toast.success(data.message || 'Feedback submitted!');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not submit feedback.'));
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const isOwner =
    Boolean(complaint && user) &&
    String(complaint.createdBy?._id || complaint.createdBy?.id) === String(user.id || user._id);
  const canEdit = isOwner && complaint.status === 'Pending' && !isAdmin;
  const canDelete = isAdmin || (isOwner && complaint.status === 'Pending');
  const canGiveFeedback =
    isOwner && !isAdmin && complaint.status === 'Resolved' && !complaint.feedback;

  const inputClass =
    'w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-electric-500/30 focus:border-electric-500';

  return (
    <DashboardLayout
      title={complaint ? complaint.complaintId : 'Complaint Details'}
      subtitle={complaint ? complaint.category : 'Loading complaint information'}
      actions={
        <Link
          to="/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to complaints
        </Link>
      }
    >
      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" label="Loading complaint details..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadComplaint} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Complaint header card */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-electric-600 bg-electric-50 border border-electric-100 px-2.5 py-1 rounded-lg">
                    {complaint.complaintId}
                  </span>
                  <StatusBadge status={complaint.status} size="md" />
                  <PriorityBadge priority={complaint.priority} />
                  {!complaint.isPublic && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      Private
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={upvoting}
                    onClick={handleUpvote}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all disabled:opacity-60 ${
                      complaint.hasUpvoted
                        ? 'bg-electric-500 border-electric-500 text-white shadow-sm'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-electric-300 hover:text-electric-600'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{complaint.hasUpvoted ? 'Upvoted' : 'Upvote'}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-black/10 text-[11px]">
                      {complaint.upvoteCount}
                    </span>
                  </button>

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-navy-900 hover:bg-slate-50"
                      title="Edit complaint"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeleteOpen(true)}
                      className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                      title="Delete complaint"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
                  {complaint.title}
                </h2>
                <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                  {complaint.description}
                </p>
              </div>

              {complaint.images?.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Attached Photos
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {complaint.images.map((img, idx) => {
                      const src = getAssetUrl(img.url);
                      return (
                        <button
                          type="button"
                          key={src + idx}
                          onClick={() => setActiveImage(src)}
                          className="rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100 hover:ring-2 hover:ring-electric-400 transition-all"
                        >
                          <img
                            src={src}
                            alt={img.originalName || `Attachment ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {complaint.resolutionNote && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    Administrator Resolution Note
                  </div>
                  <p className="text-sm text-emerald-900 leading-relaxed">
                    {complaint.resolutionNote}
                  </p>
                </div>
              )}
            </section>

            {/* Visual Status Timeline */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-navy-900">Tracking Timeline</h3>
                <p className="text-xs text-slate-500">
                  Real-time status progression recorded in MongoDB
                </p>
              </div>
              <StatusTimeline
                currentStatus={complaint.status}
                statusHistory={complaint.statusHistory || []}
              />
            </section>

            {/* Feedback section */}
            {(complaint.feedback || canGiveFeedback) && (
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <h3 className="text-base font-bold text-navy-900">Resolution Feedback</h3>

                {complaint.feedback ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= complaint.feedback.rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-xs font-bold text-navy-900">
                          {complaint.feedback.rating} / 5
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {formatDateTime(complaint.feedback.createdAt)}
                      </span>
                    </div>
                    {complaint.feedback.comment && (
                      <p className="text-sm text-slate-700">{complaint.feedback.comment}</p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                    <p className="text-xs text-slate-600">
                      This complaint has been resolved. How satisfied are you with the resolution?
                    </p>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className="p-1 focus:outline-none"
                          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                        >
                          <Star
                            className={`w-7 h-7 transition-colors ${
                              star <= rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-300 hover:text-amber-300'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs font-semibold text-navy-900 ml-2">
                        {rating} out of 5
                      </span>
                    </div>

                    <textarea
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share optional comments about how quickly and effectively the issue was resolved..."
                      className={inputClass}
                    />

                    <Button type="submit" disabled={submittingFeedback} size="sm">
                      {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                    </Button>
                  </form>
                )}
              </section>
            )}
          </div>

          {/* Right sidebar */}
          <aside className="space-y-6">
            {/* Metadata card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              <h3 className="text-sm font-bold text-navy-900 border-b border-slate-100 pb-2.5">
                Complaint Info
              </h3>

              <dl className="space-y-3 text-xs">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-electric-500 shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-slate-500">Location</dt>
                    <dd className="font-semibold text-navy-900">
                      {formatLocation(complaint.location)}
                    </dd>
                    {complaint.location?.roomType && (
                      <dd className="text-slate-500">{complaint.location.roomType}</dd>
                    )}
                    {complaint.location?.details && (
                      <dd className="text-slate-500 mt-0.5">{complaint.location.details}</dd>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-electric-500 shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-slate-500">Reported By</dt>
                    <dd className="font-semibold text-navy-900">
                      {complaint.createdBy?.name || 'Student'}
                    </dd>
                    {complaint.createdBy?.department && (
                      <dd className="text-slate-500">
                        {complaint.createdBy.department}
                        {complaint.createdBy.rollNumber ? ` · ${complaint.createdBy.rollNumber}` : ''}
                      </dd>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-electric-500 shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-slate-500">Assigned To</dt>
                    <dd className="font-semibold text-navy-900">
                      {complaint.assignedTo?.name || 'Unassigned'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-electric-500 shrink-0 mt-0.5" />
                  <div>
                    <dt className="text-slate-500">Submitted On</dt>
                    <dd className="font-semibold text-navy-900">
                      {formatDateTime(complaint.createdAt)}
                    </dd>
                    {complaint.resolvedAt && (
                      <dd className="text-emerald-700 mt-0.5">
                        Resolved: {formatDateTime(complaint.resolvedAt)}
                      </dd>
                    )}
                  </div>
                </div>
              </dl>
            </div>

            {/* Admin Management Panel */}
            {isAdmin && (
              <form
                onSubmit={handleAdminUpdate}
                className="bg-navy-900 text-white rounded-2xl p-5 shadow-lg space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-white/10 pb-2.5">
                  <ShieldCheck className="w-4 h-4 text-electric-400" />
                  <h3 className="text-sm font-bold">Manage Complaint</h3>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Status</label>
                  <select
                    value={adminForm.status}
                    onChange={(e) => setAdminForm({ ...adminForm, status: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-navy-800 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-electric-400"
                  >
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Priority</label>
                  <select
                    value={adminForm.priority}
                    onChange={(e) => setAdminForm({ ...adminForm, priority: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-navy-800 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-electric-400"
                  >
                    {COMPLAINT_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Assign To</label>
                  <select
                    value={adminForm.assignedTo}
                    onChange={(e) => setAdminForm({ ...adminForm, assignedTo: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-navy-800 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-electric-400"
                  >
                    <option value="">Unassigned</option>
                    {staff.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">
                    Timeline Update Note
                  </label>
                  <input
                    type="text"
                    value={adminForm.note}
                    onChange={(e) => setAdminForm({ ...adminForm, note: e.target.value })}
                    placeholder="Optional note for status history"
                    className="w-full px-3 py-2 text-sm bg-navy-800 border border-white/15 rounded-xl text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-electric-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">
                    Resolution Note
                  </label>
                  <textarea
                    rows={3}
                    value={adminForm.resolutionNote}
                    onChange={(e) =>
                      setAdminForm({ ...adminForm, resolutionNote: e.target.value })
                    }
                    placeholder="Explain how the issue was resolved..."
                    className="w-full px-3 py-2 text-sm bg-navy-800 border border-white/15 rounded-xl text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-electric-400"
                  />
                </div>

                <Button type="submit" disabled={savingAdmin} className="w-full" size="md">
                  <Save className="w-4 h-4" />
                  {savingAdmin ? 'Saving...' : 'Save & Notify Student'}
                </Button>
              </form>
            )}
          </aside>
        </div>
      )}

      {/* Student Edit Modal */}
      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Pending Complaint"
        subtitle="You can modify details before an administrator starts processing."
      >
        <form onSubmit={handleStudentEdit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">Title</label>
            <input
              type="text"
              required
              minLength={5}
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-navy-900">Category</label>
              <select
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                className={inputClass}
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-navy-900">Priority</label>
              <select
                value={editForm.priority}
                onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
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
          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">Description</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={savingEdit}>
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Complaint?"
        subtitle="This action cannot be undone."
        size="sm"
      >
        <p className="text-sm text-slate-600 mb-5">
          Are you sure you want to permanently delete{' '}
          <strong className="text-navy-900">{complaint?.complaintId}</strong>?
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => setDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="navy"
            size="sm"
            disabled={deleting}
            onClick={handleDelete}
            className="bg-red-600 hover:bg-red-700"
          >
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </div>
      </Modal>

      {/* Image Lightbox */}
      <Modal
        isOpen={Boolean(activeImage)}
        onClose={() => setActiveImage('')}
        title="Attached Photo"
        size="lg"
      >
        {activeImage && (
          <img
            src={activeImage}
            alt="Complaint attachment"
            className="w-full max-h-[70vh] object-contain rounded-xl bg-slate-100"
          />
        )}
      </Modal>
    </DashboardLayout>
  );
}
