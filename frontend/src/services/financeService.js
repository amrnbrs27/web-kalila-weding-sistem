import api from './api';

/**
 * Service API Dashboard Keuangan & Ekspor Laporan (PRD 5.2)
 */
export const financeService = {
  /**
   * Mengambil ringkasan keuangan (Total Masuk, DP, Pelunasan, Piutang)
   */
  async getSummary(params = {}) {
    const res = await api.get('/admin/finance/summary', { params });
    return res.data;
  },

  /**
   * Mengambil data chart tren arus kas & per kategori
   */
  async getChart(params = {}) {
    const res = await api.get('/admin/finance/chart', { params });
    return res.data;
  },

  /**
   * Mengambil tabel transaksi pembayaran masuk
   */
  async getTransactions(params = {}) {
    const res = await api.get('/admin/finance/transactions', { params });
    return res.data;
  },

  /**
   * Mengambil rekapitulasi bulanan / tahunan
   */
  async getRecap(params = {}) {
    const res = await api.get('/admin/finance/recap', { params });
    return res.data;
  },

  /**
   * Mengambil daftar piutang pesanan yang belum lunas
   */
  async getOutstanding(params = {}) {
    const res = await api.get('/admin/finance/outstanding', { params });
    return res.data;
  },

  /**
   * Ekspor laporan keuangan ke format PDF atau Excel
   */
  async exportReport(format = 'pdf', params = {}) {
    const res = await api.get('/admin/finance/export', {
      params: { ...params, format },
      responseType: 'blob',
    });
    return res.data;
  },
};

export default financeService;

