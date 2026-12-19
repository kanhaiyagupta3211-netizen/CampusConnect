export default function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'blue',
  className = '',
}) {
  const accents = {
    blue: 'bg-electric-50 text-electric-600 border-electric-100',
    navy: 'bg-navy-900 text-white border-navy-800',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
  };

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition-shadow ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 truncate">
            {label}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold text-navy-900 tracking-tight">
            {value}
          </p>
          {sublabel && <p className="text-xs text-slate-500">{sublabel}</p>}
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
              accents[accent] || accents.blue
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
