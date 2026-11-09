import React, { useEffect, useState } from 'react';
import { Award, Brain, CheckCircle2, Flame, Lock, Sparkles } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { dashboardApi } from '../services/dashboardApi';
import { knowledgeApi } from '../services/knowledgeApi';
import { authApi } from '../services/authApi';

type Milestone = {
  id: string;
  title: string;
  description: string;
  icon: typeof Award;
  current: number;
  target: number;
};

export const AchievementsScreen: React.FC = () => {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    Promise.all([authApi.me(), dashboardApi.get(), knowledgeApi.listConcepts()])
      .then(([profile, analytics, concepts]) => {
        if (!active) return;
        const linkedConcepts = concepts.filter((concept) => concept.relatedConceptIds.length > 0).length;
        const completedMilestones: Milestone[] = [
          {
            id: 'strong-memory',
            title: 'Memory Builder',
            description: 'Reach 30 concepts with strong mastery.',
            icon: Award,
            current: concepts.filter((concept) => concept.status === 'strong').length,
            target: 30,
          },
          {
            id: 'streak',
            title: 'Consistent Learner',
            description: 'Build a 10-day learning streak.',
            icon: Flame,
            current: profile.streakDays,
            target: 10,
          },
          {
            id: 'concepts',
            title: 'Knowledge Builder',
            description: 'Create 30 knowledge concepts from your materials.',
            icon: Brain,
            current: concepts.length,
            target: 30,
          },
          {
            id: 'quizzes',
            title: 'Quiz Practice',
            description: 'Complete 5 quizzes.',
            icon: Sparkles,
            current: analytics.quizCount,
            target: 5,
          },
          {
            id: 'connections',
            title: 'Connector',
            description: 'Create 15 connected concepts in your knowledge graph.',
            icon: Brain,
            current: linkedConcepts,
            target: 15,
          },
        ];
        setMilestones(completedMilestones);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load your learning milestones.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const unlocked = milestones.filter((item) => item.current >= item.target).length;

  return (
    <div id="screen-achievements" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Achievements" subtitle={isLoading ? 'Loading your progress...' : `${unlocked} of ${milestones.length} milestones reached`} showBack />
      <div className="px-5 pt-4 space-y-3">
        {isLoading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading milestones from your account...</p>
        ) : error ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button onClick={() => setRetryKey((key) => key + 1)} className="mt-3 text-xs font-semibold text-[#6C5CE7]">Retry</button>
          </div>
        ) : milestones.length ? (
          milestones.map((item) => {
            const Icon = item.icon;
            const isUnlocked = item.current >= item.target;
            return (
              <div key={item.id} className={`p-4 rounded-3xl border flex items-center justify-between ${isUnlocked ? 'bg-white border-[#EAE6DF] shadow-xs' : 'bg-[#FAF8F5]/60 border-[#EAE6DF]'}`}>
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${isUnlocked ? 'bg-[#ECE7F9] text-[#6C5CE7]' : 'bg-[#EAE6DF] text-[#A0A4B0]'}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1E1F24] flex items-center gap-1.5">
                      <span>{item.title}</span>
                      {isUnlocked && <CheckCircle2 className="w-3.5 h-3.5 text-[#2ECC71]" />}
                    </h4>
                    <p className="text-[10px] text-[#717582] mt-0.5 max-w-[220px]">{item.description}</p>
                    <span className="text-[9px] text-[#8A8F9E] block mt-1">
                      {Math.min(item.current, item.target)} / {item.target}
                    </span>
                  </div>
                </div>
                {!isUnlocked && <Lock className="w-4 h-4 text-[#A0A4B0] shrink-0" />}
              </div>
            );
          })
        ) : (
          <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] text-center text-xs text-[#717582]">
            No milestone progress is available yet.
          </div>
        )}
      </div>
    </div>
  );
};
