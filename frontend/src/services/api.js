import axios from 'axios';

// Base Axios instance
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor: lampirkan JWT token jika tersedia
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token') || localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: tangani token expired atau unauthorized
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Token tidak valid atau kedaluwarsa
      console.warn('[API] Sesi berakhir atau unauthorized, mencoba autentikasi ulang...');
    }
    return Promise.reject(error);
  }
);

/**
 * Otomatis memastikan admin terautentikasi untuk kemudahan akses dashboard
 */
export async function ensureAdminAuth() {
  const existingToken = localStorage.getItem('admin_token');
  if (existingToken) return existingToken;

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
    console.warn('[Auth] Gagal login otomatis admin:', err.message);
  }
  return null;
}

export default api;

