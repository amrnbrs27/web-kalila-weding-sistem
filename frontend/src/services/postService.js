import api, { ensureAdminAuth } from './api';

/**
 * Service API Manajemen Blog & Artikel Admin (PRD 4.10 & 5.7)
 */
export const postService = {
  /**
   * Mengambil daftar artikel blog admin
   */
  async getPosts(params = {}) {
    await ensureAdminAuth();
    const res = await api.get('/admin/posts', { params });
    return res.data;
  },

  /**
   * Mengambil detail satu artikel
   */
  async getPostById(id) {
    await ensureAdminAuth();
    const res = await api.get(`/admin/posts/${id}`);
    return res.data;
  },

  /**
   * Membuat artikel blog baru
   */
  async createPost(payload) {
    await ensureAdminAuth();
    const res = await api.post('/admin/posts', payload);
    return res.data;
  },

  /**
   * Memperbarui artikel blog
   */
  async updatePost(id, payload) {
    await ensureAdminAuth();
    const res = await api.put(`/admin/posts/${id}`, payload);
    return res.data;
  },

  /**
   * Mengubah status publikasi artikel (published / draft)
   */
  async updateStatus(id, status) {
    await ensureAdminAuth();
    const res = await api.patch(`/admin/posts/${id}/status`, { status });
    return res.data;
  },

  /**
   * Menghapus artikel blog
   */
  async deletePost(id) {
    await ensureAdminAuth();
    const res = await api.delete(`/admin/posts/${id}`);
    return res.data;
  },

  /**
   * Mengunggah cover image artikel (menerima File atau FormData dengan field 'image')
   */
  async uploadCover(id, fileOrFormData) {
    await ensureAdminAuth();
    let formData;
    if (fileOrFormData instanceof FormData) {
      formData = fileOrFormData;
    } else {
      formData = new FormData();
      formData.append('image', fileOrFormData);
    }

    const res = await api.post(`/admin/posts/${id}/cover`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  /**
   * Menghapus cover image artikel
   */
  async deleteCover(id) {
    await ensureAdminAuth();
    const res = await api.delete(`/admin/posts/${id}/cover`);
    return res.data;
  },
};

export default postService;

