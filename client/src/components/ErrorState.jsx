import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'Unable to load data',
  message = 'Something went wrong while fetching data from the server.',
  onRetry,
  className = '',
}) {
  return (
    <div
      className={`bg-red-50/70 rounded-2xl border border-red-200 px-6 py-10 text-center flex flex-col items-center gap-3 ${className}`}
      role="alert"
    >
      <div className="w-12 h-12 rounded-2xl bg-red-100 flex items-center justify-center text-red-600">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-base font-bold text-red-900">{title}</h3>
        <p className="text-sm text-red-700 leading-relaxed">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-2 border-red-200 text-red-700 hover:bg-red-50">
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      )}
    </div>
  );
}
