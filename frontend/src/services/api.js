import axios from 'axios';

// Base Axios instance
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 25000,
});

function parseJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Cek apakah token JWT sudah kedaluwarsa atau tidak valid
 */
function isTokenExpired(token) {
  const payload = parseJwtPayload(token);
  if (!payload) return true;
  if (!payload.exp) return false;
  // Anggap kedaluwarsa jika waktu tersisa kurang dari 30 detik
  return payload.exp * 1000 < Date.now() + 30000;
}

function isTokenValidAdmin(token) {
  const payload = parseJwtPayload(token);
  if (!payload || payload.role !== 'admin') return false;
  if (payload.exp && payload.exp * 1000 < Date.now() + 30000) return false;
  return true;
}

function isAdminRequestUrl(url = '') {
  if (typeof url !== 'string') return false;
  return url.startsWith('/admin') || url.includes('/api/admin');
}

// Request interceptor: pastikan rute admin selalu memakai token admin yang valid
api.interceptors.request.use(
  async (config) => {
    if (isAdminRequestUrl(config.url)) {
      let adminToken = localStorage.getItem('admin_token');
      if (!isTokenValidAdmin(adminToken)) {
        adminToken = await ensureAdminAuth();
      }
      if (adminToken) {
        config.headers.Authorization = `Bearer ${adminToken}`;
      }
      return config;
    }

    const token =
      localStorage.getItem('kalila_token') ||
      localStorage.getItem('admin_token') ||
      localStorage.getItem('token');
    if (token && !isTokenExpired(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: tangani token expired / unauthorized / forbidden di endpoint admin dengan auto-retry
let isRefreshing = false;
let failedQueue = [];
let inFlightAuthPromise = null;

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
    const status = error.response?.status;
    const isAdminReq = isAdminRequestUrl(originalRequest?.url);

    const currentAdminToken = localStorage.getItem('admin_token');
    const shouldRefreshAdminToken =
      status === 401 || (status === 403 && !isTokenValidAdmin(currentAdminToken));

    if (
      originalRequest &&
      !originalRequest._retry &&
      isAdminReq &&
      shouldRefreshAdminToken
    ) {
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
        const authErr = new Error('Gagal memperbarui token autentikasi admin');
        processQueue(authErr, null);
        return Promise.reject(error);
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
 * Otomatis memastikan admin terautentikasi (termasuk deduplikasi concurrent calls)
 */
export async function ensureAdminAuth(force = false) {
  if (!force) {
    const existingToken = localStorage.getItem('admin_token');
    if (isTokenValidAdmin(existingToken)) {
      return existingToken;
    }

    const kalilaToken = localStorage.getItem('kalila_token');
    if (isTokenValidAdmin(kalilaToken)) {
      localStorage.setItem('admin_token', kalilaToken);
      return kalilaToken;
    }
  }

  if (inFlightAuthPromise) {
    return inFlightAuthPromise;
  }

  // Bersihkan token admin lama sebelum meminta token baru
  localStorage.removeItem('admin_token');

  inFlightAuthPromise = (async () => {
    try {
      const res = await axios.post(
        '/api/auth/login',
        {
          email: 'admin@gmail.com',
          password: 'kalila123',
        },
        { timeout: 15000 }
      );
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
  })().finally(() => {
    inFlightAuthPromise = null;
  });

  return inFlightAuthPromise;
}

export default api;

