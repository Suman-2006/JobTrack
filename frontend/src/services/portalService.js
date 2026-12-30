import api from './api';

export const portalService = {
  // Company
  async getMyCompany() {
    const { data } = await api.get('/companies/me');
    return data;
  },
  async saveMyCompany(payload) {
    const { data } = await api.put('/companies/me', payload);
    return data;
  },
  async uploadCompanyLogo(file) {
    const formData = new FormData();
    formData.append('logo', file);
    const { data } = await api.post('/companies/me/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  // Recruiter
  async getRecruiterDashboard() {
    const { data } = await api.get('/recruiter/dashboard');
    return data;
  },
  async getRecruiterJobs(params = {}) {
    const { data } = await api.get('/recruiter/jobs', { params });
    return data;
  },
  async getRecruiterApplicants(params = {}) {
    const { data } = await api.get('/recruiter/applicants', { params });
    return data;
  },
  async updateApplicationStatus(id, payload) {
    const { data } = await api.put(`/recruiter/applications/${id}/status`, payload);
    return data;
  },

  // Interviews
  async getMyInterviews(params = {}) {
    const { data } = await api.get('/interviews/my-interviews', { params });
    return data;
  },
  async scheduleInterview(payload) {
    const { data } = await api.post('/interviews', payload);
    return data;
  },
  async updateInterview(id, payload) {
    const { data } = await api.put(`/interviews/${id}`, payload);
    return data;
  },
  async deleteInterview(id) {
    const { data } = await api.delete(`/interviews/${id}`);
    return data;
  },

  // Notifications
  async getNotifications() {
    const { data } = await api.get('/notifications');
    return data;
  },
  async markNotificationRead(id) {
    const { data } = await api.put(`/notifications/${id}/read`);
    return data;
  },
  async markAllNotificationsRead() {
    const { data } = await api.put('/notifications/read-all');
    return data;
  },

  // Admin
  async getAdminDashboard() {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  async getAdminUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },
  async updateUserStatus(userId, accountStatus) {
    const { data } = await api.put(`/admin/users/${userId}/status`, { accountStatus });
    return data;
  },
  async getAdminRecruiters() {
    const { data } = await api.get('/admin/recruiters');
    return data;
  },
  async getAdminCompanies(params = {}) {
    const { data } = await api.get('/admin/companies', { params });
    return data;
  },
  async approveCompany(companyId, payload) {
    const { data } = await api.put(`/admin/companies/${companyId}/approve`, payload);
    return data;
  },
  async getAdminJobs(params = {}) {
    const { data } = await api.get('/admin/jobs', { params });
    return data;
  },
  async approveJob(jobId, payload) {
    const { data } = await api.put(`/admin/jobs/${jobId}/approve`, payload);
    return data;
  },
  async getAdminApplications(params = {}) {
    const { data } = await api.get('/admin/applications', { params });
    return data;
  },
  async verifyApplication(applicationId, payload) {
    const { data } = await api.put(`/admin/applications/${applicationId}/verify`, payload);
    return data;
  },
};
