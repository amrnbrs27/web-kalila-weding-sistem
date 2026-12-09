import api from './api';

/**
 * Service API Manajemen Pesanan & Booking Admin (PRD 5.3)
 */
export const bookingService = {
  /**
   * Mengambil daftar pesanan admin dengan pagination & filter
   */
  async getBookings(params = {}) {
    const res = await api.get('/admin/bookings', { params });
    return res.data;
  },

  /**
   * Mengambil detail satu pesanan berdasarkan ID
   */
  async getBookingById(id) {
    const res = await api.get(`/admin/bookings/${id}`);
    return res.data;
  },

  /**
   * Mengubah status pesanan (terkonfirmasi, berlangsung, selesai, dibatalkan)
   */
  async updateStatus(id, status, reason = '') {
    const res = await api.patch(`/admin/bookings/${id}/status`, { status, reason });
    return res.data;
  },

  /**
   * Membuat pesanan manual (PRD 5.3.1)
   */
  async createManualBooking(payload) {
    const res = await api.post('/admin/bookings/manual', payload);
    return res.data;
  },

  /**
   * Mencatat pelunasan pesanan (PRD 5.3)
   */
  async recordSettlement(id, payload = {}) {
    const res = await api.patch(`/admin/bookings/${id}/settlement`, payload);
    return res.data;
  },

  /**
   * Memperbarui total harga pesanan (catering custom/perubahan kuantitas)
   */
  async updateTotalPrice(id, totalPrice, reason = '') {
    const res = await api.patch(`/admin/bookings/${id}/total`, { totalPrice, reason });
    return res.data;
  },

  /**
   * Memperbarui detail pesanan lengkap (nama pelanggan, acara, tanggal, lokasi, paket, harga, catatan, formData)
   */
  async updateBooking(id, payload) {
    const res = await api.put(`/admin/bookings/${id}`, payload);
    return res.data;
  },

  /**
   * Mengambil gambar bukti transfer DP sebagai Blob URL (terautentikasi)
   */
  async getPaymentProofBlobUrl(paymentId) {
    const res = await api.get(`/payments/${paymentId}/proof`, { responseType: 'blob' });
    return URL.createObjectURL(res.data);
  },

  /**
   * Mengonfirmasi / menyetujui pembayaran DP dari website
   */
  async approvePayment(paymentId) {
    const res = await api.patch(`/admin/payments/${paymentId}/approve`);
    return res.data;
  },

  /**
   * Menolak bukti pembayaran DP dengan alasan
   */
  async rejectPayment(paymentId, reason) {
    const res = await api.patch(`/admin/payments/${paymentId}/reject`, { reason });
    return res.data;
  },

  /**
   * Menghapus pesanan secara permanen dari MongoDB
   */
  async deleteBooking(id) {
    const res = await api.delete(`/admin/bookings/${id}`);
    return res.data;
  },

  /**
   * Mencatat pengembalian dana (refund)
   */
  async recordRefund(id, payload) {
    const res = await api.post(`/admin/bookings/${id}/refund`, payload);
    return res.data;
  },
};

export default bookingService;

