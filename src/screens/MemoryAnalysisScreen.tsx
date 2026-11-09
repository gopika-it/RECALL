import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TopBar } from '../components/Navigation/TopBar';
import { progressApi, ProgressConcept, ProgressSummary } from '../services/progressApi';

const groups: Array<{
  key: 'strong' | 'needsPractice' | 'forgettingSoon' | 'insufficientData';
  title: string;
  icon: typeof ShieldCheck;
  tone: string;
  detail: string;
}> = [
  { key: 'strong', title: 'Strong', icon: ShieldCheck, tone: 'text-[#2ECC71]', detail: 'Strong retention' },
  { key: 'needsPractice', title: 'Needs Practice', icon: TrendingUp, tone: 'text-[#E67E22]', detail: 'Practice recommended' },
  { key: 'forgettingSoon', title: 'Forgetting Soon', icon: AlertTriangle, tone: 'text-[#E74C3C]', detail: 'Review recommended' },
  { key: 'insufficientData', title: 'Not Yet Assessed', icon: BrainCircuit, tone: 'text-[#7C6EE6]', detail: 'Complete a quiz or review to assess retention' },
];

export const MemoryAnalysisScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    progressApi.get()
      .then((result) => {
        if (active) setProgress(result);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load memory analysis.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  const groupsWithItems = progress
    ? groups.map((group) => ({ ...group, concepts: progress[group.key] }))
    : [];
  const recommendedConcept = progress?.forgettingSoon[0] || progress?.needsPractice[0];

  return (
    <div id="screen-memory-analysis" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Your Memory" subtitle="Retention based on your learning activity" showBack />

      <div className="px-5 pt-3 space-y-4">
        {isLoading ? (
          <p className="py-12 text-center text-xs text-[#717582]">Loading your learning progress...</p>
        ) : error ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button onClick={() => setRetryKey((key) => key + 1)} className="mt-3 text-xs font-semibold text-[#6C5CE7]">Retry</button>
          </div>
        ) : progress ? (
          <>
            <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#7C6EE6] font-display">Overall Retention</span>
                <h2 className="text-3xl font-extrabold font-display text-[#1E1F24] tracking-tight mt-1">
                  {progress.overallProgress === null ? '—' : `${Math.round(progress.overallProgress)}%`}
                  <span className="text-sm font-semibold text-[#8A8F9E]"> Mastery</span>
                </h2>
                <p className="text-xs text-[#717582] mt-1">{progress.conceptCount} concepts tracked</p>
              </div>
              <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                <svg className="w-16 h-16 -rotate-90">
                  <circle cx="32" cy="32" r="26" className="stroke-[#EAE6DF]" strokeWidth="5" fill="transparent" />
                  {progress.overallProgress !== null && (
                    <circle
                      cx="32" cy="32" r="26" className="stroke-[#7C6EE6]" strokeWidth="5"
                      strokeDasharray={163.3}
                      strokeDashoffset={163.3 - (163.3 * progress.overallProgress) / 100}
                      strokeLinecap="round" fill="transparent"
                    />
                  )}
                </svg>
                <BrainCircuit className="w-6 h-6 text-[#7C6EE6] absolute" />
              </div>
            </div>

            {recommendedConcept && (
              <div className="p-5 rounded-3xl bg-[#FAF6FF] border border-[#E0D8F4] shadow-xs">
                <div className="flex items-center gap-2 mb-1.5">
                  <BrainCircuit className="w-4 h-4 text-[#7C6EE6]" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6C5CE7]">Start a review</span>
                </div>
                <h3 className="text-sm font-bold text-[#1E1F24] font-display">{recommendedConcept.title}</h3>
                <p className="text-xs text-[#4A4E69] mt-1 leading-relaxed">
                  {recommendedConcept.status === 'forgetting_soon'
                    ? 'This concept has low recent mastery and is a good candidate for review.'
                    : 'This concept is marked as needing additional practice.'}
                </p>
                <button
                  onClick={() => navigateTo('focused-revision')}
                  className="mt-3.5 w-full py-2.5 px-4 rounded-xl bg-[#7C6EE6] hover:bg-[#6C5CE7] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <span>Open Revision</span><ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {groupsWithItems.map(({ key, title, icon: Icon, tone, detail, concepts }) => (
              <section key={key} className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${tone}`} />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1E1F24]">{title}</span>
                  </div>
                  <span className="text-[11px] text-[#8A8F9E]">{concepts.length}</span>
                </div>
                {concepts.length ? (
                  <div className="space-y-2">
                    {concepts.map((concept: ProgressConcept) => (
                      <button
                        key={concept.id}
                        onClick={() => navigateTo('knowledge-card-detail', { conceptId: concept.id })}
                        className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-[#FAF8F5] text-left"
                      >
                        <span className="text-xs font-medium text-[#1E1F24]">{concept.title}</span>
                        <span className={`text-xs font-bold ${tone}`}>{concept.mastery === null ? '—' : `${concept.mastery}%`}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#8A8F9E]">{detail}</p>
                )}
              </section>
            ))}
          </>
        ) : null}
      </div>
    </div>
  );
};
