import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Clock, ArrowRight, Image as ImageIcon } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import { formatLocation, formatRelativeTime } from '../utils/formatters';

export default function ComplaintCard({ complaint, onUpvote, upvoting = false, linkBase = '/complaints' }) {
  const detailUrl = `${linkBase}/${complaint._id}`;

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md hover:border-electric-200 transition-all flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-electric-600 bg-electric-50 border border-electric-100 px-2 py-0.5 rounded-md font-mono">
            {complaint.complaintId}
          </span>
          <StatusBadge status={complaint.status} />
          <PriorityBadge priority={complaint.priority} />
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
          <Clock className="w-3.5 h-3.5" />
          {formatRelativeTime(complaint.createdAt)}
        </span>
      </div>

      <div className="space-y-1.5">
        <Link
          to={detailUrl}
          className="text-base font-bold text-navy-900 hover:text-electric-600 transition-colors line-clamp-2"
        >
          {complaint.title}
        </Link>
        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {complaint.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1 font-medium text-slate-600">
          <MapPin className="w-3.5 h-3.5 text-electric-500" />
          {formatLocation(complaint.location)}
        </span>
        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
          {complaint.category}
        </span>
        {complaint.images?.length > 0 && (
          <span className="inline-flex items-center gap-1 text-slate-500">
            <ImageIcon className="w-3.5 h-3.5" />
            {complaint.images.length} photo{complaint.images.length > 1 ? 's' : ''}
          </span>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onUpvote && (
            <button
              type="button"
              disabled={upvoting}
              onClick={() => onUpvote(complaint._id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all disabled:opacity-60 ${
                complaint.hasUpvoted
                  ? 'bg-electric-500 border-electric-500 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-electric-300 hover:text-electric-600 hover:bg-electric-50'
              }`}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>{complaint.upvoteCount ?? complaint.upvotes?.length ?? 0}</span>
            </button>
          )}
          {complaint.createdBy?.name && (
            <span className="text-xs text-slate-500 truncate max-w-[160px]">
              By <strong className="font-medium text-slate-700">{complaint.createdBy.name}</strong>
            </span>
          )}
        </div>

        <Link
          to={detailUrl}
          className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 hover:text-electric-700"
        >
          View details
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
