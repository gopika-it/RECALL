import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  CheckSquare,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileText,
  Flame,
  LoaderCircle,
  MessageCircle,
  PlusCircle,
  RefreshCw,
  Target,
  Zap,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { ApiError } from '../services/api';
import { authApi } from '../services/authApi';
import { DashboardActivity, dashboardApi } from '../services/dashboardApi';
import { materialsApi } from '../services/materialsApi';
import { ProgressSummary, progressApi } from '../services/progressApi';
import { Resource, UserProfile } from '../types';

function formatRelativeTime(value: string): string {
  const elapsedMs = Date.now() - new Date(value).getTime();
  const elapsedMinutes = Math.floor(elapsedMs / 60_000);
  if (elapsedMinutes < 1) return 'Just now';
  if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours}h ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays < 7) return `${elapsedDays}d ago`;
  return new Date(value).toLocaleDateString();
}

export const HomeDashboardScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  const [analytics, setAnalytics] = useState<Awaited<ReturnType<typeof dashboardApi.get>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUnauthorized(false);
    try {
      const [userProfile, userResources, userProgress, userAnalytics] = await Promise.all([
        authApi.me(),
        materialsApi.list(),
        progressApi.get(),
        dashboardApi.get(),
      ]);
      setProfile(userProfile);
      setResources(userResources);
      setProgress(userProgress);
      setAnalytics(userAnalytics);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your dashboard.');
      setUnauthorized(err instanceof ApiError && err.status === 401);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const concepts = progress
    ? [...progress.strong, ...progress.needsPractice, ...progress.forgettingSoon, ...progress.insufficientData]
    : [];
  const weakConcepts = progress
    ? [...progress.forgettingSoon, ...progress.needsPractice]
        .filter((concept) => concept.mastery !== null)
        .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))
        .slice(0, 3)
    : [];
  const currentResource =
    resources.find((resource) => resource.status === 'completed' && resource.conceptIds.length > 0) ??
    resources.find((resource) => resource.conceptIds.length > 0) ??
    resources[0];
  const currentConcept = currentResource
    ? concepts.find((concept) => concept.materialId === currentResource.id)
    : undefined;
  const revisionCount = progress ? progress.needsPractice.length + progress.forgettingSoon.length : 0;
  const greeting =
    now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const initials =
    profile?.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || '?';

  const openActivity = (activity: DashboardActivity) => {
    if (activity.type === 'review' && activity.conceptId) {
      navigateTo('knowledge-card-detail', { conceptId: activity.conceptId });
    } else if (activity.materialId) {
      navigateTo('resource-detail', { resourceId: activity.materialId });
    } else {
      navigateTo('smart-quiz');
    }
  };

  return (
    <div
      id="screen-home-dashboard"
      className="min-h-screen pb-28 bg-[#FAF8F5] max-w-md mx-auto px-5 pt-3 transition-all relative overflow-hidden"
    >
      <div className="w-56 h-56 rounded-full bg-[#ECE7F9]/70 blur-3xl absolute -top-12 -right-12 pointer-events-none" />

      <div className="dashboard-header flex items-center justify-between text-[11px] font-semibold text-[#1E1F24] pt-1 pb-3 px-1 md:hidden">
        <span>{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
        <div className="flex items-center gap-1.5">
          <div className="flex items-end gap-[1.5px] h-2.5">
            <span className="w-[2.5px] h-1 bg-[#1E1F24] rounded-xs" />
            <span className="w-[2.5px] h-1.5 bg-[#1E1F24] rounded-xs" />
            <span className="w-[2.5px] h-2 bg-[#1E1F24] rounded-xs" />
            <span className="w-[2.5px] h-2.5 bg-[#1E1F24] rounded-xs" />
          </div>
          <svg className="w-3 h-3 text-[#1E1F24]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 4C7.31 4 3.07 5.9 0 8.98L12 21 24 8.98C20.93 5.9 16.69 4 12 4zm0 2.5c3.96 0 7.55 1.57 10.19 4.12L12 18.39 1.81 10.62C4.45 8.07 8.04 6.5 12 6.5z" />
          </svg>
          <div className="w-5 h-2.5 border border-[#1E1F24] rounded-xs p-[1px] flex items-center">
            <div className="h-full w-3 bg-[#1E1F24] rounded-xs" />
          </div>
        </div>
      </div>

      <div className="dashboard-header flex items-center justify-between pt-1 mb-4 relative z-10">
        <div>
          <div className="flex items-center gap-1">
            <span className="font-display font-black text-xl text-[#3730A3] tracking-tight">RECALL</span>
            <span className="text-[#5342D6] text-sm -mt-2">✦</span>
          </div>
          <p className="text-[11px] text-[#717582] font-normal tracking-tight">
            Everything You Learn, Connected
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            id="home-bell-btn"
            onClick={() => navigateTo('notifications')}
            className="relative w-9 h-9 rounded-full bg-white/80 border border-[#EAE6DF] shadow-2xs flex items-center justify-center text-[#4A4E69] hover:bg-white transition-all"
            aria-label="Notifications"
          >
            <Bell className="w-4.5 h-4.5" />
          </button>
          <button
            id="home-avatar-btn"
            onClick={() => navigateTo('profile')}
            className="w-9 h-9 rounded-full overflow-hidden border border-[#EAE6DF] shadow-2xs hover:ring-2 hover:ring-[#5342D6]/40 transition-all bg-[#F3EFFE] flex items-center justify-center"
            aria-label="Profile"
          >
            <span className="text-xs font-bold text-[#5342D6]">{initials}</span>
          </button>
        </div>
      </div>

      <div className="dashboard-header flex items-start justify-between mb-5 relative z-10">
        <div>
          <h1 className="text-[22px] font-bold font-display text-[#1E1F24] tracking-tight flex items-center gap-1.5">
            <span>{greeting}, {profile?.name || 'there'}</span>
            <span className="text-xl">☀️</span>
          </h1>
          <p className="text-xs text-[#717582] mt-0.5">Ready to remember something today?</p>
        </div>
        <div className="text-right -rotate-6 transform select-none pointer-events-none pt-1">
          <span className="text-[10px] font-semibold font-display text-[#5342D6] block leading-tight">
            Small steps
          </span>
          <span className="text-[10px] font-semibold font-display text-[#5342D6] block leading-tight">
            build big memory
          </span>
          <span className="text-[10px] text-[#5342D6] block text-center mt-0.5">💜</span>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-sm text-[#717582]">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#5342D6]" />
          <span>Loading your learning dashboard…</span>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="lg:col-span-2 rounded-3xl border border-[#F2D6D3] bg-white p-5 text-center shadow-[0_4px_24px_rgba(0,0,0,0.02)]"
        >
          <AlertTriangle className="mx-auto mb-2 h-5 w-5 text-[#EF4444]" />
          <p className="text-sm font-semibold text-[#1E1F24]">Dashboard unavailable</p>
          <p className="mt-1 text-xs text-[#717582]">{error}</p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4E3EC8] px-4 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
            {unauthorized && (
              <button
                onClick={() => navigateTo('login')}
                className="rounded-full border border-[#EAE6DF] px-4 py-2 text-xs font-semibold text-[#5342D6]"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div
            id="home-todays-focus-card"
            onClick={() => navigateTo('focused-revision')}
            className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)] cursor-pointer hover:border-[#5342D6]/40 transition-all mb-4 group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#F0EBFC] text-[#5342D6] flex items-center justify-center shrink-0">
                  <Target className="w-4.5 h-4.5" />
                </div>
                <h2 className="text-sm font-bold font-display text-[#1E1F24] tracking-tight">Today's Focus</h2>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8A8F9E] group-hover:text-[#5342D6] transition-colors" />
            </div>
            <div className="grid grid-cols-3 divide-x divide-[#F0EDE6] pt-1">
              <div className="pr-3 text-left">
                <div className="flex items-center gap-1.5 text-[#5342D6] mb-1">
                  <BookOpen className="w-4 h-4" />
                  <span className="text-xl font-extrabold font-display text-[#1E1F24]">{revisionCount}</span>
                </div>
                <span className="text-[10px] text-[#717582] block leading-tight">concepts to revise</span>
              </div>
              <div className="px-3 text-left">
                <div className="flex items-center gap-1.5 text-[#5342D6] mb-1">
                  <CheckSquare className="w-4 h-4" />
                  <span className="text-xl font-extrabold font-display text-[#1E1F24]">
                    {analytics?.questionsToPractice ?? 0}
                  </span>
                </div>
                <span className="text-[10px] text-[#717582] block leading-tight">questions to practice</span>
              </div>
              <div className="pl-3 text-left">
                <div className="flex items-center gap-1.5 text-[#F97316] mb-1">
                  <Flame className="w-4 h-4 fill-[#F97316]" />
                  <span className="text-xl font-extrabold font-display text-[#1E1F24]">
                    {profile?.streakDays ?? 0}
                  </span>
                </div>
                <span className="text-[10px] text-[#717582] block leading-tight">day streak</span>
              </div>
            </div>
            <div className="mt-4 border-t border-[#F0EDE6] pt-3 flex items-center justify-between text-xs">
              <span className="text-[#717582]">Quiz performance</span>
              <span className="font-semibold text-[#1E1F24]">
                {analytics?.averageQuizScore === null || analytics?.averageQuizScore === undefined
                  ? 'No completed quizzes'
                  : `${analytics.averageQuizScore}% average · ${analytics.quizCount} ${analytics.quizCount === 1 ? 'quiz' : 'quizzes'}`}
              </span>
            </div>
          </div>

          <div
            id="home-continue-learning-card"
            className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)] mb-4 transition-all"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#F0EBFC] text-[#5342D6] flex items-center justify-center shrink-0">
                  <Bookmark className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-semibold text-[#5342D6]">Continue Learning</span>
              </div>
              <button onClick={() => navigateTo('resources')} className="text-[#8A8F9E] hover:text-[#5342D6]">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            {currentResource ? (
              <>
                <h3 className="text-base font-bold font-display text-[#1E1F24] tracking-tight mt-1">
                  {currentResource.title}
                </h3>
                <p className="text-xs text-[#717582] mt-0.5">
                  {currentConcept?.title || `${currentResource.conceptCount} concepts`}
                </p>
                <div className="flex items-center justify-between gap-4 mt-3 pt-1">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="flex-1 bg-[#EAE6F8] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#5342D6] h-full rounded-full transition-all duration-700"
                        style={{ width: `${currentConcept?.mastery ?? 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#1E1F24] shrink-0">
                      {currentConcept?.mastery == null ? '—' : `${currentConcept.mastery}%`}
                    </span>
                  </div>
                  <button
                    id="home-continue-btn"
                    onClick={() =>
                      currentConcept
                        ? navigateTo('knowledge-card-detail', { conceptId: currentConcept.id })
                        : navigateTo('resource-detail', { resourceId: currentResource.id })
                    }
                    className="py-2 px-5 rounded-full bg-[#4E3EC8] hover:bg-[#4335B3] active:scale-[0.98] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all shrink-0"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="py-3">
                <p className="text-xs text-[#717582]">Your learning materials will appear here.</p>
                <button
                  onClick={() => navigateTo('capture')}
                  className="mt-3 text-xs font-semibold text-[#5342D6] hover:underline"
                >
                  Add study material
                </button>
              </div>
            )}
          </div>

          <div
            id="home-weak-concepts-card"
            className="p-5 rounded-3xl bg-[#FFF9F8] border border-[#FCEEEB] shadow-[0_4px_24px_rgba(0,0,0,0.02)] mb-5"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
                <span className="text-sm font-bold font-display text-[#1E1F24]">Weak Concepts</span>
              </div>
              <button
                onClick={() => navigateTo('memory-analysis')}
                className="text-xs text-[#717582] hover:text-[#5342D6] font-medium flex items-center gap-0.5"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {weakConcepts.length ? (
              <div className="grid grid-cols-3 gap-2.5">
                {weakConcepts.map((concept, index) => {
                  const color = ['#EF4444', '#F59E0B', '#10B981'][index];
                  return (
                    <button
                      key={concept.id}
                      onClick={() => navigateTo('knowledge-card-detail', { conceptId: concept.id })}
                      className="text-left bg-white rounded-2xl p-3 border border-[#F3EDE8] shadow-2xs hover:border-[#EF4444]/40 transition-colors"
                    >
                      <span className="text-xs font-semibold text-[#1E1F24] block mb-2 truncate">
                        {concept.title}
                      </span>
                      <div className="w-full bg-[#F5ECE8] h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${concept.mastery ?? 0}%`, backgroundColor: color }}
                        />
                      </div>
                      <span className="text-[10px] font-bold block mt-1.5 text-right" style={{ color }}>
                        {concept.mastery}%
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="py-2 text-xs text-[#717582]">
                {concepts.length ? 'No concepts currently need extra practice.' : 'Your concepts will appear here after materials are processed.'}
              </p>
            )}
          </div>

          <div id="home-quick-actions" className="mb-5">
            <div className="flex items-center gap-1.5 mb-3 px-1">
              <Zap className="w-4 h-4 text-[#5342D6] fill-[#5342D6]" />
              <h3 className="text-sm font-bold font-display text-[#1E1F24]">Quick Actions</h3>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                id="quick-action-capture"
                onClick={() => navigateTo('capture')}
                className="bg-[#F4F0FF] border border-[#E8E0FA] rounded-3xl p-3.5 flex flex-col justify-between text-left hover:border-[#5342D6]/50 transition-all cursor-pointer shadow-2xs group"
              >
                <PlusCircle className="w-5 h-5 stroke-[2.2] text-[#5342D6] mb-2" />
                <span>
                  <span className="block text-xs font-bold text-[#1E1F24] group-hover:text-[#5342D6]">Capture</span>
                  <span className="block text-[10px] text-[#717582] mt-0.5 leading-tight">Add your study material</span>
                </span>
              </button>
              <button
                id="quick-action-ask-ai"
                onClick={() => navigateTo('ai-tutor')}
                className="bg-[#F0FBF5] border border-[#DCF5E8] rounded-3xl p-3.5 flex flex-col justify-between text-left hover:border-[#10B981]/50 transition-all cursor-pointer shadow-2xs group"
              >
                <MessageCircle className="w-5 h-5 stroke-[2.2] text-[#10B981] mb-2" />
                <span>
                  <span className="block text-xs font-bold text-[#1E1F24] group-hover:text-[#10B981]">Ask AI</span>
                  <span className="block text-[10px] text-[#717582] mt-0.5 leading-tight">Get instant help</span>
                </span>
              </button>
              <button
                id="quick-action-take-quiz"
                onClick={() => navigateTo('smart-quiz')}
                className="bg-[#F5F1FF] border border-[#EBE3FA] rounded-3xl p-3.5 flex flex-col justify-between text-left hover:border-[#5342D6]/50 transition-all cursor-pointer shadow-2xs group"
              >
                <ClipboardCheck className="w-5 h-5 stroke-[2.2] text-[#5342D6] mb-2" />
                <span>
                  <span className="block text-xs font-bold text-[#1E1F24] group-hover:text-[#5342D6]">Take Quiz</span>
                  <span className="block text-[10px] text-[#717582] mt-0.5 leading-tight">Test your knowledge</span>
                </span>
              </button>
            </div>
          </div>

          <div id="home-recent-learning" className="mb-4">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#1E1F24]" />
                <h3 className="text-sm font-bold font-display text-[#1E1F24]">Recent Learning</h3>
              </div>
              <button
                onClick={() => navigateTo('resources')}
                className="text-xs text-[#717582] hover:text-[#5342D6] font-medium flex items-center gap-0.5"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="bg-white rounded-3xl border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)] divide-y divide-[#F6F3EE] overflow-hidden">
              {analytics?.recentActivity.length ? (
                analytics.recentActivity.map((activity) => {
                  const isQuiz = activity.type === 'quiz';
                  const isReview = activity.type === 'review';
                  const itemColor = isQuiz
                    ? 'bg-[#EDE9FE] text-[#8B5CF6]'
                    : isReview
                      ? 'bg-[#DBEAFE] text-[#3B82F6]'
                      : 'bg-[#FEE2E2] text-[#EF4444]';
                  return (
                    <button
                      key={`${activity.type}-${activity.id}`}
                      onClick={() => openActivity(activity)}
                      className="w-full p-3.5 flex items-center justify-between text-left hover:bg-[#FAF8F5] transition-colors"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${itemColor}`}>
                          {isQuiz ? (
                            <ClipboardCheck className="w-4.5 h-4.5" />
                          ) : isReview ? (
                            <BookOpen className="w-4.5 h-4.5" />
                          ) : (
                            <FileText className="w-4.5 h-4.5" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold text-[#1E1F24]">{activity.title}</span>
                          <span className="block truncate text-[11px] text-[#717582] mt-0.5">{activity.description}</span>
                        </span>
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-[#8A8F9E] shrink-0 ml-2">
                        <span>{formatRelativeTime(activity.createdAt)}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="p-4 text-xs text-[#717582]">
                  No learning activity yet. Add a material or complete a quiz to get started.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
