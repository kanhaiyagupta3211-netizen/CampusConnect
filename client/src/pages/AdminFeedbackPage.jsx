import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageSquareHeart } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { feedbackService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/formatters';

export default function AdminFeedbackPage() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [summary, setSummary] = useState({ averageRating: 0, totalReviews: 0, distribution: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFeedback = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await feedbackService.listAll();
      setFeedbacks(data.feedbacks || []);
      setSummary(data.summary || { averageRating: 0, totalReviews: 0, distribution: [] });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load student feedback.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();
  }, []);

  return (
    <DashboardLayout
      title="Resolution Feedback"
      subtitle="Review student ratings and comments on resolved complaints"
    >
      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" label="Loading feedback..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadFeedback} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <StatCard
              label="Average Rating"
              value={summary.totalReviews > 0 ? `${summary.averageRating} / 5` : 'N/A'}
              sublabel="From resolved tickets"
              icon={Star}
              accent="amber"
            />
            <StatCard
              label="Total Reviews"
              value={summary.totalReviews}
              sublabel="Submitted by students"
              icon={MessageSquareHeart}
              accent="blue"
            />
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Rating Breakdown
              </p>
              {(summary.distribution || []).map((row) => {
                const pct =
                  summary.totalReviews > 0
                    ? Math.round((row.count / summary.totalReviews) * 100)
                    : 0;
                return (
                  <div key={row.rating} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-semibold text-navy-900">{row.rating}★</span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-slate-500">{row.count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {feedbacks.length === 0 ? (
            <EmptyState
              icon={MessageSquareHeart}
              title="No feedback submitted yet"
              description="Students can submit a 1–5 star rating and comment once their complaint is marked Resolved."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {feedbacks.map((item) => (
                <article
                  key={item._id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= item.rating
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>

                  {item.comment ? (
                    <p className="text-sm text-slate-700 leading-relaxed">{item.comment}</p>
                  ) : (
                    <p className="text-xs italic text-slate-400">No written comment provided.</p>
                  )}

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600">
                      <strong className="text-navy-900">{item.student?.name}</strong> ·{' '}
                      {item.student?.department}
                    </span>
                    {item.complaint?._id && (
                      <Link
                        to={`/complaints/${item.complaint._id}`}
                        className="font-mono font-bold text-electric-600 hover:underline"
                      >
                        {item.complaint.complaintId}
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
