import { useEffect, useState } from 'react';
import { Server, Database, CheckCircle2, AlertCircle, RefreshCw, Layers } from 'lucide-react';
import api from './services/api';

function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const checkHealth = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/health');
      setHealth(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Backend API is not reachable right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-navy-900 px-8 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-electric-500/20 border border-electric-400/30">
              <Layers className="w-6 h-6 text-electric-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">CampusConnect</h1>
              <p className="text-sm text-slate-300">
                Phase 1: MERN Architecture & Setup Verified
              </p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <p className="text-slate-600 text-sm leading-relaxed">
            Your React + Vite + Tailwind frontend is running and configured to communicate with
            the Node.js + Express backend through Axios.
          </p>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Server className="w-4 h-4 text-electric-500" />
                Backend API Status
              </div>
              {loading ? (
                <span className="text-xs font-medium text-slate-500">Checking...</span>
              ) : health?.status === 'ok' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                  <AlertCircle className="w-3.5 h-3.5" /> Offline
                </span>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <Database className="w-4 h-4 text-electric-500" />
                MongoDB Atlas Status
              </div>
              <span className="text-xs font-medium text-slate-600 capitalize">
                {loading ? 'Checking...' : health?.database || 'unavailable'}
              </span>
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}
          </div>

          <button
            onClick={checkHealth}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 bg-electric-500 hover:bg-electric-600 disabled:opacity-60 text-white font-semibold text-sm py-3 px-4 rounded-xl transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Re-check Backend Connection
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
