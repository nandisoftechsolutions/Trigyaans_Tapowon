import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'tt_admin_token';

/* =========================================================
   ADMIN API (requires JWT)
   ========================================================= */
const adminApi = axios.create({
  baseURL: `${API_BASE}/admin`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

/* Auto-attach token */
adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* Auto-logout on 401 */
adminApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      if (!window.location.pathname.startsWith('/admin/login')) {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(err);
  }
);

/* =========================================================
   PUBLIC API (no auth required)
   ========================================================= */
export const publicApi = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

/* =========================================================
   AUTH
   ========================================================= */
export const adminAuth = {
  login: (email, password) =>
    adminApi.post('/login', { email, password }).then((r) => r.data),
  me: () => adminApi.get('/me').then((r) => r.data),
  token: {
    get: () => localStorage.getItem(TOKEN_KEY),
    set: (t) => localStorage.setItem(TOKEN_KEY, t),
    clear: () => localStorage.removeItem(TOKEN_KEY),
  },
};

/* =========================================================
   BOOKINGS (admin)
   ========================================================= */
export const adminBookings = {
  stats: () => adminApi.get('/stats').then((r) => r.data),
  list: (params = {}) =>
    adminApi.get('/bookings', { params }).then((r) => r.data),
  get: (id) => adminApi.get(`/bookings/${id}`).then((r) => r.data),
  update: (id, data) =>
    adminApi.patch(`/bookings/${id}`, data).then((r) => r.data),
  remove: (id) => adminApi.delete(`/bookings/${id}`).then((r) => r.data),
};

/* =========================================================
   VIDEOS (admin) — CRUD from admin dashboard
   ========================================================= */
export const adminVideos = {
  /* Standard JSON methods */
  list: () => adminApi.get('/videos').then((r) => r.data),
  get: (id) => adminApi.get(`/videos/${id}`).then((r) => r.data),
  create: (data) => adminApi.post('/videos', data).then((r) => r.data),
  update: (id, data) =>
    adminApi.patch(`/videos/${id}`, data).then((r) => r.data),
  remove: (id) => adminApi.delete(`/videos/${id}`).then((r) => r.data),

  /* Multipart methods (for file uploads) */
  createMultipart: (formData, onProgress) =>
    adminApi
      .post('/videos', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000, // 5 minutes for large uploads
        onUploadProgress: onProgress,
      })
      .then((r) => r.data),

  updateMultipart: (id, formData, onProgress) =>
    adminApi
      .patch(`/videos/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000,
        onUploadProgress: onProgress,
      })
      .then((r) => r.data),
};

/* =========================================================
   VIDEOS (public) — used by /stories page
   ========================================================= */
export const publicVideos = {
  list: () => publicApi.get('/videos').then((r) => r.data),
  get: (id) => publicApi.get(`/videos/${id}`).then((r) => r.data),
};

export default adminApi;