import React from 'react';
import { Home, Library, Layers3, RotateCcw, UserRound } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import { ScreenType } from '../../types';

export const BottomNav: React.FC = () => {
  const { currentScreen, navigateTo } = useLearning();

  // Hide bottom nav on splash, login, signup, onboarding, processing, tutor, and active sessions
  const hiddenScreens: ScreenType[] = [
    'splash',
    'login',
    'signup',
    'forgot-password',
    'onboarding',
    'processing',
    'ai-tutor',
    'knowledge-card-detail',
    'quiz-session',
    'revision-session',
  ];

  if (hiddenScreens.includes(currentScreen)) {
    return null;
  }

  const items: Array<{ screen: ScreenType; label: string; icon: typeof Home; active: ScreenType[] }> = [
    { screen: 'home', label: 'Home', icon: Home, active: ['home'] },
    { screen: 'learning-library', label: 'My Library', icon: Library, active: ['learning-library', 'knowledge-hub', 'resources', 'resource-detail', 'capture', 'upload-input', 'processing', 'processing-complete'] },
    { screen: 'practice', label: 'Practice', icon: Layers3, active: ['practice', 'knowledge-cards', 'knowledge-card-detail', 'smart-quiz', 'quiz-type-selection', 'quiz-session', 'quiz-result'] },
    { screen: 'revision', label: 'Revision', icon: RotateCcw, active: ['revision', 'focused-revision', 'revision-session'] },
    { screen: 'my-profile', label: 'My Profile', icon: UserRound, active: ['my-profile', 'profile', 'memory-analysis', 'achievements', 'learning-preferences', 'notifications', 'settings'] },
  ];

  return (
    <nav
      id="bottom-navigation-bar"
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[1440px] bg-white border-t border-[#F0EDE6] px-3 sm:px-5 pt-2 pb-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]"
    >
      <div className="desktop-nav-brand hidden items-center gap-2 pb-8">
        <span className="font-display font-black text-xl text-[#3730A3] tracking-tight">RECALL</span>
        <span className="text-[#5342D6] text-sm">✦</span>
      </div>
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.active.includes(currentScreen);
          return (
            <button
              key={item.screen}
              id={`nav-btn-${item.screen}`}
              onClick={() => navigateTo(item.screen)}
              className={`min-w-[58px] min-h-11 flex-1 flex flex-col items-center justify-center gap-1 py-1 transition-colors ${
                active ? 'text-[#5342D6]' : 'text-[#8A8F9E] hover:text-[#1E1F24]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              <span className={`text-[10px] tracking-tight ${active ? 'font-bold' : 'font-medium'}`}>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* iOS Home Indicator Bar */}
      <div className="w-32 h-1 bg-[#1E1F24] rounded-full mx-auto mt-2 md:hidden" />
    </nav>
  );
};
