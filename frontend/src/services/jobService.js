import api from './api';

export const jobService = {
  async getJobs(params = {}) {
    const { data } = await api.get('/jobs', { params });
    return data;
  },
  async getJobById(id) {
    const { data } = await api.get(`/jobs/${id}`);
    return data;
  },
  async createJob(payload) {
    const { data } = await api.post('/jobs', payload);
    return data;
  },
  async updateJob(id, payload) {
    const { data } = await api.put(`/jobs/${id}`, payload);
    return data;
  },
  async deleteJob(id) {
    const { data } = await api.delete(`/jobs/${id}`);
    return data;
  },
  async getSavedJobs() {
    const { data } = await api.get('/saved-jobs');
    return data;
  },
  async saveJob(jobId) {
    const { data } = await api.post(`/saved-jobs/${jobId}`);
    return data;
  },
  async removeSavedJob(jobId) {
    const { data } = await api.delete(`/saved-jobs/${jobId}`);
    return data;
  },
};
