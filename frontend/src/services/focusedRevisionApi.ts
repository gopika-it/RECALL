import { apiRequest } from './api';

export interface FocusedRevisionMistake {
  questionId: string;
  question: string;
  selectedAnswer: string | null;
  correctAnswer: string | null;
  explanation: string;
  sourcePage: number | null;
  materialTitle: string;
  attemptedAt: string;
}

export interface FocusedRevisionTopic {
  id: string;
  title: string;
  topic: string;
  summary: string;
  keyPoints: string[];
  simpleExample: string;
  materialId: string;
  materialTitle: string;
  sourceFilename: string;
  attempts: number;
  correct: number;
  incorrectQuizAnswers: number;
  mastery: number | null;
  wrongAnswers: FocusedRevisionMistake[];
  latestQuiz: {
    resultId: string;
    attemptedAt: string;
    correct: number;
    total: number;
    percentage: number;
  } | null;
  previousQuiz: {
    resultId: string;
    attemptedAt: string;
    correct: number;
    total: number;
    percentage: number;
  } | null;
  revisionAttempts: Array<{ remembered: boolean; attemptedAt: string }>;
}

export const focusedRevisionApi = {
  get: () => apiRequest<FocusedRevisionTopic[]>('/revision/focused'),
};
