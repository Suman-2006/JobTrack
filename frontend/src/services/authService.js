import api from './api';

export const authService = {
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  async login(payload) {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  async logout() {
    const { data } = await api.post('/auth/logout');
    return data;
  },
  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },
  async forgotPassword(email) {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },
  async validateResetToken(token) {
    const { data } = await api.get(`/auth/reset-password/${encodeURIComponent(token)}`);
    return data;
  },
  async resetPassword(payload) {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },
  async getProfile() {
    const { data } = await api.get('/users/profile');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await api.put('/users/profile', payload);
    return data;
  },
  async changePassword(payload) {
    const { data } = await api.put('/users/change-password', payload);
    return data;
  },
  async uploadProfilePicture(file, onUploadProgress) {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post('/users/profile-picture', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return data;
  },
  async removeProfilePicture() {
    const { data } = await api.delete('/users/profile-picture');
    return data;
  },
  async uploadResume(file, isDefault = false, onUploadProgress) {
    const formData = new FormData();
    formData.append('resume', file);
    if (isDefault) formData.append('isDefault', 'true');
    const { data } = await api.post('/users/resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return data;
  },
  async replaceResume(resumeId, file, onUploadProgress) {
    const formData = new FormData();
    formData.append('resume', file);
    const { data } = await api.put(`/users/resume/${resumeId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return data;
  },
  async setDefaultResume(resumeId) {
    const { data } = await api.put(`/users/resume/${resumeId}/default`);
    return data;
  },
  async getResumeUrl(resumeId, download = false) {
    const { data } = await api.get(`/users/resume/${resumeId}/url`, {
      params: download ? { download: 'true' } : {},
    });
    return data;
  },
  async fetchResumeBlob(resumeId, download = false) {
    const response = await api.get(`/users/resume/${resumeId}/url`, {
      params: {
        stream: 'true',
        ...(download ? { download: 'true' } : {}),
      },
      responseType: 'blob',
    });
    return response.data;
  },
  async deleteResume(resumeId) {
    const { data } = await api.delete(`/users/resume/${resumeId}`);
    return data;
  },
};
