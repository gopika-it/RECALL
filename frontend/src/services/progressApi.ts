import { apiRequest } from './api';
import { MasteryStatus, RevisionItem, UserProfile } from '../types';

export interface ProgressConcept {
  id: string;
  title: string;
  topic: string | null;
  materialId: string;
  attempts: number;
  mastery: number | null;
  status: MasteryStatus;
  lastReviewed: string | null;
}

export interface ProgressSummary {
  overallProgress: number | null;
  conceptCount: number;
  strong: ProgressConcept[];
  needsPractice: ProgressConcept[];
  forgettingSoon: ProgressConcept[];
  insufficientData: ProgressConcept[];
}

export const progressApi = {
  get: () => apiRequest<ProgressSummary>('/progress'),
  revision: () =>
    apiRequest<{ concepts: RevisionItem[]; count: number; estimatedMinutes: number }>('/revision'),
  rate: (conceptId: string, remembered: boolean) =>
    apiRequest('/revision/rate', {
      method: 'POST',
      body: JSON.stringify({ conceptId, remembered }),
    }),
  me: () => apiRequest<UserProfile>('/auth/me'),
};
