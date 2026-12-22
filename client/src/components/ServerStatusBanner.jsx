import { useEffect, useState } from 'react';
import { AlertTriangle, Database } from 'lucide-react';
import { metaService } from '../services/endpoints';

/**
 * Displays a clear, honest warning ONLY when the backend server is offline,
 * MongoDB is disconnected, or JWT_SECRET is not configured yet.
 */
export default function ServerStatusBanner() {
  const [issue, setIssue] = useState(null);

  useEffect(() => {
    let mounted = true;
    metaService
      .health()
      .then(({ data }) => {
        if (!mounted) return;
        if (data?.database !== 'connected') {
          setIssue({
            type: 'db',
            title: 'MongoDB is not connected yet',
            detail:
              'Copy server/.env.example to server/.env and add your MONGO_URI and JWT_SECRET, then restart the backend server.',
          });
        } else if (data?.authConfigured === false) {
          setIssue({
            type: 'jwt',
            title: 'JWT_SECRET is missing',
            detail: 'Add a strong random JWT_SECRET to server/.env and restart the backend server.',
          });
        } else {
          setIssue(null);
        }
      })
      .catch(() => {
        if (!mounted) return;
        setIssue({
          type: 'offline',
          title: 'Backend server is not reachable',
          detail: 'Start the API server on port 5000 (`npm --prefix server run dev`) before signing in.',
        });
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (!issue) return null;

  const Icon = issue.type === 'db' ? Database : AlertTriangle;

  return (
    <div
      className="flex items-start gap-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900"
      role="status"
    >
      <Icon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        <p className="font-bold">{issue.title}</p>
        <p className="text-amber-800 leading-relaxed">{issue.detail}</p>
      </div>
    </div>
  );
}
