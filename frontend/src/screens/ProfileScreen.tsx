import React, { useEffect, useState } from 'react';
import {
  Award,
  Sliders,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
  Flame,
  Brain,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TopBar } from '../components/Navigation/TopBar';
import { authApi } from '../services/authApi';
import { UserProfile } from '../types';

export const ProfileScreen: React.FC = () => {
  const { logout, navigateTo } = useLearning();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    authApi.me()
      .then((userProfile) => {
        if (active) setProfile(userProfile);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load your profile.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const menuItems = [
    {
      id: 'analytics',
      title: 'Learning Analytics',
      desc: 'Memory strength, mastery and progress',
      icon: Brain,
      screen: 'memory-analysis' as const,
    },
    {
      id: 'achievements',
      title: 'Achievements',
      desc: 'Milestones & memory badges',
      icon: Award,
      screen: 'achievements' as const,
    },
    {
      id: 'preferences',
      title: 'Learning Preferences',
      desc: 'Daily target, pace & spaced repetition',
      icon: Sliders,
      screen: 'learning-preferences' as const,
    },
    {
      id: 'notifications',
      title: 'Notifications',
      desc: 'Recent activity & concepts due for review',
      icon: Bell,
      screen: 'notifications' as const,
    },
    {
      id: 'settings',
      title: 'Settings',
      desc: 'Account, data export & privacy',
      icon: Settings,
      screen: 'settings' as const,
    },
  ];

  return (
    <div
      id="screen-profile"
      className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto"
    >
      <TopBar title="My Profile" subtitle="Progress, achievements and account settings" />

      <div className="px-5 pt-3 space-y-4">
        {isLoading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading your profile...</p>
        ) : error ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button
              onClick={() => setRetryKey((current) => current + 1)}
              className="mt-3 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : profile ? (
          <>
        {/* USER HERO CARD */}
        <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)] text-center">
          <div className="relative w-20 h-20 mx-auto mb-3 rounded-full bg-[#ECE7F9] text-[#5342D6] border-2 border-[#5342D6]/20 shadow-xs flex items-center justify-center text-2xl font-bold">
            {profile.name
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((part) => part[0].toUpperCase())
              .join('')}
          </div>

          <h2 className="text-xl font-bold font-display text-[#1E1F24] tracking-tight">
            {profile.name}
          </h2>
          <p className="text-xs text-[#717582] mt-0.5">
            {profile.email}
          </p>
          <span className="inline-block mt-2 py-0.5 px-3 rounded-full bg-[#F0EBFC] text-[10px] font-semibold text-[#5342D6]">
            Learning Profile
          </span>
        </div>

        {/* 4 CORE STATS (SPEC REQUIREMENT) */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Concepts Learned */}
          <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-2 mb-1 text-[#5342D6]">
              <BookOpen className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F9E]">
                Concepts
              </span>
            </div>
            <span className="text-2xl font-extrabold font-display text-[#1E1F24]">
              {profile.conceptsCount}
            </span>
            <span className="block text-[10px] text-[#717582] mt-0.5">Saved concepts</span>
          </div>

          {/* Quizzes Taken */}
          <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-2 mb-1 text-[#5342D6]">
              <Brain className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F9E]">
                Quizzes
              </span>
            </div>
            <span className="text-2xl font-extrabold font-display text-[#1E1F24]">
              {profile.quizzesCount}
            </span>
            <span className="block text-[10px] text-[#717582] mt-0.5">Completed sessions</span>
          </div>

          {/* Retention */}
          <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-2 mb-1 text-[#10B981]">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F9E]">
                Retention
              </span>
            </div>
            <span className="text-2xl font-extrabold font-display text-[#1E1F24]">
              {profile.retentionRate === null || profile.retentionRate === undefined
                ? '—'
                : `${profile.retentionRate}%`}
            </span>
            <span className="block text-[10px] text-[#717582] mt-0.5">
              {profile.retentionRate === null || profile.retentionRate === undefined
                ? 'Quiz or review to calculate'
                : 'Estimated recall accuracy'}
            </span>
          </div>

          {/* Day Streak */}
          <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_24px_rgba(0,0,0,0.02)]">
            <div className="flex items-center gap-1.5 mb-1 text-[#F97316]">
              <Flame className="w-4 h-4 fill-[#F97316]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A8F9E]">
                Day Streak
              </span>
            </div>
            <span className="text-2xl font-extrabold font-display text-[#1E1F24]">
              {profile.streakDays} {profile.streakDays === 1 ? 'Day' : 'Days'}
            </span>
            <span className="block text-[10px] text-[#717582] mt-0.5">Consistency streak</span>
          </div>
        </div>

        {/* MENU ITEMS */}
        <div className="p-2 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                id={`profile-menu-${item.id}`}
                onClick={() => navigateTo(item.screen)}
                className="p-3 rounded-2xl hover:bg-[#FAF8F5] cursor-pointer flex items-center justify-between transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#FAF8F5] group-hover:bg-[#ECE7F9] text-[#7C6EE6] flex items-center justify-center transition-colors">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#1E1F24] group-hover:text-[#6C5CE7] transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-[10px] text-[#8A8F9E]">{item.desc}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#A0A4B0] group-hover:text-[#7C6EE6] transition-colors" />
              </div>
            );
          })}
        </div>

        {/* LOGOUT BUTTON */}
        <button
          id="profile-logout-btn"
          onClick={logout}
          className="w-full py-3.5 rounded-2xl bg-white border border-[#EAE6DF] hover:bg-[#FDF2F2] hover:border-[#F5C2C2] text-[#E74C3C] text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out of RECALL</span>
        </button>
          </>
        ) : null}
      </div>
    </div>
  );
};
