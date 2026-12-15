import React, { useEffect, useMemo, useState } from 'react';
import {
  HelpCircle,
  Clock,
  ArrowRight,
  Sparkles,
  Zap,
  Target,
  Brain,
  AlertTriangle,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { TopBar } from '../components/Navigation/TopBar';
import { knowledgeApi } from '../services/knowledgeApi';
import { materialsApi } from '../services/materialsApi';
import { Concept, Resource } from '../types';

const quizTypes = [
  { id: 'concept', label: 'Concept Quiz', desc: 'Target a concept from your knowledge cards', icon: Target },
  { id: 'quick', label: 'Quick Recall', desc: 'Short recall questions', icon: Zap },
  { id: 'deep', label: 'Deep Practice', desc: 'Scenario and problem questions', icon: Brain },
  { id: 'weak', label: 'Weak Area', desc: 'Practice concepts that need review', icon: AlertTriangle },
  { id: 'mixed', label: 'Mixed Quiz', desc: 'Questions across your materials', icon: Sparkles },
];

export const SmartQuizScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [materials, setMaterials] = useState<Resource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    Promise.all([knowledgeApi.listConcepts(), materialsApi.list()])
      .then(([loadedConcepts, loadedMaterials]) => {
        if (!active) return;
        setConcepts(loadedConcepts);
        setMaterials(loadedMaterials);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load quiz topics.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const completedMaterials = useMemo(
    () => materials.filter((material) => material.status === 'completed'),
    [materials]
  );
  const leadConcept = concepts[0];
  const leadMaterial = leadConcept
    ? completedMaterials.find((material) => material.id === leadConcept.resourceId)
    : completedMaterials[0];
  const weakConcepts = concepts
    .filter((concept) => concept.mastery !== null && concept.status !== 'strong')
    .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))
    .slice(0, 3);

  const startQuiz = (params: { conceptId?: string; resourceId?: string; quizType: string }) => {
    navigateTo('quiz-session', params);
  };

  return (
    <div id="screen-smart-quiz" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Test Your Knowledge" subtitle="Practice with your learning materials." />

      <div className="px-5 pt-3 space-y-5">
        {isLoading ? (
          <p className="py-10 text-center text-xs text-[#717582]">Loading your quiz topics...</p>
        ) : error ? (
          <div className="p-5 rounded-3xl bg-white border border-[#EAE6DF] text-center">
            <p role="alert" className="text-xs text-red-700">{error}</p>
            <button
              onClick={() => setReloadKey((current) => current + 1)}
              className="mt-3 py-2 px-4 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {!selectedMaterialId ? (
              <div className="space-y-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#8A8F9E] px-1">Materials</h2>
                {completedMaterials.filter((material) => concepts.some((concept) => concept.resourceId === material.id) || material.quizCount > 0).map((material) => {
                  const count = concepts.filter((concept) => concept.resourceId === material.id).length;
                  return (
                    <button
                      key={material.id}
                      onClick={() => { setSelectedMaterialId(material.id); setSelectedTopic(''); }}
                      className="w-full p-4 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6]/60 flex items-center justify-between text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1E1F24] truncate">{material.title}</p>
                        <p className="text-[11px] text-[#717582] mt-1">{count || material.quizCount || 0} quiz{(count || material.quizCount || 0) === 1 ? '' : 'zes'} available</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8A8F9E] shrink-0" />
                    </button>
                  );
                })}
                {!completedMaterials.some((material) => concepts.some((concept) => concept.resourceId === material.id) || material.quizCount > 0) && (
                  <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] text-center text-xs text-[#717582]">
                    Process a learning material to create quizzes.
                  </div>
                )}
              </div>
            ) : !selectedTopic ? (
              <div className="space-y-3">
                <button onClick={() => setSelectedMaterialId('')} className="flex items-center gap-2 text-xs font-semibold text-[#6C5CE7] py-2">
                  <ArrowLeft className="w-4 h-4" /> All materials
                </button>
                <h2 className="text-sm font-bold text-[#1E1F24] px-1">
                  {completedMaterials.find((material) => material.id === selectedMaterialId)?.title || 'Material topics'}
                </h2>
                {Array.from(new Set(concepts.filter((concept) => concept.resourceId === selectedMaterialId).map((concept) => concept.topic).filter(Boolean))).map((topic) => {
                  const count = concepts.filter((concept) => concept.resourceId === selectedMaterialId && concept.topic === topic).length;
                  return (
                    <button
                      key={topic}
                      onClick={() => setSelectedTopic(topic)}
                      className="w-full p-4 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6]/60 flex items-center justify-between text-left"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#1E1F24]">{topic}</p>
                        <p className="text-[11px] text-[#717582] mt-1">{count} concept quiz{count === 1 ? '' : 'zes'} available</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8A8F9E]" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                <button onClick={() => setSelectedTopic('')} className="flex items-center gap-2 text-xs font-semibold text-[#6C5CE7] py-2">
                  <ArrowLeft className="w-4 h-4" /> Topics
                </button>
                <h2 className="text-sm font-bold text-[#1E1F24] px-1">{selectedTopic}</h2>
                {concepts.filter((concept) => concept.resourceId === selectedMaterialId && concept.topic === selectedTopic).map((concept) => (
                  <button
                    key={concept.id}
                    onClick={() => startQuiz({ conceptId: concept.id, resourceId: selectedMaterialId, quizType: 'concept' })}
                    className="w-full p-4 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6]/60 text-left flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1E1F24] truncate">{concept.title}</p>
                      <p className="text-[11px] text-[#717582] mt-1">Start concept quiz</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8A8F9E] shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {selectedMaterialId && selectedTopic && (
              <div id="quiz-quick-card" className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <span className="py-1 px-3 rounded-full bg-[#ECE7F9] text-[#6C5CE7] text-[11px] font-semibold tracking-wide">
                  Smart Quiz
                </span>
                <div className="flex items-center gap-1.5 text-xs text-[#717582]">
                  <Clock className="w-3.5 h-3.5 text-[#7C6EE6]" />
                  <span>Est. 5 min</span>
                </div>
              </div>

              <h2 className="text-lg font-bold font-display text-[#1E1F24] tracking-tight">
                {leadConcept ? leadConcept.title : leadMaterial ? leadMaterial.title : 'Quiz from your learning'}
              </h2>
              <p className="text-xs text-[#717582] mt-1 leading-relaxed">
                {leadConcept
                  ? `Generate questions about ${leadConcept.title} from ${leadConcept.resourceTitle}.`
                  : leadMaterial
                    ? `Generate questions from ${leadMaterial.title}.`
                    : 'Complete processing a learning material before generating a quiz.'}
              </p>

              <div className="flex items-center gap-4 mt-4 pt-3 border-t border-[#F2EFE9] text-xs text-[#4A4E69]">
                <span className="font-semibold text-[#1E1F24]">Up to 5 Questions</span>
                <span>•</span>
                <span>Generated from your material</span>
              </div>

              <button
                id="quiz-start-quick-btn"
                disabled={!leadConcept && !leadMaterial}
                onClick={() => startQuiz({
                  conceptId: leadConcept?.id,
                  resourceId: leadConcept ? undefined : leadMaterial?.id,
                  quizType: 'quick',
                })}
                className="mt-4 w-full py-3.5 px-4 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-all"
              >
                <span>Generate Quiz</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            )}

            {selectedMaterialId && selectedTopic && (
            <>
            <div>
              <div className="flex items-center justify-between mb-2.5 px-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9E]">
                  Quiz From Your Learning
                </span>
              </div>
              {concepts.length ? (
                <div className="space-y-2">
                  {concepts.map((concept) => (
                    <button
                      key={concept.id}
                      onClick={() => startQuiz({ conceptId: concept.id, quizType: 'concept' })}
                      className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6]/50 text-left flex items-center justify-between transition-colors shadow-xs group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-[#FAF8F5] text-[#7C6EE6] flex items-center justify-center group-hover:bg-[#ECE7F9] shrink-0">
                          <HelpCircle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-semibold text-[#1E1F24] group-hover:text-[#6C5CE7] truncate">
                            {concept.title}
                          </h3>
                          <p className="text-[10px] text-[#8A8F9E] mt-0.5 truncate">{concept.resourceTitle}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#A0A4B0] group-hover:text-[#7C6EE6] shrink-0" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="p-4 rounded-2xl bg-white border border-[#EAE6DF] text-xs text-[#717582]">
                  No concepts are available yet. Add and process a learning material first.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5 px-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9E]">Quiz Types</span>
                <button
                  onClick={() => navigateTo('quiz-type-selection')}
                  className="text-xs text-[#7C6EE6] font-medium hover:underline"
                >
                  Custom Setup
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {quizTypes.map((type) => {
                  const Icon = type.icon;
                  return (
                    <button
                      key={type.id}
                      onClick={() => startQuiz({ quizType: type.id })}
                      disabled={!concepts.length && !completedMaterials.length}
                      className="p-3.5 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6]/60 disabled:opacity-50 disabled:cursor-not-allowed text-left transition-all shadow-xs group"
                    >
                      <div className="w-7 h-7 rounded-lg bg-[#FAF8F5] group-hover:bg-[#ECE7F9] text-[#7C6EE6] flex items-center justify-center mb-2">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <h4 className="text-xs font-bold text-[#1E1F24] group-hover:text-[#6C5CE7]">{type.label}</h4>
                      <p className="text-[10px] text-[#8A8F9E] mt-0.5 leading-snug line-clamp-2">{type.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5 px-1">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#E74C3C]" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#8A8F9E]">Weak Topics</span>
                </div>
                <button
                  onClick={() => navigateTo('memory-analysis')}
                  className="text-xs text-[#7C6EE6] font-medium hover:underline"
                >
                  Analyze
                </button>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs space-y-3">
                {weakConcepts.length ? weakConcepts.map((concept) => (
                  <button
                    key={concept.id}
                    onClick={() => startQuiz({ conceptId: concept.id, quizType: 'weak' })}
                    className="w-full flex items-center justify-between text-left hover:bg-[#FAF8F5] p-1.5 rounded-xl"
                  >
                    <span className="text-xs font-semibold text-[#1E1F24]">{concept.title}</span>
                    <span className="text-xs font-bold text-[#E74C3C]">{concept.mastery}%</span>
                  </button>
                )) : (
                  <p className="text-xs text-[#717582]">
                    {concepts.some((concept) => concept.mastery === null)
                      ? 'Complete a quiz or review to build your retention data.'
                      : 'No concepts currently need extra practice.'}
                  </p>
                )}
              </div>
            </div>
            </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
