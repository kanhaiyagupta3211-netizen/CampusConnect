import { ArrowLeft, Shield } from 'lucide-react';
import Logo from '../components/Logo';
import Button from '../components/Button';

export default function AuthPlaceholderPage({ mode = 'login' }) {
  const isLogin = mode === 'login';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-8 space-y-6 text-center">
        <div className="flex justify-center">
          <Logo variant="light" size="lg" />
        </div>

        <div className="w-12 h-12 rounded-2xl bg-electric-50 border border-electric-100 flex items-center justify-center mx-auto">
          <Shield className="w-6 h-6 text-electric-600" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-navy-900">
            {isLogin ? 'Sign in to CampusConnect' : 'Create Student Account'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            This route is wired up and ready. Full JWT authentication, bcrypt password hashing,
            and MongoDB user persistence will be built in{' '}
            <span className="font-semibold text-navy-900">Phase 3</span>.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          <Button to="/" variant="primary" size="md" className="w-full">
            <ArrowLeft className="w-4 h-4" />
            Back to Landing Page
          </Button>
          <Button
            to={isLogin ? '/register' : '/login'}
            variant="ghost"
            size="sm"
            className="w-full"
          >
            {isLogin ? 'Go to Registration' : 'Go to Sign In'}
          </Button>
        </div>
      </div>
    </div>
  );
}
