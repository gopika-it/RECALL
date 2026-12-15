import React from 'react';
import { LearningProvider, useLearning } from './context/LearningContext';
import { Toast } from './components/Common/Toast';
import { BottomNav } from './components/Navigation/BottomNav';
import { FloatingAiTutor } from './components/Common/FloatingAiTutor';
import { PracticeScreen } from './screens/PracticeScreen';
import { RevisionHubScreen } from './screens/RevisionHubScreen';
import { SmartCollectionsScreen } from './screens/SmartCollectionsScreen';

// Import Screens
import { SplashScreen } from './screens/SplashScreen';
import { LoginScreen } from './screens/LoginScreen';
import { SignupScreen } from './screens/SignupScreen';
import { ForgotPasswordScreen } from './screens/ForgotPasswordScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { HomeDashboardScreen } from './screens/HomeDashboardScreen';
import { CaptureScreen } from './screens/CaptureScreen';
import { UploadInputScreen } from './screens/UploadInputScreen';
import { ProcessingScreen } from './screens/ProcessingScreen';
import { ProcessingCompleteScreen } from './screens/ProcessingCompleteScreen';
import { KnowledgeHubScreen } from './screens/KnowledgeHubScreen';
import { KnowledgeCardsScreen } from './screens/KnowledgeCardsScreen';
import { KnowledgeCardDetailScreen } from './screens/KnowledgeCardDetailScreen';
import { ResourcesScreen } from './screens/ResourcesScreen';
import { ResourceDetailScreen } from './screens/ResourceDetailScreen';
import { AiTutorScreen } from './screens/AiTutorScreen';
import { SmartQuizScreen } from './screens/SmartQuizScreen';
import { QuizTypeSelectionScreen } from './screens/QuizTypeSelectionScreen';
import { QuizSessionScreen } from './screens/QuizSessionScreen';
import { QuizResultScreen } from './screens/QuizResultScreen';
import { MemoryAnalysisScreen } from './screens/MemoryAnalysisScreen';
import { FocusedRevisionScreen } from './screens/FocusedRevisionScreen';
import { RevisionSessionScreen } from './screens/RevisionSessionScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { AchievementsScreen } from './screens/AchievementsScreen';
import { LearningPreferencesScreen } from './screens/LearningPreferencesScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

const ScreenRenderer: React.FC = () => {
  const { currentScreen } = useLearning();

  const renderCurrentScreen = () => {
    switch (currentScreen) {
      case 'splash':
        return <SplashScreen />;
      case 'login':
        return <LoginScreen />;
      case 'signup':
        return <SignupScreen />;
      case 'forgot-password':
        return <ForgotPasswordScreen />;
      case 'onboarding':
        return <OnboardingScreen />;
      case 'home':
        return <HomeDashboardScreen />;
      case 'capture':
        return <CaptureScreen />;
      case 'upload-input':
        return <UploadInputScreen />;
      case 'processing':
        return <ProcessingScreen />;
      case 'processing-complete':
        return <ProcessingCompleteScreen />;
      case 'knowledge-hub':
        return <KnowledgeHubScreen />;
      case 'learning-library':
        return <KnowledgeHubScreen />;
      case 'smart-collections':
        return <SmartCollectionsScreen />;
      case 'practice':
        return <PracticeScreen />;
      case 'revision':
        return <RevisionHubScreen />;
      case 'my-profile':
        return <ProfileScreen />;
      case 'knowledge-cards':
        return <KnowledgeCardsScreen />;
      case 'knowledge-card-detail':
        return <KnowledgeCardDetailScreen />;
      case 'resources':
        return <ResourcesScreen />;
      case 'resource-detail':
        return <ResourceDetailScreen />;
      case 'ai-tutor':
        return <AiTutorScreen />;
      case 'smart-quiz':
        return <SmartQuizScreen />;
      case 'quiz-type-selection':
        return <QuizTypeSelectionScreen />;
      case 'quiz-session':
        return <QuizSessionScreen />;
      case 'quiz-result':
        return <QuizResultScreen />;
      case 'memory-analysis':
        return <MemoryAnalysisScreen />;
      case 'focused-revision':
        return <FocusedRevisionScreen />;
      case 'revision-session':
        return <RevisionSessionScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'achievements':
        return <AchievementsScreen />;
      case 'learning-preferences':
        return <LearningPreferencesScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <HomeDashboardScreen />;
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#F4F1EB] flex justify-center selection:bg-[#ECE7F9] selection:text-[#6C5CE7]">
      {/* Mobile viewport container */}
      <main className={`w-full ${currentScreen === 'ai-tutor' ? 'max-w-4xl' : 'max-w-[1280px]'} bg-[#FAF8F5] min-h-dvh relative shadow-2xl overflow-x-hidden overflow-y-auto flex flex-col font-sans`}>
        {renderCurrentScreen()}
        <BottomNav />
        <FloatingAiTutor />
        <Toast />
      </main>
    </div>
  );
};

export default function App() {
  return (
    <LearningProvider>
      <ScreenRenderer />
    </LearningProvider>
  );
}
