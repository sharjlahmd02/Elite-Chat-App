import api from './axios';

// --- Auth ---
export const signup = (data) => api.post('/auth/signup', data);
export const login = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');
export const logout = () => api.post('/auth/logout');

// --- Chat ---
export const listApprovedUsers = () => api.get('/users');
export const listConversations = () => api.get('/conversations');
export const startConversation = (userId) => api.post('/conversations/start', { userId });
export const getMessages = (id, { type = 'dm', page = 1 } = {}) =>
  api.get(`/conversations/${id}/messages`, { params: { type, page } });
export const sendMessageFallback = (id, { type = 'dm', text }) =>
  api.post(`/conversations/${id}/messages`, { type, text });
export const uploadImage = (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('image', file);
  return api.post('/upload/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
};
export const uploadAudio = (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('audio', file);
  return api.post('/upload/audio', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
};

// --- Admin ---
export const getPendingUsers = () => api.get('/admin/users/pending');
export const getAllUsers = () => api.get('/admin/users');
export const approveUser = (id) => api.patch(`/admin/users/${id}/approve`);
export const rejectUser = (id) => api.patch(`/admin/users/${id}/reject`);
export const blockUser = (id) => api.patch(`/admin/users/${id}/block`);
export const unblockUser = (id) => api.patch(`/admin/users/${id}/unblock`);
export const createGroup = (data) => api.post('/admin/groups', data);
export const listGroups = () => api.get('/admin/groups');

// --- Push notifications ---
export const getVapidPublicKey = () => api.get('/push/vapid-public-key');
export const subscribePush = (subscription) => api.post('/push/subscribe', { subscription });
export const unsubscribePush = (endpoint) => api.post('/push/unsubscribe', { endpoint });
