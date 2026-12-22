import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Star,
  ThumbsUp,
  RefreshCw,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Button from '../components/Button';
import { analyticsService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';

const PIE_COLORS = ['#f59e0b', '#0ea5e9', '#6366f1', '#10b981', '#e11d48'];
const PRIORITY_COLORS = ['#e11d48', '#f97316', '#2563eb', '#64748b'];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.overview();
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load analytics data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const summary = data?.summary;
  const charts = data?.charts;

  return (
    <DashboardLayout
      title="Campus Analytics"
      subtitle="Live metrics computed directly from MongoDB aggregation pipelines"
      actions={
        <Button variant="outline" size="sm" onClick={loadAnalytics} className="ml-auto">
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      }
    >
      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" label="Running analytics aggregations..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadAnalytics} />
      ) : summary?.totalComplaints === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No complaint data to analyze yet"
          description="Charts and resolution trends will automatically populate from MongoDB as soon as students submit complaints."
        />
      ) : (
        <>
          {/* Summary KPIs */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Complaints"
              value={summary.totalComplaints}
              sublabel={`${summary.pendingComplaints} pending right now`}
              icon={BarChart3}
              accent="navy"
            />
            <StatCard
              label="Resolution Rate"
              value={`${summary.resolutionRate}%`}
              sublabel={`${summary.resolvedComplaints} resolved`}
              icon={CheckCircle2}
              accent="emerald"
            />
            <StatCard
              label="Avg Resolution Time"
              value={summary.avgResolutionHours ? `${summary.avgResolutionHours}h` : 'N/A'}
              sublabel="From submission to resolved"
              icon={Clock}
              accent="blue"
            />
            <StatCard
              label="Avg Satisfaction"
              value={summary.totalReviews > 0 ? `${summary.avgRating} / 5` : 'N/A'}
              sublabel={`${summary.totalReviews} review${summary.totalReviews === 1 ? '' : 's'} · ${summary.totalUpvotes} upvotes`}
              icon={summary.totalReviews > 0 ? Star : ThumbsUp}
              accent="amber"
            />
          </section>

          {/* Monthly Trend + Status Distribution */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Monthly Complaint Trends</h2>
                <p className="text-xs text-slate-500">Total submitted vs. resolved per month</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.monthlyTrends} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Submitted"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#totalGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#resolvedGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Status Distribution</h2>
                <p className="text-xs text-slate-500">Current workflow snapshot</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.statusDistribution.filter((s) => s.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="48%"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {charts.statusDistribution
                        .filter((s) => s.value > 0)
                        .map((entry) => {
                          const idx = charts.statusDistribution.findIndex((s) => s.name === entry.name);
                          return <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />;
                        })}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Category + Location + Priority */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Complaints by Category</h2>
                <p className="text-xs text-slate-500">Most frequently reported issue types</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.byCategory} margin={{ top: 8, right: 12, left: -18, bottom: 28 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                    <Bar dataKey="count" name="Complaints" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-bold text-navy-900">Location-Wise Complaints</h2>
                <p className="text-xs text-slate-500">Campus buildings requiring the most attention</p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={charts.byLocation}
                    layout="vertical"
                    margin={{ top: 8, right: 16, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                    <Bar dataKey="count" name="Complaints" fill="#0b1938" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Complaints by Priority</h2>
              <p className="text-xs text-slate-500">Urgency distribution across all tickets</p>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.byPriority} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  <Bar dataKey="count" name="Complaints" radius={[8, 8, 0, 0]}>
                    {charts.byPriority.map((entry, idx) => (
                      <Cell key={entry.name} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
