import React from 'react';
import { ArrowRight, Brain, ClipboardCheck } from 'lucide-react';
import { TopBar } from '../components/Navigation/TopBar';
import { useLearning } from '../context/LearningContext';

export const PracticeScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  return (
    <div id="screen-practice" className="min-h-screen pb-24 bg-[#FAF8F5] max-w-md mx-auto">
      <TopBar title="Practice" subtitle="Build recall through active practice" />
      <div className="px-5 pt-4 space-y-3">
        <button
          id="practice-open-flashcards"
          onClick={() => navigateTo('knowledge-cards')}
          className="w-full p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1E1F24]">Flashcards</h2>
              <p className="text-xs text-[#717582] mt-1">Review concepts extracted from your materials.</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8A8F9E]" />
        </button>

        <button
          id="practice-open-quizzes"
          onClick={() => navigateTo('smart-quiz')}
          className="w-full p-5 rounded-3xl bg-white border border-[#EAE6DF] shadow-xs flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#1E1F24]">Quizzes</h2>
              <p className="text-xs text-[#717582] mt-1">Start quick, deep, mixed or weak-area quizzes.</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#8A8F9E]" />
        </button>
      </div>
    </div>
  );
};
