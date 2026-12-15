import { apiRequest } from './api';

export interface LearningTopic {
  id: string;
  subject_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface LearningSubject {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  topics: LearningTopic[];
  material_count?: number;
  recently_updated?: string | null;
}

export const libraryApi = {
  list: () => apiRequest<{ subjects: LearningSubject[]; recentMaterials: import('../types').Resource[] }>('/library'),
  createSubject: (name: string) =>
    apiRequest<LearningSubject>('/library/subjects', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  updateSubject: (id: string, name: string) =>
    apiRequest<LearningSubject>(`/library/subjects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  deleteSubject: (id: string) =>
    apiRequest<{ id: string }>(`/library/subjects/${id}`, { method: 'DELETE' }),
  createTopic: (subjectId: string, name: string) =>
    apiRequest<LearningTopic>(`/library/subjects/${subjectId}/topics`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  updateTopic: (id: string, name: string) =>
    apiRequest<LearningTopic>(`/library/topics/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  deleteTopic: (id: string) =>
    apiRequest<{ id: string }>(`/library/topics/${id}`, { method: 'DELETE' }),
  confirmClassification: (materialId: string, subjectName: string, topicName?: string) =>
    apiRequest<{ id: string; subjectId: string; topicId: string | null }>(
      `/library/materials/${materialId}/confirm-classification`,
      { method: 'POST', body: JSON.stringify({ subjectName, topicName }) }
    ),
  pinMaterial: (materialId: string, isPinned: boolean) =>
    apiRequest<{ id: string; is_pinned: boolean }>(
      `/library/materials/${materialId}/pin`,
      { method: 'PATCH', body: JSON.stringify({ isPinned }) }
    ),
  removeCollection: (id: string) =>
    apiRequest<{ id: string }>(`/library/subjects/${id}/remove`, { method: 'POST' }),
  mergeCollections: (sourceId: string, targetId: string) =>
    apiRequest<{ sourceId: string; targetId: string }>(`/library/subjects/${sourceId}/merge`, {
      method: 'POST',
      body: JSON.stringify({ targetId }),
    }),
};
