import api from './api';

/**
 * Service API Kelola Kalender & Blokir Tanggal Admin (PRD 5.4)
 */
export const calendarService = {
  /**
   * Mengambil data acara dan blokir kalender admin
   */
  async getAdminCalendar(params = {}) {
    const res = await api.get('/admin/calendar', { params });
    return res.data;
  },

  /**
   * Membuat blokir tanggal baru
   */
  async createBlocks(payload) {
    const res = await api.post('/admin/calendar/blocks', payload);
    return res.data;
  },

  /**
   * Menghapus blokir tanggal (buka kembali tanggal yang diblokir)
   */
  async deleteBlock(blockId) {
    const res = await api.delete(`/admin/calendar/blocks/${blockId}`);
    return res.data;
  },
};

export default calendarService;

