import { ClipboardList, UserCheck, Wrench, CheckCircle2, XCircle } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

const STAGES = [
  { key: 'Pending', label: 'Submitted', desc: 'Pending admin review', icon: ClipboardList },
  { key: 'Assigned', label: 'Assigned', desc: 'Owner assigned', icon: UserCheck },
  { key: 'In Progress', label: 'In Progress', desc: 'Work underway', icon: Wrench },
  { key: 'Resolved', label: 'Resolved', desc: 'Issue closed', icon: CheckCircle2 },
];

export default function StatusTimeline({ currentStatus = 'Pending', statusHistory = [] }) {
  const isRejected = currentStatus === 'Rejected';
  const currentIndex = isRejected
    ? -1
    : Math.max(
        0,
        STAGES.findIndex((s) => s.key === currentStatus)
      );

  // Map latest history record per stage for timestamps and notes
  const historyByStatus = {};
  for (const entry of statusHistory) {
    historyByStatus[entry.status] = entry;
  }

  return (
    <div className="space-y-6">
      {isRejected && (
        <div className="flex items-start gap-3 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">
          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">This complaint was rejected</p>
            <p className="mt-0.5">
              {historyByStatus.Rejected?.note ||
                'Check the administrator resolution note and update history below for details.'}
            </p>
          </div>
        </div>
      )}

      {/* Horizontal stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isCompleted = idx <= currentIndex;
          const isCurrent = idx === currentIndex;
          const entry = historyByStatus[stage.key];

          return (
            <div key={stage.key} className="relative flex flex-col items-start sm:items-center sm:text-center gap-2">
              <div
                className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center transition-all ${
                  isCurrent
                    ? 'bg-electric-500 border-electric-500 text-white shadow-md shadow-electric-500/25'
                    : isCompleted
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-600'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p
                  className={`text-sm font-bold ${
                    isCompleted ? 'text-navy-900' : 'text-slate-400'
                  }`}
                >
                  {stage.label}
                </p>
                <p className="text-[11px] text-slate-500">
                  {entry?.updatedAt ? formatDateTime(entry.updatedAt) : stage.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed chronological history log */}
      {statusHistory.length > 0 && (
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Update History
          </h4>
          <ol className="relative border-l-2 border-slate-200 ml-2.5 space-y-4">
            {[...statusHistory].reverse().map((item, idx) => (
              <li key={`${item.status}-${idx}`} className="ml-5">
                <span className="absolute -left-[7px] mt-1 w-3 h-3 rounded-full bg-electric-500 ring-4 ring-white" />
                <div className="bg-slate-50 rounded-xl border border-slate-200/80 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-navy-900">{item.status}</span>
                    <span className="text-[11px] text-slate-500">
                      {formatDateTime(item.updatedAt)}
                    </span>
                  </div>
                  {item.note && (
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.note}</p>
                  )}
                  {item.updatedBy?.name && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Updated by {item.updatedBy.name}
                      {item.updatedBy.role === 'admin' ? ' (Admin)' : ''}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
