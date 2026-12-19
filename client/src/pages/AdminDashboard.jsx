import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  UserCheck,
  CheckCircle2,
  ArrowRight,
  BarChart3,
  Edit3,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import SearchBar from '../components/SearchBar';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Button from '../components/Button';
import { analyticsService, complaintService, userService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';
import { COMPLAINT_PRIORITIES, COMPLAINT_STATUSES } from '../utils/constants';
import { formatLocation, formatRelativeTime } from '../utils/formatters';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [staff, setStaff] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selected, setSelected] = useState(null);
  const [manageForm, setManageForm] = useState({
    status: 'Pending',
    priority: 'Medium',
    assignedTo: '',
    resolutionNote: '',
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, complaintsRes, staffRes] = await Promise.all([
        analyticsService.overview(),
        complaintService.list({
          scope: 'all',
          search,
          status: statusFilter,
          limit: 10,
          sort: 'newest',
        }),
        userService.getStaff(),
      ]);
      setAnalytics(analyticsRes.data);
      setComplaints(complaintsRes.data.complaints || []);
      setStaff(staffRes.data.staff || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin overview.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadData, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadData, search]);

  const openManageModal = (complaint) => {
    setSelected(complaint);
    setManageForm({
      status: complaint.status,
      priority: complaint.priority,
      assignedTo: complaint.assignedTo?._id || '',
      resolutionNote: complaint.resolutionNote || '',
    });
  };

  const handleSaveManage = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await complaintService.update(selected._id, {
        ...manageForm,
        assignedTo: manageForm.assignedTo || null,
      });
      toast.success(`Updated ${selected.complaintId}`);
      setSelected(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Update failed.'));
    } finally {
      setSaving(false);
    }
  };

  const summary = analytics?.summary;

  return (
    <DashboardLayout
      title="Admin Command Center"
      subtitle="Monitor campus issues, assign staff, and analyze live service performance"
      actions={
        <div className="flex items-center gap-2 ml-auto">
          <Button to="/admin/analytics" variant="outline" size="sm">
            <BarChart3 className="w-4 h-4" />
            Full Analytics
          </Button>
          <Button to="/complaints" size="sm">
            All Complaints
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      }
    >
      {loading && !analytics ? (
        <div className="py-16">
          <LoadingSpinner size="lg" label="Loading campus command center..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          {/* KPIs */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Complaints"
              value={summary?.totalComplaints ?? 0}
              sublabel={`${summary?.totalStudents ?? 0} registered students`}
              icon={ClipboardList}
              accent="navy"
            />
            <StatCard
              label="Pending"
              value={summary?.pendingComplaints ?? 0}
              sublabel="Awaiting assignment"
              icon={Clock}
              accent="amber"
            />
            <StatCard
              label="Assigned / Active"
              value={(summary?.assignedComplaints ?? 0) + (summary?.inProgressComplaints ?? 0)}
              sublabel={`${summary?.assignedComplaints ?? 0} assigned · ${summary?.inProgressComplaints ?? 0} in progress`}
              icon={UserCheck}
              accent="blue"
            />
            <StatCard
              label="Resolved"
              value={summary?.resolvedComplaints ?? 0}
              sublabel={`${summary?.resolutionRate ?? 0}% resolution rate`}
              icon={CheckCircle2}
              accent="emerald"
            />
          </section>

          {/* Mini charts + Recent Activity */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-navy-900">By Category</h3>
              {(analytics?.charts?.byCategory || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-10 text-center">No data yet</p>
              ) : (
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.charts.byCategory.slice(0, 6)} margin={{ left: -24, right: 8, top: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-20} textAnchor="end" height={45} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                      <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                      <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-navy-900">Top Locations</h3>
              {(analytics?.charts?.byLocation || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-10 text-center">No data yet</p>
              ) : (
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.charts.byLocation.slice(0, 6)} layout="vertical" margin={{ left: 10, right: 12, top: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10, fill: '#475569' }} />
                      <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                      <Bar dataKey="count" fill="#0b1938" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-electric-500" />
                  Recent Activity
                </h3>
                <Link to="/admin/activity" className="text-xs font-semibold text-electric-600 hover:underline">
                  View all
                </Link>
              </div>

              {(analytics?.recentActivity || []).length === 0 ? (
                <p className="text-xs text-slate-400 py-10 text-center">No activity logged yet</p>
              ) : (
                <ul className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                  {analytics.recentActivity.map((log) => (
                    <li
                      key={log._id}
                      className="rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs"
                    >
                      <p className="font-semibold text-navy-900 line-clamp-1">{log.details || log.action}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {log.actor?.name || 'System'} · {formatRelativeTime(log.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Complaint Management Table */}
          <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-navy-900">Complaint Management</h2>
                <p className="text-xs text-slate-500">Quickly search, filter, assign, and update complaint status</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  placeholder="Search ID, title, building..."
                  className="sm:w-64"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl text-slate-700"
                >
                  <option value="">All statuses</option>
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {complaints.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="No complaints match your filter"
                  description="Adjust your search or status filter to view more campus complaints."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3">ID</th>
                      <th className="px-5 py-3">Complaint</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3">Priority</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Assigned</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {complaints.map((c) => (
                      <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-electric-600 whitespace-nowrap">
                          <Link to={`/complaints/${c._id}`} className="hover:underline">
                            {c.complaintId}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 max-w-xs">
                          <Link
                            to={`/complaints/${c._id}`}
                            className="font-semibold text-navy-900 hover:text-electric-600 line-clamp-1"
                          >
                            {c.title}
                          </Link>
                          <p className="text-xs text-slate-500 truncate">
                            {formatLocation(c.location)}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {c.category}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <PriorityBadge priority={c.priority} />
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {c.assignedTo?.name || <span className="text-slate-400">Unassigned</span>}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openManageModal(c)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-navy-900 hover:bg-electric-50 hover:border-electric-300 hover:text-electric-700 transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Quick Manage Modal */}
      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Manage ${selected.complaintId}` : 'Manage Complaint'}
        subtitle={selected?.title}
      >
        <form onSubmit={handleSaveManage} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-navy-900">Status</label>
              <select
                value={manageForm.status}
                onChange={(e) => setManageForm({ ...manageForm, status: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              >
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-navy-900">Priority</label>
              <select
                value={manageForm.priority}
                onChange={(e) => setManageForm({ ...manageForm, priority: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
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
            <label className="text-xs font-semibold text-navy-900">Assign To</label>
            <select
              value={manageForm.assignedTo}
              onChange={(e) => setManageForm({ ...manageForm, assignedTo: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            >
              <option value="">Unassigned</option>
              {staff.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-navy-900">Resolution Note</label>
            <textarea
              rows={3}
              value={manageForm.resolutionNote}
              onChange={(e) => setManageForm({ ...manageForm, resolutionNote: e.target.value })}
              placeholder="Document the action taken or final resolution..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save & Notify'}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
