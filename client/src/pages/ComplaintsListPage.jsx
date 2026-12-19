import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PlusCircle, ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import SearchBar from '../components/SearchBar';
import FilterPanel from '../components/FilterPanel';
import ComplaintCard from '../components/ComplaintCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { complaintService } from '../services/endpoints';
import { extractErrorMessage } from '../services/api';

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  category: '',
  priority: '',
  building: '',
  sort: 'newest',
  page: 1,
  limit: 9,
};

export default function ComplaintsListPage() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialScope = isAdmin
    ? 'all'
    : searchParams.get('scope') === 'public'
      ? 'public'
      : 'mine';

  const [scope, setScope] = useState(initialScope);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [upvotingId, setUpvotingId] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await complaintService.list({
        scope,
        search: debouncedSearch,
        status: filters.status,
        category: filters.category,
        priority: filters.priority,
        building: filters.building,
        sort: filters.sort,
        page: filters.page,
        limit: filters.limit,
      });
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to fetch complaints.'));
    } finally {
      setLoading(false);
    }
  }, [scope, debouncedSearch, filters.status, filters.category, filters.priority, filters.building, filters.sort, filters.page, filters.limit]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleScopeChange = (nextScope) => {
    setScope(nextScope);
    setFilters((prev) => ({ ...prev, page: 1 }));
    if (!isAdmin) {
      setSearchParams(nextScope === 'public' ? { scope: 'public' } : {});
    }
  };

  const handleUpvote = async (id) => {
    setUpvotingId(id);
    try {
      const { data } = await complaintService.toggleUpvote(id);
      setComplaints((prev) =>
        prev.map((c) =>
          c._id === id
            ? { ...c, hasUpvoted: data.hasUpvoted, upvoteCount: data.upvoteCount }
            : c
        )
      );
      toast.success(data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update upvote.'));
    } finally {
      setUpvotingId('');
    }
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <DashboardLayout
      title={isAdmin ? 'All Campus Complaints' : scope === 'public' ? 'Campus Feed' : 'My Complaints'}
      subtitle={
        isAdmin
          ? 'Search, filter, assign, and manage every submitted issue'
          : 'Track your personal reports or upvote shared issues across campus'
      }
      actions={
        <>
          {!isAdmin && (
            <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-sm">
              <button
                type="button"
                onClick={() => handleScopeChange('mine')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  scope === 'mine'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                My Complaints
              </button>
              <button
                type="button"
                onClick={() => handleScopeChange('public')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  scope === 'public'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Campus Feed (Upvote)
              </button>
            </div>
          )}

          {!isAdmin && (
            <Button to="/complaints/new" size="sm">
              <PlusCircle className="w-4 h-4" />
              New Complaint
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <SearchBar
          value={filters.search}
          onChange={(val) => setFilters((prev) => ({ ...prev, search: val, page: 1 }))}
        />
        <FilterPanel filters={filters} onChange={setFilters} onReset={handleReset} />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong className="text-navy-900">{complaints.length}</strong> of{' '}
          <strong className="text-navy-900">{pagination.total}</strong> complaint
          {pagination.total === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" label="Loading complaints..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchComplaints} />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching complaints found"
          description={
            filters.search || filters.status || filters.category || filters.priority || filters.building
              ? 'Try clearing one or more filters or broadening your search term.'
              : scope === 'mine'
                ? 'You have not submitted any complaints yet.'
                : 'No public campus complaints have been posted yet.'
          }
          action={
            !isAdmin && scope === 'mine' ? (
              <Button to="/complaints/new" size="sm">
                <PlusCircle className="w-4 h-4" />
                Submit Complaint
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {complaints.map((complaint) => (
              <ComplaintCard
                key={complaint._id}
                complaint={complaint}
                onUpvote={handleUpvote}
                upvoting={upvotingId === complaint._id}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <span className="text-xs font-semibold text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
