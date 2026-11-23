import api from './api';

/**
 * Service API Manajemen Portofolio Admin (PRD 4.9 & 5.7)
 */
export const portfolioService = {
  /**
   * Mengambil daftar portofolio untuk admin
   */
  async getPortfolios(params = {}) {
    const res = await api.get('/admin/portfolios', { params });
    return res.data;
  },

  /**
   * Mengambil detail satu portofolio
   */
  async getPortfolioById(id) {
    const res = await api.get(`/admin/portfolios/${id}`);
    return res.data;
  },

  /**
   * Menambahkan karya portofolio baru
   */
  async createPortfolio(payload) {
    const res = await api.post('/admin/portfolios', payload);
    return res.data;
  },

  /**
   * Memperbarui karya portofolio
   */
  async updatePortfolio(id, payload) {
    const res = await api.put(`/admin/portfolios/${id}`, payload);
    return res.data;
  },

  /**
   * Mengubah status terbit portofolio (published / draft)
   */
  async updateStatus(id, isPublished) {
    const res = await api.patch(`/admin/portfolios/${id}/status`, { isPublished });
    return res.data;
  },

  /**
   * Menghapus karya portofolio
   */
  async deletePortfolio(id) {
    const res = await api.delete(`/admin/portfolios/${id}`);
    return res.data;
  },

  /**
   * Upload multiple gambar ke galeri portofolio
   */
  async uploadImages(id, formData) {
    const res = await api.post(`/admin/portfolios/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  /**
   * Menghapus satu foto dari portofolio
   */
  async deleteImage(portfolioId, imageId) {
    const res = await api.delete(`/admin/portfolios/${portfolioId}/images/${imageId}`);
    return res.data;
  },

  /**
   * Mengatur gambar sampul (cover image) utama
   */
  async setCoverImage(portfolioId, imageId) {
    const res = await api.patch(`/admin/portfolios/${portfolioId}/images/${imageId}/cover`);
    return res.data;
  },
};

export default portfolioService;

