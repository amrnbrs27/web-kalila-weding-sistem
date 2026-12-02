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

  /**
   * Buku besar bulanan & tahunan: uang kotor, uang masuk, akan masuk, pengeluaran event, dan tutup buku
   */
  async getLedger(params = {}) {
    const res = await api.get('/admin/finance/ledger', { params });
    return res.data;
  },

  /**
   * Mencatat / memperbarui jumlah uang keluar hari-H per event
   */
  async recordEventExpense(bookingId, payload) {
    const res = await api.patch(`/admin/finance/events/${bookingId}/expense`, payload);
    return res.data;
  },

  /**
   * Menutup buku akhir bulan untuk mengunci laporan uang bersih / profit bersih
   */
  async closeMonthlyBook(payload) {
    const res = await api.post('/admin/finance/closing', payload);
    return res.data;
  },

  /**
   * Membuka kembali buku bulan yang sudah ditutup jika perlu revisi pengeluaran
   */
  async reopenMonthlyBook(payload) {
    const res = await api.post('/admin/finance/reopen', payload);
    return res.data;
  },
};

export default financeService;

