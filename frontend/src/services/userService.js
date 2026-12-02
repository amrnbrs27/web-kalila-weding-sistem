import api from './api';

/**
 * Service API Manajemen User (Admin & Staf) (PRD 5.8)
 */
export const userService = {
  /**
   * Mengambil daftar akun admin/staf
   */
  async getAdminUsers(params = {}) {
    const res = await api.get('/admin/users', { params });
    return res.data;
  },

  /**
   * Mengambil detail satu admin
   */
  async getAdminUserById(id) {
    const res = await api.get(`/admin/users/${id}`);
    return res.data;
  },

  /**
   * Menambahkan akun admin/staf baru
   */
  async createAdminUser(payload) {
    const res = await api.post('/admin/users', payload);
    return res.data;
  },

  /**
   * Memperbarui profil akun admin/staf
   */
  async updateAdminUser(id, payload) {
    const res = await api.put(`/admin/users/${id}`, payload);
    return res.data;
  },

  /**
   * Mengaktifkan atau menonaktifkan status akun staf
   */
  async updateStatus(id, isActive) {
    const res = await api.patch(`/admin/users/${id}/status`, { isActive });
    return res.data;
  },

  /**
   * Reset kata sandi staf oleh admin
   */
  async resetOtherPassword(id, newPassword, confirmPassword) {
    const payload = { newPassword };
    if (confirmPassword) payload.confirmPassword = confirmPassword;
    const res = await api.post(`/admin/users/${id}/reset-password`, payload);
    return res.data;
  },

  /**
   * Ubah kata sandi akun sendiri
   */
  async changeOwnPassword(currentPassword, newPassword) {
    const res = await api.patch('/admin/users/me/password', { currentPassword, newPassword });
    return res.data;
  },
};

export default userService;

