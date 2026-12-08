import api, { ensureAdminAuth } from './api';

export const packageService = {
  /**
   * Mengambil semua paket aktif untuk publik (Katalog / Web Client)
   */
  async getPublicPackages(params = {}) {
    const query = new URLSearchParams();
    if (params.category && params.category !== 'semua') query.append('category', params.category);
    if (params.q) query.append('q', params.q);
    if (params.sort) query.append('sort', params.sort);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit || 50);

    const res = await api.get(`/packages?${query.toString()}`);
    return res.data;
  },

  /**
   * Mengambil detail satu paket aktif berdasarkan slug atau ID (Web Client)
   */
  async getPublicPackageBySlug(slug) {
    const res = await api.get(`/packages/${slug}`);
    return res.data;
  },

  /**
   * Mengambil semua paket admin dengan filter
   */
  async getPackages(params = {}) {
    await ensureAdminAuth();
    const query = new URLSearchParams();
    if (params.category && params.category !== 'semua') query.append('category', params.category);
    if (params.isActive !== undefined && params.isActive !== 'all') query.append('isActive', params.isActive);
    if (params.q) query.append('q', params.q);
    if (params.sort) query.append('sort', params.sort);
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit || 50);

    const res = await api.get(`/admin/packages?${query.toString()}`);
    return res.data;
  },

  /**
   * Mengambil detail satu paket berdasarkan ID
   */
  async getPackageById(id) {
    await ensureAdminAuth();
    const res = await api.get(`/admin/packages/${id}`);
    return res.data;
  },

  /**
   * Membuat paket baru
   * payload: { name, category, price, description, inclusions, decorWidthCm, isActive }
   */
  async createPackage(payload) {
    await ensureAdminAuth();
    const res = await api.post('/admin/packages', payload);
    return res.data;
  },

  /**
   * Memperbarui data paket
   */
  async updatePackage(id, payload) {
    await ensureAdminAuth();
    const res = await api.put(`/admin/packages/${id}`, payload);
    return res.data;
  },

  /**
   * Mengubah status aktif/nonaktif paket
   */
  async updateStatus(id, isActive) {
    await ensureAdminAuth();
    const res = await api.patch(`/admin/packages/${id}/status`, { isActive });
    return res.data;
  },

  /**
   * Menghapus paket beserta seluruh aset gambarnya
   */
  async deletePackage(id) {
    await ensureAdminAuth();
    const res = await api.delete(`/admin/packages/${id}`);
    return res.data;
  },

  /**
   * Mengunggah gambar ke paket (1-5 file sekaligus via multipart/form-data)
   */
  async uploadImages(id, files) {
    await ensureAdminAuth();
    const formData = new FormData();
    if (Array.isArray(files)) {
      files.forEach((file) => formData.append('images', file));
    } else {
      formData.append('images', files);
    }

    const res = await api.post(`/admin/packages/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  /**
   * Menghapus satu gambar spesifik dari paket
   */
  async deleteImage(id, imageId) {
    await ensureAdminAuth();
    const res = await api.delete(`/admin/packages/${id}/images/${imageId}`);
    return res.data;
  },
};

export default packageService;

