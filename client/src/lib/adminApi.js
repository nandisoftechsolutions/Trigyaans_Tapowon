import axios from 'axios';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'tt_admin_token';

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

export const adminBookings = {
  stats: () => adminApi.get('/stats').then((r) => r.data),
  list: (params = {}) =>
    adminApi.get('/bookings', { params }).then((r) => r.data),
  get: (id) => adminApi.get(`/bookings/${id}`).then((r) => r.data),
  update: (id, data) =>
    adminApi.patch(`/bookings/${id}`, data).then((r) => r.data),
  remove: (id) => adminApi.delete(`/bookings/${id}`).then((r) => r.data),
};

export default adminApi;