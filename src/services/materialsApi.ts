import { apiRequest, apiUpload } from './api';
import { ProcessingStatus, Resource } from '../types';

export const materialsApi = {
  upload: (file: File, onProgress?: (progress: number) => void) => {
    const form = new FormData();
    form.append('file', file);
    return apiUpload<Resource>('/materials/upload', form, onProgress);
  },
  uploadNotes: (title: string, content: string) =>
    apiRequest<Resource>('/materials/notes', {
      method: 'POST',
      body: JSON.stringify({ title, content }),
    }),
  list: () => apiRequest<Resource[]>('/materials'),
  get: (id: string) => apiRequest<Resource & { conceptTitles?: string[] }>(`/materials/${id}`),
  status: (id: string) => apiRequest<ProcessingStatus>(`/materials/${id}/status`),
  retry: (id: string) =>
    apiRequest<{ id: string; status: string }>(`/materials/${id}/retry`, { method: 'POST' }),
  remove: (id: string) => apiRequest<{ id: string }>(`/materials/${id}`, { method: 'DELETE' }),
};
