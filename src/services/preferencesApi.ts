import { UserPreferences } from '../types';
import { apiRequest } from './api';

export const preferencesApi = {
  get: () => apiRequest<UserPreferences>('/auth/preferences'),
  update: (preferences: Partial<UserPreferences>) =>
    apiRequest<UserPreferences>('/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(preferences),
    }),
};
