import { apiRequest } from './api';

export interface DashboardActivity {
  id: string;
  type: 'material' | 'quiz' | 'review';
  title: string;
  description: string;
  createdAt: string;
  materialId: string | null;
  conceptId: string | null;
}

export interface DashboardAnalytics {
  quizCount: number;
  averageQuizScore: number | null;
  questionsToPractice: number;
  recentActivity: DashboardActivity[];
}

export const dashboardApi = {
  get: () => apiRequest<DashboardAnalytics>('/dashboard'),
};
