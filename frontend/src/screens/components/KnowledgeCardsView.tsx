import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, HelpCircle, MessageSquare, Sparkles } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import { Concept, Resource } from '../../types';
import { knowledgeApi } from '../../services/knowledgeApi';
import { materialsApi } from '../../services/materialsApi';

interface KnowledgeCardsViewProps {
  searchQuery?: string;
  filterTopic?: string;
}

export const KnowledgeCardsView: React.FC<KnowledgeCardsViewProps> = ({
  searchQuery = '',
  filterTopic,
}) => {
  const { navigateTo } = useLearning();
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [materials, setMaterials] = useState<Resource[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);
    Promise.all([knowledgeApi.listConcepts(), materialsApi.list()])
      .then(([items, loadedMaterials]) => {
        if (!active) return;
        setConcepts(items);
        setMaterials(loadedMaterials);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load knowledge cards.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [reloadKey]);

  const materialConcepts = useMemo(() => concepts.filter((concept) =>
    (!selectedMaterialId || concept.resourceId === selectedMaterialId)
    && (!filterTopic || concept.topic === filterTopic)
  ), [concepts, selectedMaterialId, filterTopic]);

  const topicNames = useMemo(() => Array.from(new Set(
    materialConcepts
      .map((concept) => concept.topic)
      .filter((topic) => topic && topic !== 'General')
  )), [materialConcepts]);

  const visibleConcepts = materialConcepts.filter((concept) => {
    const matchesSearch = !searchQuery
      || concept.title.toLowerCase().includes(searchQuery.toLowerCase())
      || concept.topic.toLowerCase().includes(searchQuery.toLowerCase())
      || concept.summary.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTopic = !selectedTopic || concept.topic === selectedTopic;
    return matchesSearch && matchesTopic;
  });

  if (isLoading) return <p className="py-10 text-center text-xs text-[#717582]">Loading your flashcards...</p>;

  if (error) {
    return (
      <div className="p-8 bg-white rounded-3xl border border-[#EAE6DF] text-center">
        <p role="alert" className="text-xs text-red-700">{error}</p>
        <button onClick={() => setReloadKey((current) => current + 1)} className="mt-3 px-4 py-2 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] text-xs font-semibold">
          Retry
 </button>
      </div>
    );
  }

  if (!selectedMaterialId) {
    const materialCards = materials
      .filter((material) => concepts.some((concept) => concept.resourceId === material.id))
      .filter((material) => !searchQuery || material.title.toLowerCase().includes(searchQuery.toLowerCase()));

    return (
      <div className="space-y-3">
        {materialCards.length ? materialCards.map((material) => {
          const count = concepts.filter((concept) => concept.resourceId === material.id).length;
          return (
            <button
              key={material.id}
              onClick={() => setSelectedMaterialId(material.id)}
              className="w-full p-4 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6]/60 shadow-xs flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#1E1F24] truncate">{material.title}</h2>
                  <p className="text-[11px] text-[#717582] mt-1">{count} flashcard{count === 1 ? '' : 's'}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8A8F9E] shrink-0" />
            </button>
          );
        }) : (
          <div className="p-8 bg-white rounded-3xl border border-[#EAE6DF] text-center">
            <BookOpen className="w-8 h-8 text-[#A0A4B0] mx-auto mb-2" />
            <p className="text-xs text-[#717582]">{concepts.length ? 'No matching materials found.' : 'Your flashcards will appear after a material is processed.'}</p>
          </div>
        )}
      </div>
    );
  }

  const selectedMaterial = materials.find((material) => material.id === selectedMaterialId);

  if (!selectedTopic) {
    return (
      <div className="space-y-3">
        <button onClick={() => setSelectedMaterialId('')} className="flex items-center gap-2 text-xs font-semibold text-[#6C5CE7] py-2">
          <ArrowLeft className="w-4 h-4" /> All materials
        </button>
        <h2 className="text-sm font-bold text-[#1E1F24] px-1">{selectedMaterial?.title}</h2>
        {(topicNames.length ? topicNames : ['General']).map((topic) => {
          const count = materialConcepts.filter((concept) => (topic === 'General' ? !concept.topic || concept.topic === 'General' : concept.topic === topic)).length;
          return (
            <button
              key={topic}
              onClick={() => setSelectedTopic(topic)}
              className="w-full p-4 rounded-2xl bg-white border border-[#EAE6DF] hover:border-[#7C6EE6]/60 flex items-center justify-between text-left"
            >
              <div>
                <p className="text-sm font-bold text-[#1E1F24]">{topic}</p>
                <p className="text-[11px] text-[#717582] mt-1">{count} flashcard{count === 1 ? '' : 's'}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#8A8F9E]" />
            </button>
          );
        })}
      </div>
    );
  }

  const topicConcepts = visibleConcepts.filter((concept) =>
    selectedTopic === 'General' ? !concept.topic || concept.topic === 'General' : concept.topic === selectedTopic
  );

  return (
    <div className="space-y-3">
      <button onClick={() => setSelectedTopic('')} className="flex items-center gap-2 text-xs font-semibold text-[#6C5CE7] py-2">
        <ArrowLeft className="w-4 h-4" /> {selectedMaterial?.title || 'Topics'}
      </button>
      <h2 className="text-sm font-bold text-[#1E1F24] px-1">{selectedTopic}</h2>
      {topicConcepts.map((concept) => (
        <div
          key={concept.id}
          id={`knowledge-card-${concept.id}`}
          className="p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-[0_4px_20px_rgba(0,0,0,0.03)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[#1E1F24] break-words">{concept.title}</h3>
              <p className="text-xs text-[#717582] mt-2 leading-relaxed">{concept.summary}</p>
            </div>
            <Sparkles className="w-5 h-5 text-[#7C6EE6] shrink-0" />
          </div>
          <div className="mt-4 pt-3 border-t border-[#F2EFE9] flex flex-wrap items-center gap-2">
            <button onClick={() => navigateTo('ai-tutor', { conceptId: concept.id })} className="px-3 py-2 rounded-full bg-[#F0EBFC] text-[#5342D6] text-xs font-semibold flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" /> Ask AI
            </button>
            <button onClick={() => navigateTo('quiz-session', { conceptId: concept.id })} className="px-3 py-2 rounded-full bg-white text-[#1E1F24] text-xs font-semibold flex items-center gap-1.5 border border-[#EAE6DF]">
              <HelpCircle className="w-3.5 h-3.5 text-[#5342D6]" /> Practice
            </button>
            <button onClick={() => navigateTo('knowledge-card-detail', { conceptId: concept.id })} className="ml-auto px-3 py-2 text-xs font-semibold text-[#5342D6]">
              View Details
            </button>
          </div>
        </div>
      ))}
      {!topicConcepts.length && (
        <div className="p-6 rounded-3xl bg-white border border-[#EAE6DF] text-center text-xs text-[#717582]">
          No flashcards match this topic.
        </div>
      )}
    </div>
  );
};
