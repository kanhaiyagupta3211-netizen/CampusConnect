import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Layers,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  UserCheck,
  Wrench,
  BarChart3,
  ClipboardList,
  Lock,
  Activity,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Button from '../components/Button';
import { metaService } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: Sparkles,
    title: 'Smart Duplicate Suggestions',
    description:
      'Before submitting, students see potentially similar issues matched by title, category, and location — reducing redundant tickets without auto-merging.',
  },
  {
    icon: ThumbsUp,
    title: 'Community Upvotes',
    description:
      'Students can upvote existing campus complaints to signal urgency, with strict duplicate-vote prevention per user in MongoDB.',
  },
  {
    icon: Building2,
    title: 'Structured Campus Locations',
    description:
      'Pinpoint every issue accurately across building, block, floor, classroom, or laboratory so maintenance teams arrive prepared.',
  },
  {
    icon: Activity,
    title: 'Live Status Timeline',
    description:
      'Follow every complaint step-by-step from Pending to Assigned, In Progress, and Resolved with timestamped history logs.',
  },
  {
    icon: Bell,
    title: 'Notification Center',
    description:
      'Stay updated automatically whenever a complaint is assigned, prioritized, updated, or resolved by campus administrators.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    description:
      'Administrators monitor category trends, location hotspots, monthly volume, and average resolution time computed from live database records.',
  },
];

const workflowStages = [
  {
    step: '01',
    key: 'pending',
    label: 'Pending',
    icon: ClipboardList,
    summary: 'Student submits issue with category, priority, and exact campus location.',
    detail:
      'The ticket is validated, checked for possible duplicates, and saved persistently with an initial timestamped history entry.',
    color: 'text-amber-600 bg-amber-50 border-amber-200',
  },
  {
    step: '02',
    key: 'assigned',
    label: 'Assigned',
    icon: UserCheck,
    summary: 'Admin reviews the report and assigns ownership to the right campus staff.',
    detail:
      'Priority can be adjusted if needed, an activity log is recorded, and the student receives an assignment notification.',
    color: 'text-electric-600 bg-electric-50 border-electric-200',
  },
  {
    step: '03',
    key: 'in_progress',
    label: 'In Progress',
    icon: Wrench,
    summary: 'Active resolution begins on-site with transparent progress updates.',
    detail:
      'Every status change appends to the complaint timeline so students always know work is actively underway.',
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
  },
  {
    step: '04',
    key: 'resolved',
    label: 'Resolved',
    icon: CheckCircle2,
    summary: 'Issue is closed with an admin resolution note and opened for feedback.',
    detail:
      'Students rate the resolution experience and leave comments to help improve campus service quality over time.',
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  },
];

const studentBenefits = [
  'Register and sign in securely with JWT authentication',
  'Submit complaints with category, priority, and campus location',
  'Discover similar issues before filing duplicates',
  'Upvote existing complaints to prioritize shared problems',
  'Track every status transition on a visual timeline',
  'Receive notifications and submit post-resolution ratings',
];

const adminBenefits = [
  'Protected admin access backed by server-side role checks',
  'Search, filter, and manage complaints across the entire campus',
  'Assign complaints, adjust priority, and record resolution notes',
  'Monitor full activity history for accountability',
  'Manage registered student and staff accounts',
  'Analyze real database metrics, hotspots, and resolution speed',
];

const faqs = [
  {
    q: 'Can anyone register as an Administrator?',
    a: 'No. Public registration strictly creates Student accounts. Admin access is protected on the backend using role-based authorization middleware.',
  },
  {
    q: 'What happens if two students report the same issue?',
    a: 'CampusConnect surfaces potentially similar complaints based on title, category, and location. Students can choose to upvote the existing complaint instead of creating a duplicate, though tickets are never merged automatically.',
  },
  {
    q: 'How are complaint statistics calculated?',
    a: 'All dashboard metrics, category breakdowns, location hotspots, average resolution times, and monthly trends are queried directly from MongoDB using aggregation pipelines.',
  },
  {
    q: 'What technologies power CampusConnect?',
    a: 'It is built with the MERN stack: React.js + Vite + Tailwind CSS on the frontend, Node.js + Express.js REST APIs on the backend, and MongoDB Atlas with Mongoose for persistent storage.',
  },
];

export default function LandingPage() {
  const [activeStage, setActiveStage] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [apiStatus, setApiStatus] = useState('checking');
  const [publicStats, setPublicStats] = useState(null);
  const { isAuthenticated, isAdmin } = useAuth();

  useEffect(() => {
    let mounted = true;
    metaService
      .getMeta()
      .then(({ data }) => {
        if (!mounted) return;
        setApiStatus('online');
        if (data?.publicStats) {
          setPublicStats(data.publicStats);
        }
      })
      .catch(() => {
        if (mounted) setApiStatus('offline');
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentStage = workflowStages[activeStage];
  const StageIcon = currentStage.icon;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-navy-950 text-white">
          <div className="absolute inset-0 hero-grid opacity-25 pointer-events-none" />
          <div className="absolute -top-32 right-0 w-[34rem] h-[34rem] rounded-full bg-electric-500/20 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -left-20 w-[28rem] h-[28rem] rounded-full bg-electric-600/15 blur-3xl pointer-events-none" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-7 space-y-7">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-xs font-medium text-electric-100">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      apiStatus === 'online'
                        ? 'bg-emerald-400 animate-pulse'
                        : apiStatus === 'offline'
                          ? 'bg-amber-400'
                          : 'bg-slate-400'
                    }`}
                  />
                  <span>
                    {apiStatus === 'online'
                      ? 'API Connected · Smart Campus Platform'
                      : apiStatus === 'offline'
                        ? 'Smart Campus Platform · Backend Offline'
                        : 'Checking API Status...'}
                  </span>
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
                  Campus issues resolved with{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-electric-400 to-sky-300">
                    clarity & speed.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                  CampusConnect unifies complaint reporting, duplicate detection, community
                  upvoting, status tracking, and admin analytics into one modern workspace built
                  for colleges.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {isAuthenticated ? (
                    <Button to={isAdmin ? '/admin' : '/dashboard'} variant="primary" size="lg">
                      Go to Dashboard
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <>
                      <Button to="/register" variant="primary" size="lg">
                        Report a Campus Issue
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                      <Button to="/login" variant="outlineLight" size="lg">
                        Sign in to Dashboard
                      </Button>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs sm:text-sm text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-electric-400" />
                    Role-based access control
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-electric-400" />
                    Timestamped tracking
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquareHeart className="w-4 h-4 text-electric-400" />
                    Resolution feedback
                  </span>
                </div>
              </div>

              {/* Right Interactive Workflow Preview */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-navy-900/90 border border-white/15 shadow-2xl shadow-black/40 p-6 backdrop-blur-md">
                  <div className="flex items-center justify-between pb-4 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-electric-400" />
                      <span className="text-sm font-semibold text-white">
                        Complaint Lifecycle
                      </span>
                    </div>
                    <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-electric-500/20 text-electric-100 border border-electric-400/30">
                      Interactive Preview
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-5">
                    {workflowStages.map((stage, idx) => {
                      const isActive = idx === activeStage;
                      const isPassed = idx < activeStage;
                      return (
                        <button
                          key={stage.key}
                          type="button"
                          onClick={() => setActiveStage(idx)}
                          className={`flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-xl border text-center transition-all ${
                            isActive
                              ? 'bg-electric-500 border-electric-400 text-white shadow-md shadow-electric-500/30'
                              : isPassed
                                ? 'bg-white/10 border-white/15 text-electric-100'
                                : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span className="text-[10px] font-bold opacity-80">{stage.step}</span>
                          <span className="text-[11px] font-semibold leading-tight">
                            {stage.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 rounded-xl bg-white/5 border border-white/10 p-5 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-electric-500/20 border border-electric-400/30 flex items-center justify-center">
                        <StageIcon className="w-5 h-5 text-electric-400" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">
                          Stage {currentStage.step} of 04
                        </p>
                        <h3 className="text-base font-bold text-white">{currentStage.label}</h3>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-slate-200">{currentStage.summary}</p>
                    <p className="text-xs leading-relaxed text-slate-400">{currentStage.detail}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                    <span>Click any stage above to inspect</span>
                    <span className="inline-flex items-center gap-1 text-electric-400 font-medium">
                      <Lock className="w-3.5 h-3.5" />
                      JWT Protected
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Real Live Public Stats (rendered ONLY when MongoDB returns real counts) */}
        {publicStats && (
          <section className="bg-navy-900 text-white border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
                <div className="space-y-1">
                  <p className="text-3xl sm:text-4xl font-extrabold text-white">
                    {publicStats.totalComplaints}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Complaints Logged
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-3xl sm:text-4xl font-extrabold text-electric-400">
                    {publicStats.resolvedComplaints}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Issues Resolved
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-3xl sm:text-4xl font-extrabold text-emerald-400">
                    {publicStats.totalStudents}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Active Students
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Tech Strip */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-xs sm:text-sm font-semibold text-slate-500">
              <span className="text-slate-400 uppercase tracking-widest text-[11px]">
                Powered by
              </span>
              <span className="text-navy-800">React + Vite</span>
              <span className="text-navy-800">Tailwind CSS</span>
              <span className="text-navy-800">Node.js & Express</span>
              <span className="text-navy-800">MongoDB Atlas</span>
              <span className="text-navy-800">JWT & bcrypt</span>
              <span className="text-navy-800">Recharts</span>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-electric-600">
              Core Capabilities
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
              Everything a modern campus needs to stay responsive
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              Purpose-built workflows eliminate lost emails and unmonitored spreadsheets with
              structured, accountable complaint management.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="group bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-electric-200 transition-all duration-200"
                >
                  <div className="w-11 h-11 rounded-xl bg-electric-50 border border-electric-100 flex items-center justify-center mb-5 group-hover:bg-electric-500 transition-colors">
                    <Icon className="w-5 h-5 text-electric-600 group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="text-base font-bold text-navy-900 mb-2">{feature.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{feature.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="scroll-mt-20 bg-white border-y border-slate-200 py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
              <p className="text-xs font-bold uppercase tracking-widest text-electric-600">
                How It Works
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
                Transparent four-stage complaint tracking
              </h2>
              <p className="text-slate-600 text-sm sm:text-base">
                Every issue moves through a clear, auditable status pipeline from submission to
                verified resolution.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {workflowStages.map((stage) => {
                const Icon = stage.icon;
                return (
                  <div
                    key={stage.key}
                    className="relative rounded-2xl bg-slate-50 border border-slate-200 p-6 flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border ${stage.color}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-2xl font-extrabold text-slate-200 select-none">
                        {stage.step}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-navy-900">{stage.label}</h3>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                        {stage.summary}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Roles Comparison */}
        <section id="roles" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-electric-600">
              Built for Both Sides
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
              Tailored dashboards for Students & Administrators
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm flex flex-col">
              <div className="inline-flex w-fit items-center gap-2 px-3 py-1 rounded-full bg-electric-50 text-electric-700 text-xs font-bold mb-4">
                Student Portal
              </div>
              <h3 className="text-2xl font-bold text-navy-900 mb-2">
                Voice issues & stay informed
              </h3>
              <p className="text-sm text-slate-600 mb-6">
                Everything students need to report facility problems quickly and follow them to
                closure.
              </p>
              <ul className="space-y-3 mb-8 flex-1">
                {studentBenefits.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-electric-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button to="/register" variant="primary" size="md" className="w-full sm:w-fit">
                Create Student Account
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="bg-navy-900 text-white rounded-2xl border border-navy-700 p-8 shadow-lg flex flex-col">
              <div className="inline-flex w-fit items-center gap-2 px-3 py-1 rounded-full bg-electric-500/20 text-electric-100 border border-electric-400/30 text-xs font-bold mb-4">
                Admin Command Center
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">
                Coordinate, resolve & analyze
              </h3>
              <p className="text-sm text-slate-300 mb-6">
                Centralized control to assign campus teams, verify fixes, and spot recurring
                infrastructure issues.
              </p>
              <ul className="space-y-3 mb-8 flex-1">
                {adminBenefits.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-200">
                    <ShieldCheck className="w-4 h-4 text-electric-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button to="/login" variant="outlineLight" size="md" className="w-full sm:w-fit">
                Admin Sign In
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 bg-white border-t border-slate-200 py-20 lg:py-24">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center space-y-3 mb-12">
              <p className="text-xs font-bold uppercase tracking-widest text-electric-600">FAQ</p>
              <h2 className="text-3xl font-extrabold text-navy-900 tracking-tight">
                Common questions
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-100/80 transition-colors"
                    >
                      <span className="text-sm sm:text-base font-semibold text-navy-900">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-electric-600' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-3 bg-white">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-electric-600 p-8 sm:p-12 lg:p-16 text-white text-center relative overflow-hidden shadow-xl">
            <div className="absolute inset-0 hero-grid opacity-15 pointer-events-none" />
            <div className="relative max-w-2xl mx-auto space-y-5">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Ready to make campus maintenance smarter?
              </h2>
              <p className="text-slate-200 text-sm sm:text-base">
                Create your student account in seconds to report issues, upvote shared concerns,
                and track real-time resolutions.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <Button to="/register" variant="outline" size="lg">
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button to="/login" variant="outlineLight" size="lg">
                  Sign in
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
