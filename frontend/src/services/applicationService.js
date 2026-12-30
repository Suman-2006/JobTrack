import api from './api';

export const applicationService = {
  async apply(payload) {
    const { data } = await api.post('/applications', payload);
    return data;
  },
  async getMyApplications(params = {}) {
    const { data } = await api.get('/applications/my-applications', { params });
    return data;
  },
  async getDashboardStats() {
    const { data } = await api.get('/applications/stats/dashboard');
    return data;
  },
  async getById(id) {
    const { data } = await api.get(`/applications/${id}`);
    return data;
  },
  async getResumeUrl(id, download = false) {
    const { data } = await api.get(`/applications/${id}/resume`, {
      params: download ? { download: 'true' } : {},
    });
    return data;
  },
  async fetchResumeBlob(id, download = false) {
    const response = await api.get(`/applications/${id}/resume`, {
      params: {
        stream: 'true',
        ...(download ? { download: 'true' } : {}),
      },
      responseType: 'blob',
    });
    return response.data;
  },
  async withdraw(id, note = '') {
    const { data } = await api.put(`/applications/${id}/withdraw`, { note });
    return data;
  },
  async getByJob(jobId) {
    const { data } = await api.get(`/applications/job/${jobId}`);
    return data;
  },
};
