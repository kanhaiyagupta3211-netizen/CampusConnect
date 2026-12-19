import api from './api';

export const metaService = {
  getMeta: () => api.get('/meta'),
  health: () => api.get('/health'),
};

export const authService = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  updateProfile: (payload) => api.put('/auth/profile', payload),
  changePassword: (payload) => api.put('/auth/change-password', payload),
};

export const complaintService = {
  list: (params) => api.get('/complaints', { params }),
  getById: (id) => api.get(`/complaints/${id}`),
  create: (formData) =>
    api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, payload) => api.put(`/complaints/${id}`, payload),
  remove: (id) => api.delete(`/complaints/${id}`),
  toggleUpvote: (id) => api.post(`/complaints/${id}/upvote`),
  getMyStats: () => api.get('/complaints/stats/my'),
  getSuggestions: (params) => api.get('/complaints/suggestions', { params }),
};

export const notificationService = {
  list: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  remove: (id) => api.delete(`/notifications/${id}`),
};

export const feedbackService = {
  submit: (complaintId, payload) => api.post(`/feedback/${complaintId}`, payload),
  listAll: () => api.get('/feedback'),
};

export const userService = {
  list: (params) => api.get('/users', { params }),
  getStaff: () => api.get('/users/staff'),
  toggleStatus: (id, isActive) => api.patch(`/users/${id}/status`, { isActive }),
};

export const activityService = {
  list: (params) => api.get('/activity-logs', { params }),
};

export const analyticsService = {
  overview: () => api.get('/analytics/overview'),
};
