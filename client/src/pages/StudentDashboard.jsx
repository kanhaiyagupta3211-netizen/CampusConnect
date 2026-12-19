import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  PlusCircle,
  Bell,
  ArrowRight,
  ThumbsUp,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { complaintService, notificationService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';
import { formatLocation, formatRelativeTime } from '../utils/formatters';

const BAR_COLORS = ['#f59e0b', '#0ea5e9', '#6366f1', '#10b981'];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, notifRes] = await Promise.all([
        complaintService.getMyStats(),
        notificationService.list({ limit: 4 }),
      ]);
      setStats(statsRes.data.stats);
      setRecent(statsRes.data.recentComplaints || []);
      setNotifications(notifRes.data.notifications || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your dashboard right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const statusChartData = stats
    ? [
        { name: 'Pending', count: stats.pending },
        { name: 'Assigned', count: stats.assigned },
        { name: 'In Progress', count: stats.inProgress },
        { name: 'Resolved', count: stats.resolved },
      ]
    : [];

  return (
    <DashboardLayout
      title="Student Dashboard"
      subtitle={`Track your campus complaints and updates, ${user?.name || ''}`}
    >
      {/* Welcome Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-electric-600 text-white p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div className="absolute inset-0 hero-grid opacity-15 pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-electric-100" />
              {user?.department || 'Student Portal'}
              {user?.rollNumber ? ` · ${user.rollNumber}` : ''}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {user?.name?.split(' ')[0] || 'Student'}!
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              Report campus problems quickly, upvote existing issues raised by classmates, and
              track every resolution step in real time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button to="/complaints/new" variant="outline" size="md">
              <PlusCircle className="w-4 h-4" />
              Submit Complaint
            </Button>
            <Button to="/complaints?scope=public" variant="outlineLight" size="md">
              <ThumbsUp className="w-4 h-4" />
              Browse Campus Feed
            </Button>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" label="Loading your campus dashboard..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboard} />
      ) : (
        <>
          {/* KPI Stat Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Complaints"
              value={stats?.total ?? 0}
              sublabel={`${stats?.upvotedByMe ?? 0} upvoted by you`}
              icon={ClipboardList}
              accent="navy"
            />
            <StatCard
              label="Pending Review"
              value={stats?.pending ?? 0}
              sublabel={`${stats?.assigned ?? 0} assigned`}
              icon={Clock}
              accent="amber"
            />
            <StatCard
              label="In Progress"
              value={stats?.inProgress ?? 0}
              sublabel="Actively being resolved"
              icon={Wrench}
              accent="indigo"
            />
            <StatCard
              label="Resolved"
              value={stats?.resolved ?? 0}
              sublabel={`${stats?.unreadNotifications ?? 0} unread updates`}
              icon={CheckCircle2}
              accent="emerald"
            />
          </section>

          {/* Main grid */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent complaints */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-navy-900">Recent Complaints</h3>
                  <p className="text-xs text-slate-500">Your latest submitted campus reports</p>
                </div>
                <Link
                  to="/complaints"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 hover:text-electric-700"
                >
                  View all
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recent.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No complaints submitted yet"
                  description="Spotted a broken fan, Wi-Fi issue, or leaky pipe? Submit your first complaint to start tracking it."
                  action={
                    <Button to="/complaints/new" size="sm">
                      <PlusCircle className="w-4 h-4" />
                      Report Your First Issue
                    </Button>
                  }
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {recent.map((c) => (
                    <Link
                      key={c._id}
                      to={`/complaints/${c._id}`}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 -mx-3 px-3 rounded-xl transition-colors"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-mono font-bold text-electric-600">
                            {c.complaintId}
                          </span>
                          <PriorityBadge priority={c.priority} />
                        </div>
                        <p className="text-sm font-semibold text-navy-900 truncate">{c.title}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {formatLocation(c.location)} · {formatRelativeTime(c.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={c.status} size="md" />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Right column: Status Overview + Notifications */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-navy-900">Status Overview</h3>
                  <p className="text-xs text-slate-500">Breakdown of your complaints</p>
                </div>

                {stats?.total === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Chart will appear once you submit a complaint.
                  </p>
                ) : (
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: '#f1f5f9' }}
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                          {statusChartData.map((entry, idx) => (
                            <Cell key={entry.name} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-electric-500" />
                    <h3 className="text-base font-bold text-navy-900">Notifications</h3>
                  </div>
                  <Link
                    to="/notifications"
                    className="text-xs font-semibold text-electric-600 hover:underline"
                  >
                    See all
                  </Link>
                </div>

                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No notifications yet. You will be alerted when complaint statuses change.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`rounded-xl p-3 border text-xs ${
                          n.read
                            ? 'bg-slate-50 border-slate-200/70'
                            : 'bg-electric-50/70 border-electric-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-navy-900 truncate">{n.title}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatRelativeTime(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-600 mt-1 line-clamp-2">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
