import axios from 'axios';

// Base Axios instance
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

/**
 * Cek apakah token JWT sudah kedaluwarsa atau tidak valid
 */
function isTokenExpired(token) {
  if (!token || typeof token !== 'string') return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload.exp) return false;
    // Anggap kedaluwarsa jika waktu tersisa kurang dari 30 detik
    return payload.exp * 1000 < Date.now() + 30000;
  } catch {
    return true;
  }
}

// Request interceptor: lampirkan JWT token jika tersedia
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('admin_token') ||
      localStorage.getItem('kalila_token') ||
      localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: tangani token expired atau unauthorized dengan auto-retry
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      // Hapus token kedaluwarsa dari localStorage
      localStorage.removeItem('admin_token');

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const freshToken = await ensureAdminAuth(true);
        if (freshToken) {
          processQueue(null, freshToken);
          originalRequest.headers.Authorization = `Bearer ${freshToken}`;
          return api(originalRequest);
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Otomatis memastikan admin terautentikasi untuk kemudahan akses dashboard
 */
export async function ensureAdminAuth(force = false) {
  const existingToken = localStorage.getItem('admin_token');
  if (existingToken && !force && !isTokenExpired(existingToken)) {
    return existingToken;
  }

  // Jika force atau token sudah expired, bersihkan token lama
  localStorage.removeItem('admin_token');

  try {
    const res = await axios.post('/api/auth/login', {
      email: 'admin@gmail.com',
      password: 'kalila123',
    });
    if (res.data?.data?.token) {
      const token = res.data.data.token;
      localStorage.setItem('admin_token', token);
      localStorage.setItem('admin_user', JSON.stringify(res.data.data.user || {}));
      return token;
    }
  } catch (err) {
    console.warn('[Auth] Gagal login otomatis admin:', err?.response?.data?.message || err.message);
  }
  return null;
}

export default api;

