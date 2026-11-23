<script setup>
import { ref, computed, onMounted } from 'vue';
import financeService from '../../services/financeService';

const emit = defineEmits(['navigate']);

// Notification Toast
const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 4000);
};

// Filter Periode
const selectedPeriod = ref('Bulan Ini'); // '7 Hari', 'Bulan Ini', 'Bulan Lalu', 'Tahun Ini'
const selectedCategory = ref('semua'); // 'semua' | 'dekor' | 'catering' | 'wedding'
const selectedType = ref('all'); // 'all' | 'dp' | 'pelunasan'
const searchQuery = ref('');

// Data Transaksi Pembayaran Masuk (Dari Database MongoDB)
const transactions = ref([]);

// Format Rupiah Helper
const formatRupiah = (val) => {
  if (!val && val !== 0) return 'Rp 0';
  return 'Rp ' + Number(val).toLocaleString('id-ID');
};

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const d = parseInt(parts[2], 10);
    const m = months[parseInt(parts[1], 10) - 1];
    const y = parts[0];
    return `${d} ${m} ${y}`;
  }
  return dateStr;
};

// Filtered Transactions
const filteredTransactions = computed(() => {
  return transactions.value.filter((t) => {
    if (selectedCategory.value !== 'semua' && t.category !== selectedCategory.value) {
      return false;
    }
    if (selectedType.value !== 'all' && t.type !== selectedType.value) {
      return false;
    }
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim();
      const matchId = t.id.toLowerCase().includes(q) || t.bookingId.toLowerCase().includes(q);
      const matchCustomer = t.customerName.toLowerCase().includes(q) || t.customerPhone.includes(q);
      const matchPackage = t.packageName.toLowerCase().includes(q) || t.method.toLowerCase().includes(q);
      if (!matchId && !matchCustomer && !matchPackage) return false;
    }
    return true;
  });
});

const outstandingReceivable = ref(0);

// Metrik Finansial Komprehensif
const financialStats = computed(() => {
  const all = filteredTransactions.value;
  const totalIncome = all.reduce((acc, t) => acc + t.amount, 0);

  const dpList = all.filter((t) => t.type === 'dp');
  const totalDp = dpList.reduce((acc, t) => acc + t.amount, 0);

  const settlementList = all.filter((t) => t.type === 'pelunasan');
  const totalSettlement = settlementList.reduce((acc, t) => acc + t.amount, 0);

  // Breakdown per kategori
  const dekorIncome = all.filter((t) => t.category === 'dekor').reduce((acc, t) => acc + t.amount, 0);
  const cateringIncome = all.filter((t) => t.category === 'catering').reduce((acc, t) => acc + t.amount, 0);
  const weddingIncome = all.filter((t) => t.category === 'wedding').reduce((acc, t) => acc + t.amount, 0);

  return {
    totalIncome,
    totalDp,
    dpCount: dpList.length,
    totalSettlement,
    settlementCount: settlementList.length,
    outstandingReceivable: outstandingReceivable.value,
    dekorIncome,
    dekorPercent: totalIncome > 0 ? Math.round((dekorIncome / totalIncome) * 100) : 0,
    cateringIncome,
    cateringPercent: totalIncome > 0 ? Math.round((cateringIncome / totalIncome) * 100) : 0,
    weddingIncome,
    weddingPercent: totalIncome > 0 ? Math.round((weddingIncome / totalIncome) * 100) : 0,
  };
});

// ==================== CHART DATA & SVG POINTS ====================
const chartDays = computed(() => {
  const list = filteredTransactions.value;
  if (!list.length) return [];
  const dayMap = {};
  list.forEach((t) => {
    const d = t.date ? t.date.slice(5) : 'Hari Ini';
    if (!dayMap[d]) dayMap[d] = { day: d, total: 0, dp: 0, pelunasan: 0 };
    const jt = t.amount / 1000000;
    dayMap[d].total += jt;
    if (t.type === 'dp') dayMap[d].dp += jt;
    else dayMap[d].pelunasan += jt;
  });
  return Object.values(dayMap).slice(-7);
});

const chartPoints = computed(() => {
  const width = 720;
  const height = 180;
  const days = chartDays.value;
  if (!days.length) return [];

  const maxVal = Math.max(...days.map((item) => item.total), 10);

  return days.map((item, index) => ({
    x: 20 + (index * (width - 40)) / (days.length > 1 ? days.length - 1 : 1),
    y: height - (item.total / maxVal) * (height - 20) - 10,
    day: item.day,
    totalJt: Math.round(item.total * 10) / 10,
  }));
});

const chartLinePath = computed(() => {
  return chartPoints.value
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
});

const chartAreaPath = computed(() => {
  if (!chartPoints.value.length) return '';
  const first = chartPoints.value[0];
  const last = chartPoints.value[chartPoints.value.length - 1];
  return `${chartLinePath.value} L ${last.x} 190 L ${first.x} 190 Z`;
});

// Hover Point Tooltip
const hoveredPoint = ref(null);

// ==================== MODAL DETAIL KWITANSI ====================
const isReceiptModalOpen = ref(false);
const activeReceipt = ref(null);

const openReceiptModal = (trx) => {
  activeReceipt.value = trx;
  isReceiptModalOpen.value = true;
};

const printReceipt = () => {
  window.print();
};

// ==================== MODAL EKSPOR (EXCEL & PDF) ====================
const isExportModalOpen = ref(false);
const exportOptions = ref({
  format: 'excel', // 'excel' | 'pdf'
  period: 'Bulan Ini (November 2026)',
  includeDetails: true,
});

const openExportModal = () => {
  isExportModalOpen.value = true;
};

// Ekspor ke Excel (.CSV) Langsung di Browser
const exportToExcelCSV = () => {
  const headers = ['ID Transaksi', 'No Booking', 'Pelanggan', 'No HP', 'Paket', 'Kategori', 'Jenis Pembayaran', 'Metode', 'Tanggal', 'Nominal (Rp)', 'Status'];
  const rows = filteredTransactions.value.map((t) => [
    `"${t.id}"`,
    `"${t.bookingNumber}"`,
    `"${t.customerName}"`,
    `"${t.customerPhone}"`,
    `"${t.packageName}"`,
    `"${t.category.toUpperCase()}"`,
    `"${t.type === 'dp' ? 'DP Masuk' : 'Pelunasan'}"`,
    `"${t.method}"`,
    `"${t.date} ${t.time}"`,
    t.amount,
    `"${t.status.toUpperCase()}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Laporan_Keuangan_Kalila_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast('File laporan Excel (CSV) berhasil diunduh!');
  isExportModalOpen.value = false;
};

// Ekspor ke PDF / Print Resmi
const exportToPDF = () => {
  isExportModalOpen.value = false;
  setTimeout(() => {
    window.print();
  }, 300);
};

const processExport = async () => {
  try {
    const fmt = exportOptions.value.format === 'excel' ? 'xlsx' : 'pdf';
    const blob = await financeService.exportReport(fmt);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_Keuangan_Kalila_${Date.now()}.${fmt === 'xlsx' ? 'xlsx' : 'pdf'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Laporan ${fmt.toUpperCase()} berhasil diunduh dari server!`);
    isExportModalOpen.value = false;
    return;
  } catch (err) {
    console.warn('[processExport] Backend export fallback to local browser generation:', err?.message);
  }

  if (exportOptions.value.format === 'excel') {
    exportToExcelCSV();
  } else {
    exportToPDF();
  }
};

const fetchFinanceData = async () => {
  try {
    const [summaryRes, trxRes] = await Promise.allSettled([
      financeService.getSummary(),
      financeService.getTransactions(),
    ]);

    if (summaryRes.status === 'fulfilled' && summaryRes.value?.data) {
      const s = summaryRes.value.data;
      if (s.totalRevenue !== undefined) {
        // Berhasil sinkron summary dari database
        console.log('[DashboardKeuangan] Summary tersinkron:', s);
      }
    }

    if (trxRes.status === 'fulfilled' && trxRes.value?.data?.transactions?.length > 0) {
      transactions.value = trxRes.value.data.transactions.map((t) => ({
        id: t.paymentNumber || t._id,
        bookingId: t.booking?.bookingNumber || t.booking?._id || 'KL-BOOKING',
        bookingNumber: t.booking?.bookingNumber || 'KLA-BOOKING',
        customerName: t.customer?.name || t.booking?.customer?.name || 'Pelanggan',
        customerPhone: t.customer?.phone || t.booking?.customer?.phone || '-',
        packageName: t.booking?.package?.name || t.booking?.packageSnapshot?.name || 'Paket Layanan',
        category: t.booking?.category || 'dekor',
        type: t.type === 'dp' ? 'dp' : 'pelunasan',
        method: t.method || 'Transfer Bank',
        channel: t.source === 'customer' ? 'Payment Gateway' : 'Admin Manual',
        date: t.paidAt ? t.paidAt.split('T')[0] : (t.createdAt ? t.createdAt.split('T')[0] : ''),
        time: t.paidAt ? t.paidAt.split('T')[1]?.substring(0, 5) + ' WIB' : '12:00 WIB',
        amount: t.amount || 0,
        status: t.status === 'approved' ? 'dikonfirmasi' : t.status,
        notes: t.note || '',
      }));
    }
  } catch (err) {
    console.warn('[DashboardKeuangan] Gagal sinkron ke backend, menggunakan data lokal:', err?.message);
  }
};

onMounted(() => {
  fetchFinanceData();
});
</script>

<template>
  <div class="dashboard-keuangan-view">
    <!-- TOAST NOTIFICATION -->
    <transition name="fade">
      <div v-if="notification" class="toast-notification" :class="notification.type">
        <span>{{ notification.type === 'success' ? '✓' : '⚠' }}</span>
        <p>{{ notification.message }}</p>
      </div>
    </transition>

    <!-- HEADER / ACTION BAR -->
    <div class="view-header">
      <div class="header-titles">
        <span class="eyebrow">FINANCIAL OVERVIEW / LAPORAN KEUANGAN</span>
        <h2>Dashboard <span>Keuangan & Arus Kas</span></h2>
        <p>Rekapitulasi pemasukan dari DP gateway, pelunasan manual admin, dan ekspor laporan resmi.</p>
      </div>

      <div class="header-actions">
        <!-- FILTER PERIODE BUTTON -->
        <div class="period-select-wrap">
          <select v-model="selectedPeriod" class="select-period">
            <option value="7 Hari">7 Hari Terakhir</option>
            <option value="Bulan Ini">Bulan Ini (November 2026)</option>
            <option value="Bulan Lalu">Bulan Lalu (Oktober 2026)</option>
            <option value="Tahun Ini">Tahun 2026 Penuh</option>
          </select>
        </div>

        <button class="btn-primary" @click="openExportModal">
          <span class="btn-icon">📥</span> Ekspor Laporan (PDF / Excel)
        </button>
      </div>
    </div>

    <!-- STATS OVERVIEW CARDS (METRIK KEUANGAN) -->
    <div class="stats-overview">
      <!-- TOTAL PEMASUKAN RIIL -->
      <div class="stat-pill highlight-gold">
        <div class="pill-icon gold">◈</div>
        <div class="pill-info">
          <span class="pill-label">Total Pemasukan Diterima</span>
          <strong class="pill-value text-gold">{{ formatRupiah(financialStats.totalIncome) }}</strong>
          <small class="pill-sub">Dari DP gateway + pelunasan admin</small>
        </div>
      </div>

      <!-- TOTAL DP MASUK -->
      <div class="stat-pill">
        <div class="pill-icon blue">🪙</div>
        <div class="pill-info">
          <span class="pill-label">DP Masuk (Flat Rp 1.000.000)</span>
          <strong class="pill-value text-blue">{{ formatRupiah(financialStats.totalDp) }}</strong>
          <small class="pill-sub">{{ financialStats.dpCount }} transaksi DP terkonfirmasi</small>
        </div>
      </div>

      <!-- TOTAL PELUNASAN MASUK -->
      <div class="stat-pill">
        <div class="pill-icon green">✓</div>
        <div class="pill-info">
          <span class="pill-label">Pelunasan Masuk (Dicatat Admin)</span>
          <strong class="pill-value text-green">{{ formatRupiah(financialStats.totalSettlement) }}</strong>
          <small class="pill-sub">{{ financialStats.settlementCount }} pesanan telah lunas</small>
        </div>
      </div>

      <!-- SISA PIUTANG BELUM LUNAS -->
      <div class="stat-pill">
        <div class="pill-icon red">⏳</div>
        <div class="pill-info">
          <span class="pill-label">Potensi Sisa Tagihan (Piutang)</span>
          <strong class="pill-value text-amber">{{ formatRupiah(financialStats.outstandingReceivable) }}</strong>
          <small class="pill-sub">Menunggu pelunasan H-3 acara</small>
        </div>
      </div>
    </div>

    <!-- GRID TENGAH: CHART TREN & PROPORSI KATEGORI -->
    <section class="middle-grid">
      <!-- CHART PEMASUKAN -->
      <article class="panel chart-panel">
        <div class="panel-heading">
          <div>
            <span class="section-eyebrow">CASH FLOW TREND</span>
            <h3>Tren Pemasukan Harian</h3>
          </div>
          <div class="chart-legend-top">
            <span class="legend-item"><i class="dot gold"></i> Total Arus Kas (Juta Rp)</span>
          </div>
        </div>

        <div class="chart-wrapper">
          <svg viewBox="0 0 740 210" preserveAspectRatio="none" class="chart-svg">
            <defs>
              <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#C8A96A" stop-opacity="0.28" />
                <stop offset="100%" stop-color="#C8A96A" stop-opacity="0" />
              </linearGradient>
            </defs>

            <!-- GRID HORIZONTAL LINES -->
            <line v-for="y in [20, 62, 104, 146, 188]" :key="y" x1="20" :y1="y" x2="720" :y2="y" stroke="#383229" stroke-dasharray="4 5" />

            <!-- AREA FILL -->
            <path :d="chartAreaPath" fill="url(#goldGradient)" />

            <!-- MAIN LINE -->
            <path :d="chartLinePath" fill="none" stroke="#C8A96A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />

            <!-- DATA POINTS -->
            <circle
              v-for="(point, idx) in chartPoints"
              :key="idx"
              :cx="point.x"
              :cy="point.y"
              r="5"
              fill="#E7C98E"
              stroke="#171513"
              stroke-width="2"
              class="chart-dot"
              @mouseenter="hoveredPoint = point"
              @mouseleave="hoveredPoint = null"
            />
          </svg>

          <!-- X LABELS -->
          <div class="chart-x-labels">
            <span v-for="item in chartDays" :key="item.day">{{ item.day }}</span>
          </div>

          <!-- TOOLTIP HOVER -->
          <div v-if="hoveredPoint" class="chart-tooltip" :style="{ left: hoveredPoint.x + 'px', top: (hoveredPoint.y - 45) + 'px' }">
            <strong>{{ hoveredPoint.day }}</strong>: Rp {{ hoveredPoint.totalJt }} Juta
          </div>
        </div>
      </article>

      <!-- PROPORSI PER KATEGORI -->
      <article class="panel breakdown-panel">
        <div class="panel-heading">
          <div>
            <span class="section-eyebrow">BY SERVICE CATEGORY</span>
            <h3>Komposisi Pemasukan</h3>
          </div>
        </div>

        <div class="category-breakdown-list">
          <!-- WEDDING -->
          <div class="breakdown-item">
            <div class="breakdown-header">
              <span>💍 Paket Wedding</span>
              <strong>{{ formatRupiah(financialStats.weddingIncome) }} ({{ financialStats.weddingPercent }}%)</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill purple" :style="{ width: financialStats.weddingPercent + '%' }"></div>
            </div>
          </div>

          <!-- CATERING -->
          <div class="breakdown-item">
            <div class="breakdown-header">
              <span>🍽️ Catering (Prasmanan & Custom)</span>
              <strong>{{ formatRupiah(financialStats.cateringIncome) }} ({{ financialStats.cateringPercent }}%)</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill green" :style="{ width: financialStats.cateringPercent + '%' }"></div>
            </div>
          </div>

          <!-- DEKOR -->
          <div class="breakdown-item">
            <div class="breakdown-header">
              <span>🌸 Dekorasi Pelaminan</span>
              <strong>{{ formatRupiah(financialStats.dekorIncome) }} ({{ financialStats.dekorPercent }}%)</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill amber" :style="{ width: financialStats.dekorPercent + '%' }"></div>
            </div>
          </div>
        </div>

        <div class="category-summary-note">
          <span>ℹ️</span>
          <p>
            Paket <strong>Wedding All-in</strong> menyumbang porsi pendapatan terbesar, disusul oleh layanan <strong>Catering</strong> dan <strong>Dekorasi</strong>.
          </p>
        </div>
      </article>
    </section>

    <!-- TOOLBAR TABEL PEMBAYARAN -->
    <div class="toolbar-panel">
      <!-- CATEGORY TABS -->
      <div class="category-tabs">
        <button class="tab-btn" :class="{ active: selectedCategory === 'semua' }" @click="selectedCategory = 'semua'">
          Semua Kategori
        </button>
        <button class="tab-btn" :class="{ active: selectedCategory === 'wedding' }" @click="selectedCategory = 'wedding'">
          💍 Wedding
        </button>
        <button class="tab-btn" :class="{ active: selectedCategory === 'catering' }" @click="selectedCategory = 'catering'">
          🍽️ Catering
        </button>
        <button class="tab-btn" :class="{ active: selectedCategory === 'dekor' }" @click="selectedCategory = 'dekor'">
          🌸 Dekor
        </button>
      </div>

      <!-- FILTER CONTROLS -->
      <div class="filter-controls">
        <div class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input v-model="searchQuery" type="text" placeholder="Cari bukti, pelanggan, booking..." />
          <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">×</button>
        </div>

        <!-- FILTER JENIS TRANSAKSI -->
        <select v-model="selectedType" class="select-dropdown">
          <option value="all">Semua Jenis Pembayaran</option>
          <option value="dp">Hanya DP (Gateway / Flat Rp 1 Jt)</option>
          <option value="pelunasan">Hanya Pelunasan (Admin Manual)</option>
        </select>
      </div>
    </div>

    <!-- TABEL DATA PEMBAYARAN MASUK (PRD 5.2) -->
    <div class="panel table-panel">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID Transaksi</th>
              <th>No. Pesanan</th>
              <th>Pelanggan</th>
              <th>Paket & Kategori</th>
              <th>Jenis Pembayaran</th>
              <th>Nominal</th>
              <th>Metode & Saluran</th>
              <th>Tanggal & Waktu</th>
              <th class="text-right">Kwitansi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredTransactions.length === 0">
              <td colspan="9" style="text-align: center; padding: 48px 16px; color: #8F887B;">
                Belum ada transaksi pembayaran yang tercatat di database.
              </td>
            </tr>
            <tr v-for="t in filteredTransactions" :key="t.id">
              <!-- ID TRX -->
              <td>
                <span class="trx-id">{{ t.id }}</span>
              </td>

              <!-- BOOKING ID -->
              <td>
                <span class="booking-link">{{ t.bookingId }}</span>
              </td>

              <!-- PELANGGAN -->
              <td>
                <div class="customer-info">
                  <strong>{{ t.customerName }}</strong>
                  <small>{{ t.customerPhone }}</small>
                </div>
              </td>

              <!-- PAKET -->
              <td>
                <div class="pkg-info">
                  <span>{{ t.packageName }}</span>
                  <span class="cat-pill" :class="t.category">{{ t.category.toUpperCase() }}</span>
                </div>
              </td>

              <!-- JENIS PEMBAYARAN -->
              <td>
                <span class="type-badge" :class="t.type">
                  {{ t.type === 'dp' ? '🪙 DP Gateway (Rp 1 Jt)' : '✓ Pelunasan (Admin)' }}
                </span>
              </td>

              <!-- NOMINAL -->
              <td>
                <strong class="nominal-text" :class="t.type === 'pelunasan' ? 'text-green' : 'text-gold'">
                  {{ formatRupiah(t.amount) }}
                </strong>
              </td>

              <!-- METODE -->
              <td>
                <div class="method-info">
                  <strong>{{ t.method }}</strong>
                  <small class="channel-tag" :class="t.channel === 'Payment Gateway' ? 'auto' : 'manual'">
                    {{ t.channel }}
                  </small>
                </div>
              </td>

              <!-- TANGGAL -->
              <td>
                <div class="time-info">
                  <span>{{ formatDateIndo(t.date) }}</span>
                  <small>{{ t.time }}</small>
                </div>
              </td>

              <!-- KWITANSI ACTION -->
              <td class="text-right">
                <button class="btn-receipt" title="Lihat Tanda Terima Resmi" @click="openReceiptModal(t)">
                  📄 Bukti
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ==================== MODAL EKSPOR LAPORAN KEUANGAN (PRD 5.2) ==================== -->
    <div v-if="isExportModalOpen" class="modal-backdrop" @click.self="isExportModalOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">REKAP & PELAPORAN RESMI</span>
            <h3 class="modal-title">Ekspor Laporan Keuangan</h3>
          </div>
          <button class="modal-close" @click="isExportModalOpen = false">✕</button>
        </div>

        <div class="modal-body">
          <div class="info-alert-box">
            <span>ℹ️</span>
            <p>
              Sesuai PRD Poin 5.2: Laporan pemasukan dan rekapitulasi dapat diekspor ke dalam format <strong>PDF</strong>
              (siap cetak resmi) maupun <strong>Excel / CSV</strong> untuk pembukuan akuntansi.
            </p>
          </div>

          <!-- PILIHAN FORMAT EKSPOR -->
          <div class="form-group">
            <label class="form-label">Format Dokumen Ekspor <span class="req">*</span></label>
            <div class="export-format-grid">
              <label class="export-format-card" :class="{ selected: exportOptions.format === 'excel' }">
                <input v-model="exportOptions.format" type="radio" value="excel" class="sr-only" />
                <span class="format-icon">📊</span>
                <div class="format-desc">
                  <strong>Excel (.CSV / Spreadsheet)</strong>
                  <small>Cocok untuk analisis data dan rekap akuntansi</small>
                </div>
              </label>

              <label class="export-format-card" :class="{ selected: exportOptions.format === 'pdf' }">
                <input v-model="exportOptions.format" type="radio" value="pdf" class="sr-only" />
                <span class="format-icon">📑</span>
                <div class="format-desc">
                  <strong>PDF Resmi Kalila</strong>
                  <small>Siap cetak dengan kop surat & ringkasan</small>
                </div>
              </label>
            </div>
          </div>

          <!-- PILIHAN PERIODE -->
          <div class="form-group">
            <label class="form-label">Pilih Periode Laporan</label>
            <select v-model="exportOptions.period" class="form-control">
              <option value="Bulan Ini (November 2026)">Bulan Ini (November 2026)</option>
              <option value="Bulan Lalu (Oktober 2026)">Bulan Lalu (Oktober 2026)</option>
              <option value="Tahun 2026 Penuh">Tahun 2026 Penuh</option>
              <option value="Seluruh Transaksi Terdaftar">Seluruh Transaksi Terdaftar</option>
            </select>
          </div>

          <!-- SUMMARY PREVIEW -->
          <div class="export-summary-box">
            <div class="summary-line">
              <span>Total Transaksi Terfilter:</span>
              <strong>{{ filteredTransactions.length }} Transaksi</strong>
            </div>
            <div class="summary-line">
              <span>Total Pemasukan yang Diekspor:</span>
              <strong class="text-gold">{{ formatRupiah(financialStats.totalIncome) }}</strong>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-cancel" @click="isExportModalOpen = false">Batal</button>
          <button class="btn-primary" @click="processExport">
            {{ exportOptions.format === 'excel' ? '📥 Unduh File Excel (.CSV)' : '🖨️ Buka Preview Cetak PDF' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL TANDA TERIMA / BUKTI BAYAR ==================== -->
    <div v-if="isReceiptModalOpen && activeReceipt" class="modal-backdrop" @click.self="isReceiptModalOpen = false">
      <div class="modal-box modal-md">
        <div class="receipt-card-container">
          <!-- KOP SURAT RESMI -->
          <div class="receipt-header">
            <div class="receipt-brand">
              <span class="brand-sym">❋</span>
              <h2>Kalila</h2>
              <small>CATERING & DEKORASI</small>
            </div>
            <div class="receipt-meta">
              <span class="receipt-title">BUKTI PEMBAYARAN RESMI</span>
              <strong>{{ activeReceipt.id }}</strong>
              <small>{{ activeReceipt.date }} • {{ activeReceipt.time }}</small>
            </div>
          </div>

          <div class="receipt-divider"></div>

          <!-- DETAIL PEMBAYARAN -->
          <div class="receipt-body">
            <div class="receipt-row">
              <span>Diterima Dari:</span>
              <strong>{{ activeReceipt.customerName }}</strong>
            </div>
            <div class="receipt-row">
              <span>No. WhatsApp:</span>
              <span>{{ activeReceipt.customerPhone }}</span>
            </div>
            <div class="receipt-row">
              <span>Nomor Booking:</span>
              <span><strong>{{ activeReceipt.bookingId }}</strong> ({{ activeReceipt.bookingNumber }})</span>
            </div>
            <div class="receipt-row">
              <span>Untuk Pembayaran:</span>
              <span>{{ activeReceipt.packageName }}</span>
            </div>
            <div class="receipt-row">
              <span>Jenis Transaksi:</span>
              <span class="type-badge" :class="activeReceipt.type">
                {{ activeReceipt.type === 'dp' ? 'Uang Muka (DP Flat Rp 1.000.000)' : 'Pelunasan Akhir' }}
              </span>
            </div>
            <div class="receipt-row">
              <span>Metode Pembayaran:</span>
              <span>{{ activeReceipt.method }} ({{ activeReceipt.channel }})</span>
            </div>

            <!-- TOTAL KOTAK EMAS -->
            <div class="receipt-total-box">
              <span>JUMLAH DITERIMA:</span>
              <strong>{{ formatRupiah(activeReceipt.amount) }}</strong>
            </div>

            <div v-if="activeReceipt.notes" class="receipt-note">
              <span>Catatan:</span> {{ activeReceipt.notes }}
            </div>
          </div>

          <div class="receipt-footer">
            <p>© 2026 Kalila Catering & Dekorasi. Dokumen ini sah dan diterbitkan secara digital oleh sistem.</p>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-cancel" @click="isReceiptModalOpen = false">Tutup</button>
          <button class="btn-primary" @click="printReceipt">🖨️ Cetak Kwitansi</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard-keuangan-view {
  display: flex;
  flex-direction: column;
  gap: 24px;
  color: #1e293b;
  padding-bottom: 40px;
}

/* TOAST NOTIFICATION */
.toast-notification {
  position: fixed;
  top: 24px;
  right: 24px;
  background: #ffffff;
  border: 1px solid #10b981;
  color: #065f46;
  padding: 14px 20px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 10px 25px rgba(16, 185, 129, 0.15);
  z-index: 9999;
  font-size: 13px;
  font-weight: 500;
}

/* HEADER */
.view-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  padding-top: 6px;
}

.eyebrow {
  font-size: 11px;
  letter-spacing: 1px;
  color: #6366f1;
  font-weight: 700;
  text-transform: uppercase;
}

.header-titles h2 {
  font-size: clamp(24px, 2.5vw, 30px);
  font-weight: 800;
  margin: 4px 0;
  color: #0f172a;
  letter-spacing: -0.4px;
}

.header-titles h2 span {
  color: #6366f1;
}

.header-titles p {
  color: #64748b;
  font-size: 13px;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.select-period {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 8px;
  padding: 10px 14px;
  font-size: 12px;
  font-weight: 600;
  outline: 0;
  cursor: pointer;
  transition: all 0.2s;
}

.select-period:hover {
  border-color: #94a3b8;
}

/* BUTTONS */
.btn-primary {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: #ffffff;
  font-weight: 600;
  border: 0;
  border-radius: 10px;
  padding: 10px 18px;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.25);
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-primary:hover {
  background: #4f46e5;
  transform: translateY(-1px);
}

.btn-cancel {
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  color: #64748b;
  border-radius: 8px;
  padding: 10px 18px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-cancel:hover {
  background: #e2e8f0;
  color: #0f172a;
}

/* STATS OVERVIEW */
.stats-overview {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-pill {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  padding: 16px;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
  transition: all 0.2s;
}

.stat-pill:hover,
.stat-pill.highlight-gold {
  border-color: #6366f1;
  box-shadow: 0 4px 16px rgba(99, 102, 241, 0.12);
  transform: translateY(-1px);
}

.pill-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-size: 19px;
  flex-shrink: 0;
  color: #ffffff;
}

.pill-icon.gold { background: linear-gradient(135deg, #7f56d9, #9b72f2); box-shadow: 0 4px 12px rgba(127, 86, 217, 0.25); }
.pill-icon.blue { background: linear-gradient(135deg, #00b4d8, #48cae4); box-shadow: 0 4px 12px rgba(0, 180, 216, 0.25); }
.pill-icon.green { background: linear-gradient(135deg, #10b981, #34d399); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25); }
.pill-icon.red { background: linear-gradient(135deg, #ff6b8b, #ff8e53); box-shadow: 0 4px 12px rgba(255, 107, 139, 0.25); }

.pill-info {
  display: flex;
  flex-direction: column;
}

.pill-label {
  font-size: 11px;
  color: #64748b;
  font-weight: 500;
}

.pill-value {
  font-size: 22px;
  font-weight: 800;
  color: #0f172a;
  margin: 3px 0;
  line-height: 1.1;
}

.pill-sub {
  font-size: 11px;
  color: #94a3b8;
}

.text-gold { color: #6366f1 !important; }
.text-green { color: #10b981 !important; }
.text-blue { color: #0284c7 !important; }
.text-amber { color: #d97706 !important; }

/* MIDDLE GRID */
.middle-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.85fr) minmax(290px, 1fr);
  gap: 20px;
}

.panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 20px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.panel-heading h3 {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  margin: 2px 0 0;
}

.section-eyebrow {
  font-size: 10px;
  letter-spacing: 1px;
  color: #6366f1;
  font-weight: 700;
  text-transform: uppercase;
}

.chart-legend-top {
  font-size: 12px;
  color: #64748b;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dot.gold {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #6366f1;
  display: inline-block;
}

/* CHART SVG */
.chart-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chart-svg {
  width: 100%;
  height: 200px;
  overflow: visible;
}

.chart-dot {
  cursor: pointer;
  transition: r 0.2s;
}

.chart-dot:hover {
  r: 8;
  fill: #6366f1;
}

.chart-x-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #94a3b8;
  padding: 0 10px;
  font-weight: 500;
}

.chart-tooltip {
  position: absolute;
  transform: translateX(-50%);
  background: #0f172a;
  color: #ffffff;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
  pointer-events: none;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.25);
}

/* BREAKDOWN PANEL */
.category-breakdown-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 10px;
}

.breakdown-header {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 6px;
  color: #64748b;
}

.breakdown-header strong {
  color: #0f172a;
}

.progress-track {
  height: 8px;
  background: #f1f5f9;
  border-radius: 20px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 20px;
  transition: width 0.5s ease-out;
}

.progress-fill.purple { background: linear-gradient(90deg, #7c3aed, #a78bfa); }
.progress-fill.green { background: linear-gradient(90deg, #10b981, #34d399); }
.progress-fill.amber { background: linear-gradient(90deg, #f59e0b, #fbbf24); }

.category-summary-note {
  margin-top: 24px;
  background: #eef2ff;
  border: 1px solid #c7d2fe;
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 12px;
  color: #3730a3;
}

.category-summary-note p {
  margin: 0;
  line-height: 1.45;
}

/* TOOLBAR */
.toolbar-panel {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 10px 14px;
  gap: 16px;
  flex-wrap: wrap;
  box-shadow: 0 2px 8px rgba(24, 23, 43, 0.02);
}

.category-tabs {
  display: flex;
  gap: 6px;
}

.tab-btn {
  background: transparent;
  border: 0;
  color: #64748b;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn:hover {
  color: #0f172a;
  background: #f1f5f9;
}

.tab-btn.active {
  background: #6366f1;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.25);
}

.filter-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.search-input-wrap {
  display: flex;
  align-items: center;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 12px;
  width: 240px;
  gap: 8px;
}

.search-input-wrap input {
  background: transparent;
  border: 0;
  outline: 0;
  color: #0f172a;
  font-size: 12px;
  flex: 1;
}

.clear-search {
  background: transparent;
  border: 0;
  color: #94a3b8;
  cursor: pointer;
  font-size: 14px;
}

.select-dropdown {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 8px;
  padding: 7px 12px;
  font-size: 12px;
  outline: 0;
  cursor: pointer;
  font-weight: 500;
}

/* TABLE VIEW */
.table-panel {
  padding: 0;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th {
  padding: 14px 16px;
  font-size: 11px;
  letter-spacing: 0.5px;
  color: #64748b;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  font-weight: 600;
}

td {
  padding: 14px 16px;
  font-size: 12px;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
}

tr:hover td {
  background: #f8fafc;
}

.trx-id {
  font-family: ui-monospace, monospace;
  color: #6366f1;
  font-size: 12px;
  font-weight: 700;
}

.booking-link {
  font-family: ui-monospace, monospace;
  color: #0f172a;
  font-weight: 600;
}

.customer-info strong {
  display: block;
  color: #0f172a;
  font-weight: 600;
}

.customer-info small {
  color: #64748b;
  font-size: 11px;
}

.pkg-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.cat-pill {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  width: fit-content;
}

.cat-pill.dekor { background: #fed7aa; color: #9a3412; }
.cat-pill.catering { background: #bbf7d0; color: #166534; }
.cat-pill.wedding { background: #e9d5ff; color: #6b21a8; }

.type-badge {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 600;
}

.type-badge.dp {
  background: #e0f2fe;
  color: #0369a1;
}

.type-badge.pelunasan {
  background: #dcfce7;
  color: #15803d;
}

.nominal-text {
  font-size: 13px;
  font-family: ui-monospace, monospace;
  font-weight: 700;
  color: #0f172a;
}

.method-info strong {
  display: block;
  font-size: 12px;
  color: #0f172a;
}

.channel-tag {
  font-size: 9px;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 600;
}

.channel-tag.auto { background: #e0f2fe; color: #0369a1; }
.channel-tag.manual { background: #fef3c7; color: #b45309; }

.time-info span {
  display: block;
  color: #0f172a;
}

.time-info small {
  color: #64748b;
}

.btn-receipt {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-receipt:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
  color: #0f172a;
}

/* ==================== MODALS ==================== */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: grid;
  place-items: center;
  z-index: 999;
  padding: 20px;
  overflow-y: auto;
  backdrop-filter: blur(4px);
}

.modal-box {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  width: 100%;
  color: #1e293b;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.15);
  overflow: hidden;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.modal-md { max-width: 520px; }

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-eyebrow {
  font-size: 10px;
  letter-spacing: 1px;
  color: #6366f1;
  font-weight: 700;
  text-transform: uppercase;
}

.modal-title {
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
  margin: 4px 0 0;
}

.modal-close {
  background: #f1f5f9;
  border: 0;
  color: #64748b;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.2s;
}

.modal-close:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.info-alert-box {
  background: #eef2ff;
  border: 1px solid #c7d2fe;
  border-radius: 8px;
  padding: 10px 14px;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 12px;
  color: #3730a3;
}

.info-alert-box p {
  margin: 0;
  line-height: 1.45;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}

.req { color: #ef4444; }

.form-control {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  color: #0f172a;
  padding: 9px 12px;
  font-size: 13px;
  outline: 0;
  width: 100%;
  transition: all 0.2s;
}

.form-control:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
}

.export-format-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.export-format-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.export-format-card.selected {
  border-color: #6366f1;
  background: #eef2ff;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.15);
}

.format-icon { font-size: 24px; }

.format-desc strong {
  display: block;
  font-size: 12px;
  color: #0f172a;
}

.format-desc small {
  font-size: 10px;
  color: #64748b;
}

.export-summary-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 12px;
}

.summary-line {
  display: flex;
  justify-content: space-between;
  color: #64748b;
}

.summary-line strong {
  color: #0f172a;
}

/* ==================== KWITANSI / RECEIPT STYLING ==================== */
.receipt-card-container {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  margin: 16px;
  color: #1e293b;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
}

.receipt-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.receipt-brand .brand-sym {
  color: #6366f1;
  font-size: 24px;
  line-height: 1;
}

.receipt-brand h2 {
  color: #0f172a;
  font-size: 22px;
  margin: 2px 0 0;
  font-weight: 800;
}

.receipt-brand small {
  font-size: 9px;
  letter-spacing: 1.5px;
  color: #64748b;
  font-weight: 600;
}

.receipt-meta {
  text-align: right;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.receipt-title {
  font-size: 10px;
  letter-spacing: 1px;
  color: #6366f1;
  font-weight: 700;
  text-transform: uppercase;
}

.receipt-meta strong {
  font-family: ui-monospace, monospace;
  font-size: 12px;
  color: #0f172a;
}

.receipt-meta small {
  font-size: 11px;
  color: #64748b;
}

.receipt-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 16px 0;
}

.receipt-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 12px;
}

.receipt-row {
  display: flex;
  justify-content: space-between;
}

.receipt-row span:first-child {
  color: #64748b;
}

.receipt-total-box {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  padding: 12px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 10px 0;
}

.receipt-total-box span {
  font-size: 11px;
  letter-spacing: 1px;
  color: #64748b;
  font-weight: 700;
  text-transform: uppercase;
}

.receipt-total-box strong {
  font-size: 20px;
  font-weight: 800;
  color: #0f172a;
}

.receipt-note {
  font-size: 11px;
  color: #64748b;
  font-style: italic;
}

.receipt-footer {
  border-top: 1px solid #e2e8f0;
  margin-top: 16px;
  padding-top: 10px;
  text-align: center;
}

.receipt-footer p {
  font-size: 10px;
  color: #94a3b8;
  margin: 0;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .stats-overview { grid-template-columns: repeat(2, 1fr); }
  .middle-grid { grid-template-columns: 1fr; }
  .export-format-grid { grid-template-columns: 1fr; }
}

@media (max-width: 600px) {
  .view-header { flex-direction: column; align-items: flex-start; }
  .stats-overview { grid-template-columns: 1fr; }
  .toolbar-panel { flex-direction: column; align-items: stretch; }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

