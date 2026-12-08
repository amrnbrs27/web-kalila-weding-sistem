import api from './api';

export const selfDesignService = {
  // Public & Client endpoints
  async getPublicComponents(params = {}) {
    const res = await api.get('/self-design/components', { params });
    return res.data;
  },

  async getDesigns(params = {}) {
    const res = await api.get('/self-design/designs', { params });
    return res.data;
  },

  async getDesignById(id) {
    const res = await api.get(`/self-design/designs/${id}`);
    return res.data;
  },

  async createDesign(payload) {
    const res = await api.post('/self-design/designs', payload);
    return res.data;
  },

  async updateDesign(id, payload) {
    const res = await api.put(`/self-design/designs/${id}`, payload);
    return res.data;
  },

  // Admin endpoints
  async adminGetComponents(params = {}) {
    const res = await api.get('/admin/self-design/components', { params });
    return res.data;
  },

  async adminCreateComponent(payload) {
    const res = await api.post('/admin/self-design/components', payload);
    return res.data;
  },

  async adminUpdateComponent(id, payload) {
    const res = await api.put(`/admin/self-design/components/${id}`, payload);
    return res.data;
  },

  async adminDeleteComponent(id) {
    const res = await api.delete(`/admin/self-design/components/${id}`);
    return res.data;
  },

  async adminGetDesigns(params = {}) {
    const res = await api.get('/admin/self-design/designs', { params });
    return res.data;
  },

  async adminDuplicateDesign(id) {
    const res = await api.post(`/admin/self-design/designs/${id}/duplicate`);
    return res.data;
  },

  async adminDeleteDesign(id) {
    const res = await api.delete(`/admin/self-design/designs/${id}`);
    return res.data;
  },
};

export default selfDesignService;
