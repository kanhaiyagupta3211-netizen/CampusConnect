import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Check, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { notificationService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';
import { formatDateTime } from '../utils/formatters';

export default function NotificationsPage() {
  const [filter, setFilter] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await notificationService.list({
        unreadOnly: filter === 'unread' ? 'true' : 'false',
        limit: 50,
      });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setNotifications((prev) =>
        filter === 'unread'
          ? prev.filter((n) => n._id !== id)
          : prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update notification.'));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      toast.success('All notifications marked as read.');
      loadNotifications();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to mark all as read.'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.remove(id);
      const removed = notifications.find((n) => n._id === id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (removed && !removed.read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      toast.success('Notification removed.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete notification.'));
    }
  };

  return (
    <DashboardLayout
      title="Notification Center"
      subtitle="Stay updated on complaint assignments, status changes, and resolutions"
      actions={
        <>
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
                filter === 'all' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
                filter === 'unread' ? 'bg-navy-900 text-white' : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </Button>
          )}
        </>
      }
    >
      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" label="Loading notifications..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadNotifications} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Whenever your complaint is created, assigned, updated, or resolved, alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <article
              key={n._id}
              className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                n.read
                  ? 'bg-white border-slate-200'
                  : 'bg-electric-50/60 border-electric-200 shadow-sm'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {!n.read && <span className="w-2 h-2 rounded-full bg-electric-500 shrink-0" />}
                  <h3 className="text-sm font-bold text-navy-900">{n.title}</h3>
                  <span className="text-[11px] text-slate-400">
                    {formatDateTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{n.message}</p>
                {n.relatedComplaint?._id && (
                  <Link
                    to={`/complaints/${n.relatedComplaint._id}`}
                    className="inline-block text-xs font-semibold text-electric-600 hover:underline pt-1"
                  >
                    View {n.relatedComplaint.complaintId} →
                  </Link>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-electric-300 hover:text-electric-600"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(n._id)}
                  title="Delete notification"
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
