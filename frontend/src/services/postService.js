import api from './api';

/**
 * Service API Manajemen Blog & Artikel Admin (PRD 4.10 & 5.7)
 */
export const postService = {
  /**
   * Mengambil daftar artikel blog admin
   */
  async getPosts(params = {}) {
    const res = await api.get('/admin/posts', { params });
    return res.data;
  },

  /**
   * Mengambil detail satu artikel
   */
  async getPostById(id) {
    const res = await api.get(`/admin/posts/${id}`);
    return res.data;
  },

  /**
   * Membuat artikel blog baru
   */
  async createPost(payload) {
    const res = await api.post('/admin/posts', payload);
    return res.data;
  },

  /**
   * Memperbarui artikel blog
   */
  async updatePost(id, payload) {
    const res = await api.put(`/admin/posts/${id}`, payload);
    return res.data;
  },

  /**
   * Mengubah status publikasi artikel (published / draft)
   */
  async updateStatus(id, status) {
    const res = await api.patch(`/admin/posts/${id}/status`, { status });
    return res.data;
  },

  /**
   * Menghapus artikel blog
   */
  async deletePost(id) {
    const res = await api.delete(`/admin/posts/${id}`);
    return res.data;
  },

  /**
   * Mengunggah cover image artikel
   */
  async uploadCover(id, formData) {
    const res = await api.post(`/admin/posts/${id}/cover`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
};

export default postService;

