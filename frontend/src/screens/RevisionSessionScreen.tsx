import React, { useEffect, useState } from 'react';
import { Check, ArrowRight, Eye, CheckCircle2 } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { knowledgeApi } from '../services/knowledgeApi';
import { progressApi } from '../services/progressApi';
import { Concept, RevisionItem } from '../types';
import { TopBar } from '../components/Navigation/TopBar';

type RevisionConcept = RevisionItem & Partial<Pick<Concept,
  'summary' | 'category' | 'keyPoints' | 'simpleExample' | 'resourceTitle'
>>;

export const RevisionSessionScreen: React.FC = () => {
  const { navigateTo, goBack } = useLearning();
  const [revisionList, setRevisionList] = useState<RevisionConcept[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [sessionResults, setSessionResults] = useState<Array<{ id: string; title: string; remembered: boolean }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([progressApi.revision(), knowledgeApi.listConcepts()])
      .then(([revision, allConcepts]) => {
        if (!active) return;
        const byId = new Map(allConcepts.map((concept) => [concept.id, concept]));
        setRevisionList(revision.concepts.map((item) => ({
          ...item,
          ...byId.get(item.id),
        })));
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load your revision session.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentConcept = revisionList[currentIndex];
  const progressPercent = revisionList.length ? ((currentIndex + 1) / revisionList.length) * 100 : 0;

  const handleRating = async (remembered: boolean) => {
    if (!currentConcept || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      await progressApi.rate(currentConcept.id, remembered);
      setSessionResults((previous) => [
        ...previous,
        { id: currentConcept.id, title: currentConcept.title, remembered },
      ]);
      if (currentIndex < revisionList.length - 1) {
        setCurrentIndex((index) => index + 1);
        setShowDetails(false);
      } else {
        setSessionCompleted(true);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to save your revision rating.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] max-w-md mx-auto">
        <TopBar title="Revision Session" subtitle="Preparing review items" showBack />
        <p className="px-5 pt-12 text-center text-xs text-[#717582]">Loading your revision session...</p>
      </div>
    );
  }

  if (error && !currentConcept && !sessionCompleted) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] max-w-md mx-auto">
        <TopBar title="Revision Session" subtitle="Review progress" showBack />
        <div className="px-5 pt-12 text-center">
          <p role="alert" className="text-xs text-red-700">{error}</p>
          <button onClick={goBack} className="mt-4 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold">Go Back</button>
        </div>
      </div>
    );
  }

  if (sessionCompleted) {
    const rememberedCount = sessionResults.filter((result) => result.remembered).length;
    return (
      <div id="screen-revision-complete" className="min-h-screen pb-12 bg-[#FAF8F5] max-w-md mx-auto">
        <TopBar title="Revision Complete" subtitle="Session results" showBack />
        <div className="px-5 pt-6 flex flex-col justify-between min-h-[calc(100dvh-64px)]">
          <div>
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-3xl bg-[#ECE7F9] text-[#7C6EE6] flex items-center justify-center mx-auto mb-3">
                <Check className="w-7 h-7 stroke-[2.5]" />
              </div>
              <h1 className="text-2xl font-bold font-display text-[#1E1F24] tracking-tight">Revision Complete</h1>
              <p className="text-xs text-[#717582] mt-1">You reviewed {revisionList.length} due concepts.</p>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs mb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9E]">Session Results</span>
                <span className="text-xs font-bold text-[#7C6EE6]">{rememberedCount} / {revisionList.length} Remembered</span>
              </div>
              <div className="space-y-2">
                {sessionResults.map((result) => (
                  <div key={result.id} className="flex items-center justify-between p-2 rounded-xl bg-[#FAF8F5]">
                    <span className="text-xs font-medium text-[#1E1F24]">{result.title}</span>
                    <span className={`text-[10px] font-bold py-0.5 px-2 rounded-full ${result.remembered ? 'bg-[#EDFBF2] text-[#2ECC71]' : 'bg-[#FDF2F2] text-[#E74C3C]'}`}>
                      {result.remembered ? 'Remembered' : 'Still Unsure'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={() => navigateTo('smart-quiz')}
            className="w-full py-4 px-6 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] text-white font-medium text-xs flex items-center justify-center gap-2"
          >
            Practice with Smart Quiz <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (!currentConcept) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] max-w-md mx-auto">
        <TopBar title="Revision Session" subtitle="No items due" showBack />
        <div className="px-5 pt-12 text-center">
          <h2 className="text-lg font-bold text-[#1E1F24]">Nothing to revise</h2>
          <p className="text-xs text-[#717582] mt-2">There are no concepts currently due for practice.</p>
          <button onClick={() => navigateTo('knowledge-hub')} className="mt-4 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold">
            Back to Knowledge
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="screen-revision-session" className="min-h-screen pb-10 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Revision Session" subtitle="Recall what you have learned" showBack />
      <div className="px-5 pt-4 flex flex-col justify-between min-h-[calc(100dvh-64px)]">
      <div>
        <div className="flex items-center justify-between mb-3 text-xs text-[#8A8F9E]">
          <button onClick={goBack} className="text-xs font-semibold text-[#717582] hover:text-[#1E1F24]">Exit</button>
          <span className="font-semibold text-[#1E1F24]">Concept {currentIndex + 1} of {revisionList.length}</span>
          <span className="text-[11px] text-[#7C6EE6] font-medium">Focused Revision</span>
        </div>
        <div className="w-full bg-[#EAE6DF] h-1.5 rounded-full overflow-hidden mb-6">
          <div className="bg-[#7C6EE6] h-full rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }} />
        </div>
        <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)] mb-4">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-semibold text-[#7C6EE6] uppercase tracking-wider">
                {currentConcept.topic || 'Concept'}{currentConcept.category ? ` · ${currentConcept.category}` : ''}
              </span>
              <h2 className="text-xl font-bold font-display text-[#1E1F24] tracking-tight mt-1">{currentConcept.title}</h2>
            </div>
            <span className="text-xs font-bold text-[#8A8F9E] bg-[#FAF8F5] px-2 py-1 rounded-xl border border-[#EAE6DF]">
              {currentConcept.mastery === null ? '—' : `${currentConcept.mastery}%`}
            </span>
          </div>
          <p className="text-xs text-[#4A4E69] leading-relaxed mt-3">{currentConcept.summary || 'Review this concept from your learning material.'}</p>
          {!showDetails ? (
            <button onClick={() => setShowDetails(true)} className="mt-5 w-full py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold flex items-center justify-center gap-1.5 border border-[#EAE6DF]">
              <Eye className="w-3.5 h-3.5" /> Reveal Core Notes & Example
            </button>
          ) : (
            <div className="mt-4 pt-3 border-t border-[#F2EFE9] space-y-3">
              {currentConcept.keyPoints?.length ? (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7C6EE6] block mb-1">Key Points</span>
                  <ul className="space-y-1">
                    {currentConcept.keyPoints.slice(0, 3).map((point, index) => (
                      <li key={`${index}-${point}`} className="text-[11px] text-[#4A4E69]">{point}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {currentConcept.simpleExample && (
                <div className="p-3 rounded-2xl bg-[#FAF6FF] border border-[#E4DCF9]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#6C5CE7] block mb-1">Example</span>
                  <p className="text-[11px] text-[#393C4A] italic">{currentConcept.simpleExample}</p>
                </div>
              )}
            </div>
          )}
        </div>
        {error && <p role="alert" className="text-xs text-red-700 mt-2">{error}</p>}
      </div>
      <div className="space-y-3 pt-2">
        <div className="text-center"><span className="text-[11px] text-[#8A8F9E] font-medium">How well do you remember this concept?</span></div>
        <div className="grid grid-cols-2 gap-3">
          <button id="revision-still-unsure-btn" disabled={isSaving} onClick={() => void handleRating(false)} className="py-3.5 px-4 rounded-2xl bg-white border border-[#EAE6DF] text-[#E74C3C] font-semibold text-xs flex items-center justify-center gap-2 shadow-xs disabled:opacity-50">
            Still Unsure
          </button>
          <button id="revision-i-remember-btn" disabled={isSaving} onClick={() => void handleRating(true)} className="py-3.5 px-4 rounded-2xl bg-[#7C6EE6] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-xs disabled:opacity-50">
            <CheckCircle2 className="w-4 h-4" /> {isSaving ? 'Saving...' : 'I Remember'}
          </button>
        </div>
      </div>
    </div>
    </div>
  );
};
