import { API_URL, apiRequest, apiUpload, getToken } from './api';
import { ProcessingStatus, Resource } from '../types';

export const materialsApi = {
  upload: (file: File, onProgress?: (progress: number) => void, organization?: { subjectId?: string; topicId?: string }) => {
    const form = new FormData();
    form.append('file', file);
    if (organization?.subjectId) form.append('subjectId', organization.subjectId);
    if (organization?.topicId) form.append('topicId', organization.topicId);
    return apiUpload<Resource>('/materials/upload', form, onProgress);
  },
  uploadNotes: (title: string, content: string, organization?: { subjectId?: string; topicId?: string }) =>
    apiRequest<Resource>('/materials/notes', {
      method: 'POST',
      body: JSON.stringify({ title, content, ...organization }),
    }),
  list: (filters?: { q?: string; fileType?: string; subjectId?: string; topicId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.q) params.set('q', filters.q);
    if (filters?.fileType) params.set('fileType', filters.fileType);
    if (filters?.subjectId) params.set('subjectId', filters.subjectId);
    if (filters?.topicId) params.set('topicId', filters.topicId);
    const suffix = params.toString() ? `?${params}` : '';
    return apiRequest<Resource[]>(`/materials${suffix}`);
  },
  get: (id: string) => apiRequest<Resource & { conceptTitles?: string[] }>(`/materials/${id}`),
  status: (id: string) => apiRequest<ProcessingStatus>(`/materials/${id}/status`),
  retry: (id: string) =>
    apiRequest<{ id: string; status: string }>(`/materials/${id}/retry`, { method: 'POST' }),
  remove: (id: string) => apiRequest<{ id: string }>(`/materials/${id}`, { method: 'DELETE' }),
  openUrl: (id: string) => `${API_URL}/materials/${id}/file`,
  organize: (id: string, subjectId: string | null, topicId: string | null) =>
    apiRequest<Resource>(`/materials/${id}/organization`, {
      method: 'PATCH',
      body: JSON.stringify({ subjectId, topicId }),
    }),
  generateSummary: (id: string) =>
    apiRequest<{ id: string; summary: string }>(`/materials/${id}/summary`, { method: 'POST' }),
};
