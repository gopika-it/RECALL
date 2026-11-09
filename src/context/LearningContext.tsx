import React, { createContext, useContext, useState, useEffect } from 'react';
import { ScreenType, QuizResultSummary } from '../types';
import { setToken } from '../services/api';

interface LearningContextType {
  currentScreen: ScreenType;
  selectedConceptId: string;
  selectedResourceId: string;
  lastQuizResult: QuizResultSummary | null;
  toast: string | null;
  selectedCaptureMode: 'file' | 'notes';
  selectedQuizConceptId: string | null;
  selectedQuizResourceId: string | null;
  selectedQuizType: string;
  selectedQuizQuestionCount: number;
  selectedQuizDifficulty: string;
  deviceMode: 'mobile' | 'responsive';
  setDeviceMode: (mode: 'mobile' | 'responsive') => void;
  navigateTo: (
    screen: ScreenType,
    params?: {
      conceptId?: string;
      resourceId?: string;
      captureMode?: 'file' | 'notes';
      quizType?: string;
      questionCount?: number;
      difficulty?: string;
    }
  ) => void;
  goBack: () => void;
  setLastQuizResult: (result: QuizResultSummary) => void;
  showToast: (msg: string) => void;
  logout: () => void;
}

const LearningContext = createContext<LearningContextType | undefined>(undefined);

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('splash');
  const [history, setHistory] = useState<ScreenType[]>(['splash']);
  const [selectedConceptId, setSelectedConceptId] = useState('');
  const [selectedResourceId, setSelectedResourceId] = useState('');
  const [lastQuizResult, setLastQuizResult] = useState<QuizResultSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedCaptureMode, setSelectedCaptureMode] = useState<'file' | 'notes'>('file');
  const [selectedQuizConceptId, setSelectedQuizConceptId] = useState<string | null>(null);
  const [selectedQuizResourceId, setSelectedQuizResourceId] = useState<string | null>(null);
  const [selectedQuizType, setSelectedQuizType] = useState('concept');
  const [selectedQuizQuestionCount, setSelectedQuizQuestionCount] = useState(5);
  const [selectedQuizDifficulty, setSelectedQuizDifficulty] = useState('medium');
  const [deviceMode, setDeviceMode] = useState<'mobile' | 'responsive'>('mobile');

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const navigateTo = (
    screen: ScreenType,
    params?: {
      conceptId?: string;
      resourceId?: string;
      captureMode?: 'file' | 'notes';
      quizType?: string;
      questionCount?: number;
      difficulty?: string;
    }
  ) => {
    if (params?.conceptId) {
      setSelectedConceptId(params.conceptId);
    }
    if (params?.resourceId) {
      setSelectedResourceId(params.resourceId);
    }
    if (screen === 'ai-tutor') {
      setSelectedConceptId(params?.conceptId || '');
      setSelectedResourceId(params?.resourceId || '');
    }
    if (params?.captureMode) {
      setSelectedCaptureMode(params.captureMode);
    }
    if (screen === 'quiz-session') {
      setSelectedQuizConceptId(params?.conceptId || null);
      setSelectedQuizResourceId(params?.resourceId || null);
      setSelectedQuizType(params?.quizType || 'concept');
      setSelectedQuizQuestionCount(params?.questionCount || 5);
      setSelectedQuizDifficulty(params?.difficulty || 'medium');
    }
    setHistory((prev) => [...prev, screen]);
    setCurrentScreen(screen);
    // Auto scroll top when screen changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop(); // remove current
      const previous = newHistory[newHistory.length - 1];
      setHistory(newHistory);
      setCurrentScreen(previous);
    } else {
      navigateTo('home');
    }
  };

  const logout = () => {
    setToken(null);
    setHistory(['login']);
    setCurrentScreen('login');
    showToast('Signed out of RECALL');
  };

  return (
    <LearningContext.Provider
      value={{
        currentScreen,
        selectedConceptId,
        selectedResourceId,
        lastQuizResult,
        toast,
        selectedCaptureMode,
        selectedQuizConceptId,
        selectedQuizResourceId,
        selectedQuizType,
        selectedQuizQuestionCount,
        selectedQuizDifficulty,
        deviceMode,
        setDeviceMode,
        navigateTo,
        goBack,
        setLastQuizResult,
        showToast,
        logout,
      }}
    >
      {children}
    </LearningContext.Provider>
  );
};

export const useLearning = () => {
  const context = useContext(LearningContext);
  if (!context) {
    throw new Error('useLearning must be used within a LearningProvider');
  }
  return context;
};
