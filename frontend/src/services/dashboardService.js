import api from './api';

/**
 * Service API Ringkasan Dashboard Pesanan Utama (PRD 5.1)
 */
export const dashboardService = {
  /**
   * Mengambil statistik ringkasan dashboard (total pesanan, pendapatan, pesanan baru, jadwal terdekat)
   */
  async getOrdersOverview(params = {}) {
    const res = await api.get('/admin/dashboard/orders-overview', { params });
    return res.data;
  },

  /**
   * Mengambil data chart tren pesanan masuk per kategori
   */
  async getOrdersChart(params = {}) {
    const res = await api.get('/admin/dashboard/orders-chart', { params });
    return res.data;
  },
};

export default dashboardService;

