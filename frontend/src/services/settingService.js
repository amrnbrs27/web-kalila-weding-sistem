import api from './api';

/**
 * Service API Pengaturan Sistem (Settings) Admin (PRD 5.9)
 */
export const settingService = {
  /**
   * Mengambil konfigurasi sistem admin
   */
  async getSettings() {
    const res = await api.get('/admin/settings');
    return res.data;
  },

  /**
   * Memperbarui pengaturan sistem
   */
  async updateSettings(payload) {
    const res = await api.put('/admin/settings', payload);
    return res.data;
  },

  /**
   * Mengunggah gambar QRIS pembayaran
   */
  async uploadQris(formData) {
    const res = await api.post('/admin/settings/qris', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  /**
   * Menghapus gambar QRIS pembayaran
   */
  async deleteQris() {
    const res = await api.delete('/admin/settings/qris');
    return res.data;
  },
};

export default settingService;

