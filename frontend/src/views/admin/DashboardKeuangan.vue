<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import financeService from '../../services/financeService';

const emit = defineEmits(['navigate']);

// Notification Toast
const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 4500);
};

// Mode & Periode Filter (Bulanan vs Tahunan - Tersambung ke Database MongoDB)
const nowDate = new Date();
const defaultMonthStr = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`;
const currentYearNum = nowDate.getFullYear();

const reportMode = ref('month'); // 'month' | 'year'
const selectedMonth = ref(defaultMonthStr); // YYYY-MM
const selectedYear = ref(currentYearNum);
const availableYears = computed(() => {
  const list = [];
  for (let y = currentYearNum - 2; y <= currentYearNum + 2; y++) {
    list.push(y);
  }
  return list;
});

const selectedCategory = ref('semua'); // 'semua' | 'dekor' | 'catering' | 'wedding'
const selectedType = ref('all'); // 'all' | 'dp' | 'pelunasan'
const searchQuery = ref('');
const eventSearchQuery = ref('');
const activeTabSection = ref('events'); // 'events' | 'transactions'
const isLoading = ref(false);

// Data Ledger Keuangan dari Database MongoDB
const periodMeta = ref({
  mode: 'month',
  month: defaultMonthStr,
  year: currentYearNum,
  label: defaultMonthStr,
  isClosed: false,
});

const ledgerSummary = ref({
  grossRevenue: 0,
  cashReceived: 0,
  remainingReceivable: 0,
  dpReceived: 0,
  settlementReceived: 0,
  dpCount: 0,
  lunasCount: 0,
  totalEvents: 0,
  completedEventCount: 0,
  totalExpense: 0,
  recordedExpenseCount: 0,
  unrecordedExpenseCount: 0,
  netProfitAvailable: false,
  netProfit: null,
  closedMonthsCount: 0,
  totalMonthsWithEvents: 0,
  byCategory: {
    dekor: { gross: 0, received: 0, receivable: 0, expense: 0, count: 0 },
    catering: { gross: 0, received: 0, receivable: 0, expense: 0, count: 0 },
    wedding: { gross: 0, received: 0, receivable: 0, expense: 0, count: 0 },
  },
});

const eventsLedger = ref([]);
const monthlyClosings = ref([]);
const closingRecord = ref(null);
const ledgerChart = ref([]);
const transactions = ref([]);

// Format Rupiah Helper
const formatRupiah = (val) => {
  if (val === null || val === undefined || val === '') return 'Rp 0';
  const num = Number(val) || 0;
  const prefix = num < 0 ? '-Rp ' : 'Rp ';
  return prefix + Math.abs(num).toLocaleString('id-ID');
};

const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const d = parseInt(parts[2], 10);
    const m = months[parseInt(parts[1], 10) - 1];
    const y = parts[0];
    return `${d} ${m} ${y}`;
  }
  return dateStr;
};

// Filtered Events (berdasarkan kategori & pencarian)
const filteredEvents = computed(() => {
  return eventsLedger.value.filter((ev) => {
    if (selectedCategory.value !== 'semua' && ev.category !== selectedCategory.value) return false;
    if (eventSearchQuery.value.trim()) {
      const q = eventSearchQuery.value.toLowerCase().trim();
      const matchNum = (ev.bookingNumber || '').toLowerCase().includes(q);
      const matchName = (ev.eventName || '').toLowerCase().includes(q);
      const matchCust = (ev.customerName || '').toLowerCase().includes(q);
      const matchPkg = (ev.packageName || '').toLowerCase().includes(q);
      if (!matchNum && !matchName && !matchCust && !matchPkg) return false;
    }
    return true;
  });
});

// Filtered Transactions
const filteredTransactions = computed(() => {
  return transactions.value.filter((t) => {
    if (selectedCategory.value !== 'semua' && t.category !== selectedCategory.value) return false;
    if (selectedType.value !== 'all' && t.type !== selectedType.value) return false;
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim();
      const matchId = (t.id || '').toLowerCase().includes(q) || (t.bookingId || '').toLowerCase().includes(q);
      const matchCustomer = (t.customerName || '').toLowerCase().includes(q) || (t.customerPhone || '').includes(q);
      const matchPackage = (t.packageName || '').toLowerCase().includes(q) || (t.method || '').toLowerCase().includes(q);
      if (!matchId && !matchCustomer && !matchPackage) return false;
    }
    return true;
  });
});

// Ringkasan Keuangan Terkomputasi (mengikuti data database pada bulan / tahun terpilih)
const financialStats = computed(() => {
  const s = ledgerSummary.value;
  const gross = s.grossRevenue || 0;
  const byCat = s.byCategory || {};
  const weddingGross = byCat.wedding?.gross || 0;
  const cateringGross = byCat.catering?.gross || 0;
  const dekorGross = byCat.dekor?.gross || 0;

  return {
    grossRevenue: gross,
    totalIncome: s.cashReceived || 0,
    outstandingReceivable: s.remainingReceivable || 0,
    totalDp: s.dpReceived || 0,
    dpCount: s.dpCount || 0,
    totalSettlement: s.settlementReceived || 0,
    settlementCount: s.lunasCount || 0,
    totalExpense: s.totalExpense || 0,
    recordedExpenseCount: s.recordedExpenseCount || 0,
    unrecordedExpenseCount: s.unrecordedExpenseCount || 0,
    totalEvents: s.totalEvents || 0,
    netProfitAvailable: Boolean(s.netProfitAvailable),
    netProfit: s.netProfit,
    closedMonthsCount: s.closedMonthsCount || 0,
    totalMonthsWithEvents: s.totalMonthsWithEvents || 0,
    dekorIncome: dekorGross,
    dekorPercent: gross > 0 ? Math.round((dekorGross / gross) * 100) : 0,
    cateringIncome: cateringGross,
    cateringPercent: gross > 0 ? Math.round((cateringGross / gross) * 100) : 0,
    weddingIncome: weddingGross,
    weddingPercent: gross > 0 ? Math.round((weddingGross / gross) * 100) : 0,
  };
});

// ==================== CHART DATA (DIAGRAM BATANG MUDAH DIBACA) ====================
const formatShortRupiah = (val) => {
  const n = Number(val || 0);
  if (n <= 0) return 'Rp 0';
  if (n >= 1000000000) return `Rp ${(n / 1000000000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} M`;
  if (n >= 1000000) return `Rp ${(n / 1000000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} jt`;
  if (n >= 1000) return `Rp ${Math.round(n / 1000)} rb`;
  return `Rp ${n.toLocaleString('id-ID')}`;
};

const chartDays = computed(() => {
  const raw = ledgerChart.value || [];
  if (!raw.length) return [];
  const maxVal = Math.max(
    ...raw.map((item) => Math.max(Number(item.gross || 0), Number(item.cashReceived || 0))),
    1
  );
  return raw.map((item) => {
    const gross = Number(item.gross || 0);
    const cashReceived = Number(item.cashReceived || 0);
    return {
      day: item.label || '-',
      fullLabel: item.fullLabel || item.label || '-',
      gross,
      cashReceived,
      grossShort: gross > 0 ? formatShortRupiah(gross) : '0',
      cashShort: cashReceived > 0 ? formatShortRupiah(cashReceived) : '0',
      grossPct: gross > 0 ? Math.max(8, Math.round((gross / maxVal) * 100)) : 0,
      cashPct: cashReceived > 0 ? Math.max(8, Math.round((cashReceived / maxVal) * 100)) : 0,
    };
  });
});

const chartMaxNominal = computed(() => {
  const raw = ledgerChart.value || [];
  return Math.max(
    ...raw.map((item) => Math.max(Number(item.gross || 0), Number(item.cashReceived || 0))),
    1000000
  );
});

const hoveredPoint = ref(null);

const activeChartSummary = computed(() => {
  if (hoveredPoint.value) return hoveredPoint.value;
  const list = chartDays.value;
  if (!list.length) return null;
  return list.reduce((best, cur) => (cur.gross > best.gross ? cur : best), list[0]);
});

// ==================== MODAL INPUT PENGELUARAN HARI-H PER EVENT ====================
const isExpenseModalOpen = ref(false);
const activeExpenseEvent = ref(null);
const expenseForm = ref({
  amount: '',
  note: '',
});
const savingExpense = ref(false);

const openExpenseModal = (ev) => {
  activeExpenseEvent.value = ev;
  expenseForm.value = {
    amount: ev.eventExpense !== null && ev.eventExpense !== undefined ? ev.eventExpense : '',
    note: ev.expenseNote || '',
  };
  isExpenseModalOpen.value = true;
};

const saveEventExpense = async () => {
  if (!activeExpenseEvent.value) return;
  const numVal = Number(expenseForm.value.amount);
  if (expenseForm.value.amount === '' || isNaN(numVal) || numVal < 0) {
    showToast('Masukkan nominal pengeluaran yang valid (minimal Rp 0).', 'error');
    return;
  }

  savingExpense.value = true;
  try {
    await financeService.recordEventExpense(activeExpenseEvent.value.bookingId, {
      eventExpense: Math.round(numVal),
      expenseNote: (expenseForm.value.note || '').trim(),
    });
    showToast(`Pengeluaran hari-H untuk "${activeExpenseEvent.value.eventName}" berhasil disimpan!`);
    isExpenseModalOpen.value = false;
    await fetchFinanceData();
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menyimpan pengeluaran event.', 'error');
  } finally {
    savingExpense.value = false;
  }
};

// ==================== MODAL TUTUP BUKU BULANAN ====================
const isCloseBookModalOpen = ref(false);
const closeBookNotes = ref('');
const closingBookSubmitting = ref(false);

const openCloseBookModal = () => {
  closeBookNotes.value = closingRecord.value?.notes || '';
  isCloseBookModalOpen.value = true;
};

const submitCloseMonthlyBook = async (force = false) => {
  closingBookSubmitting.value = true;
  try {
    await financeService.closeMonthlyBook({
      month: periodMeta.value.month || selectedMonth.value,
      notes: closeBookNotes.value.trim(),
      force,
    });
    showToast(`Tutup buku bulan ${periodMeta.value.label} berhasil! Profit bersih bulan ini resmi dihitung.`);
    isCloseBookModalOpen.value = false;
    await fetchFinanceData();
  } catch (err) {
    const msg = err?.response?.data?.message || 'Gagal melakukan tutup buku.';
    showToast(msg, 'error');
  } finally {
    closingBookSubmitting.value = false;
  }
};

const handleReopenBook = async () => {
  try {
    await financeService.reopenMonthlyBook({
      month: periodMeta.value.month || selectedMonth.value,
    });
    showToast(`Buku bulan ${periodMeta.value.label} dibuka kembali untuk revisi pengeluaran.`);
    await fetchFinanceData();
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal membuka kembali tutup buku.', 'error');
  }
};

const jumpToMonthDetail = (monthStr) => {
  reportMode.value = 'month';
  selectedMonth.value = monthStr;
};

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
  includeDetails: true,
});

const openExportModal = () => {
  isExportModalOpen.value = true;
};

// Ekspor ke Excel (.CSV) Langsung di Browser berdasarkan Event & Ringkasan Periode
const exportToExcelCSV = () => {
  const headers = [
    'No Booking',
    'Tanggal Acara',
    'Nama Event',
    'Pelanggan',
    'Kategori',
    'Paket',
    'Status Bayar',
    'Uang Kotor (Rp)',
    'Sudah Masuk (Rp)',
    'Akan Masuk (Rp)',
    'Pengeluaran Hari-H (Rp)',
    'Profit Bersih Event (Rp)',
    'Catatan Pengeluaran',
  ];
  const rows = filteredEvents.value.map((ev) => [
    `"${ev.bookingNumber}"`,
    `"${ev.eventDate}"`,
    `"${ev.eventName}"`,
    `"${ev.customerName}"`,
    `"${ev.category.toUpperCase()}"`,
    `"${ev.packageName}"`,
    `"${ev.paymentStatus}"`,
    ev.grossAmount,
    ev.paidAmount,
    ev.remainingAmount,
    ev.eventExpense !== null ? ev.eventExpense : '',
    ev.netProfit !== null ? ev.netProfit : '',
    `"${(ev.expenseNote || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Laporan_Keuangan_Kalila_${periodMeta.value.label.replace(/\s+/g, '_')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast('File laporan Excel (CSV) berhasil diunduh!');
  isExportModalOpen.value = false;
};

const exportToPDF = () => {
  isExportModalOpen.value = false;
  setTimeout(() => {
    window.print();
  }, 300);
};

const processExport = async () => {
  if (exportOptions.value.format === 'excel') {
    exportToExcelCSV();
  } else {
    exportToPDF();
  }
};

// Fetch data keuangan lengkap dari Database MongoDB
const fetchFinanceData = async () => {
  isLoading.value = true;
  try {
    const params =
      reportMode.value === 'year'
        ? { mode: 'year', year: selectedYear.value }
        : { mode: 'month', month: selectedMonth.value };

    const res = await financeService.getLedger(params);
    if (res?.success && res?.data) {
      const d = res.data;
      periodMeta.value = d.period || periodMeta.value;
      ledgerSummary.value = d.summary || ledgerSummary.value;
      eventsLedger.value = Array.isArray(d.events) ? d.events : [];
      monthlyClosings.value = Array.isArray(d.monthlyClosings) ? d.monthlyClosings : [];
      closingRecord.value = d.closing || null;
      ledgerChart.value = Array.isArray(d.chart) ? d.chart : [];
      transactions.value = Array.isArray(d.transactions) ? d.transactions : [];
    }
  } catch (err) {
    console.error('[DashboardKeuangan] Gagal memuat buku besar dari database:', err);
    showToast(err?.response?.data?.message || 'Gagal memuat laporan keuangan dari database.', 'error');
  } finally {
    isLoading.value = false;
  }
};

watch([reportMode, selectedMonth, selectedYear], () => {
  fetchFinanceData();
});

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
        <span class="eyebrow">LAPORAN KEUANGAN &amp; LABA BERSIH • DATABASE LIVE</span>
        <h2>Dashboard <span>Keuangan &amp; Tutup Buku</span></h2>
        <p>
          Periode Aktif: <strong>{{ periodMeta.label }}</strong> — Menampilkan uang masuk, proyeksi uang kotor jika semua dilunasi,
          pengeluaran hari-H per event, serta laba bersih per tutup buku bulanan.
        </p>
      </div>

      <div class="header-actions">
        <!-- TOGGLE BULANAN / TAHUNAN -->
        <div class="mode-toggle-group">
          <button
            type="button"
            class="mode-btn"
            :class="{ active: reportMode === 'month' }"
            @click="reportMode = 'month'"
          >
            📅 Bulanan
          </button>
          <button
            type="button"
            class="mode-btn"
            :class="{ active: reportMode === 'year' }"
            @click="reportMode = 'year'"
          >
            📆 Tahunan
          </button>
        </div>

        <!-- PILIH BULAN ATAU TAHUN -->
        <div v-if="reportMode === 'month'" class="period-select-wrap">
          <input v-model="selectedMonth" type="month" class="select-period" />
        </div>
        <div v-else class="period-select-wrap">
          <select v-model.number="selectedYear" class="select-period">
            <option v-for="y in availableYears" :key="y" :value="y">Tahun {{ y }}</option>
          </select>
        </div>

        <!-- TOMBOL TUTUP BUKU BULANAN -->
        <template v-if="reportMode === 'month'">
          <button
            v-if="!periodMeta.isClosed"
            type="button"
            class="btn-close-book"
            @click="openCloseBookModal"
          >
            🔒 Tutup Buku
          </button>
          <button
            v-else
            type="button"
            class="btn-reopen-book"
            title="Buku bulan ini sudah ditutup. Klik jika perlu membuka kembali untuk revisi."
            @click="handleReopenBook"
          >
            🔓 Buka Buku
          </button>
        </template>

        <button class="btn-primary" @click="openExportModal">
          <span class="btn-icon">📥</span> Ekspor Laporan
        </button>
      </div>
    </div>

    <!-- STATS OVERVIEW CARDS (5 METRIK KEUANGAN LENGKAP) -->
    <div class="stats-overview stats-overview-5">
      <!-- 1. UANG MASUK RIIL -->
      <div class="stat-pill">
        <div class="pill-icon blue">🪙</div>
        <div class="pill-info">
          <span class="pill-label">Uang Masuk (Sudah Diterima)</span>
          <strong class="pill-value text-blue">{{ formatRupiah(financialStats.totalIncome) }}</strong>
          <small class="pill-sub">
            DP: {{ formatRupiah(financialStats.totalDp) }} • Lunas: {{ formatRupiah(financialStats.totalSettlement) }}
          </small>
        </div>
      </div>

      <!-- 2. AKAN MASUK (SISA TAGIHAN JIKA DILUNASI SEMUA) -->
      <div class="stat-pill">
        <div class="pill-icon red">⏳</div>
        <div class="pill-info">
          <span class="pill-label">Akan Masuk (Jika Dilunasi Semua)</span>
          <strong class="pill-value text-amber">{{ formatRupiah(financialStats.outstandingReceivable) }}</strong>
          <small class="pill-sub">Sisa tagihan dari {{ financialStats.totalEvents }} event</small>
        </div>
      </div>

      <!-- 3. TOTAL UANG KOTOR (MASUK + AKAN MASUK) -->
      <div class="stat-pill highlight-gold">
        <div class="pill-icon gold">◈</div>
        <div class="pill-info">
          <span class="pill-label">Total Uang Kotor ({{ periodMeta.label }})</span>
          <strong class="pill-value text-gold">{{ formatRupiah(financialStats.grossRevenue) }}</strong>
          <small class="pill-sub">Total nilai jika seluruh pesanan dilunasi</small>
        </div>
      </div>

      <!-- 4. TOTAL PENGELUARAN EVENT (UANG KELUAR HARI-H) -->
      <div class="stat-pill">
        <div class="pill-icon expense">🧾</div>
        <div class="pill-info">
          <span class="pill-label">Pengeluaran Hari-H (Uang Keluar)</span>
          <strong class="pill-value text-rose">{{ formatRupiah(financialStats.totalExpense) }}</strong>
          <small class="pill-sub">
            {{ financialStats.recordedExpenseCount }}/{{ financialStats.totalEvents }} event sudah input pengeluaran
          </small>
        </div>
      </div>

      <!-- 5. UANG BERSIH / PROFIT BERSIH (TAMPIL SAAT TUTUP BUKU AKHIR BULAN) -->
      <div class="stat-pill" :class="financialStats.netProfitAvailable ? 'highlight-green' : 'highlight-pending'">
        <div class="pill-icon green">{{ financialStats.netProfitAvailable ? '✓' : '🔒' }}</div>
        <div class="pill-info">
          <span class="pill-label">Uang Bersih / Profit Bersih</span>
          <template v-if="financialStats.netProfitAvailable">
            <strong class="pill-value text-green">{{ formatRupiah(financialStats.netProfit) }}</strong>
            <small class="pill-sub">
              {{
                reportMode === 'month'
                  ? 'Resmi tutup buku (Uang Kotor - Uang Keluar)'
                  : `Akumulasi ${financialStats.closedMonthsCount}/${financialStats.totalMonthsWithEvents} bulan tutup buku`
              }}
            </small>
          </template>
          <template v-else>
            <strong class="pill-value text-muted-status">Menunggu Tutup Buku</strong>
            <small class="pill-sub">
              {{
                reportMode === 'month'
                  ? 'Input pengeluaran tiap event lalu klik Tutup Buku di akhir bulan'
                  : 'Belum ada bulan yang ditutup buku di tahun ini'
              }}
            </small>
          </template>
        </div>
      </div>
    </div>

    <!-- BANNER STATUS TUTUP BUKU (KHUSUS MODE BULANAN) -->
    <div v-if="reportMode === 'month'" class="closing-status-banner" :class="{ closed: periodMeta.isClosed }">
      <div class="closing-banner-left">
        <span class="closing-banner-icon">{{ periodMeta.isClosed ? '✅' : '📋' }}</span>
        <div>
          <strong v-if="periodMeta.isClosed">
            Buku Bulan {{ periodMeta.label }} Sudah Ditutup — Profit Bersih Resmi: {{ formatRupiah(financialStats.netProfit) }}
          </strong>
          <strong v-else>
            Bulan {{ periodMeta.label }} Masih Terbuka — Uang Bersih Bulanan Dihitung Setelah Tutup Buku Akhir Bulan
          </strong>
          <small>
            {{
              periodMeta.isClosed
                ? `Total Uang Kotor ${formatRupiah(financialStats.grossRevenue)} dikurangi Total Pengeluaran ${formatRupiah(financialStats.totalExpense)}.`
                : `Sudah ${financialStats.recordedExpenseCount} dari ${financialStats.totalEvents} event yang diinput pengeluaran hari-H nya (${financialStats.unrecordedExpenseCount} belum diinput).`
            }}
          </small>
        </div>
      </div>
      <div>
        <button v-if="!periodMeta.isClosed" type="button" class="btn-close-book-sm" @click="openCloseBookModal">
          🔒 Tutup Buku Akhir Bulan
        </button>
      </div>
    </div>

    <!-- GRID TENGAH: CHART TREN & PROPORSI KATEGORI -->
    <section class="middle-grid">
      <!-- CHART PEMASUKAN (DIAGRAM BATANG BERDAMPINGAN MUDAH DIBACA) -->
      <article class="panel chart-panel">
        <div class="panel-heading">
          <div>
            <span class="section-eyebrow">TREN KEUANGAN ({{ (periodMeta.label || '').toUpperCase() }})</span>
            <h3>{{ reportMode === 'year' ? 'Grafik Uang Kotor & Uang Masuk per Bulan' : 'Grafik Uang Kotor & Uang Masuk per Minggu' }}</h3>
          </div>
          <div class="chart-legend-top" style="display: flex; gap: 14px; flex-wrap: wrap;">
            <span class="legend-item"><i class="dot indigo"></i> Uang Kotor (Total Order)</span>
            <span class="legend-item"><i class="dot emerald"></i> Uang Masuk (Sudah Dibayar)</span>
          </div>
        </div>

        <div class="fin-bar-chart-wrap">
          <div class="fin-bar-body">
            <!-- Sumbu Y Kiri -->
            <div class="fin-y-axis">
              <span>{{ formatShortRupiah(chartMaxNominal) }}</span>
              <span>{{ formatShortRupiah(chartMaxNominal / 2) }}</span>
              <span>Rp 0</span>
            </div>

            <!-- Area Batang -->
            <div class="fin-bars-area">
              <div class="fin-grid-lines">
                <div class="grid-line"></div>
                <div class="grid-line"></div>
                <div class="grid-line solid"></div>
              </div>

              <div class="fin-bars-row">
                <div
                  v-for="item in chartDays"
                  :key="item.day"
                  class="fin-bar-group"
                  @mouseenter="hoveredPoint = item"
                  @mouseleave="hoveredPoint = null"
                >
                  <span class="fin-bar-top-val" :class="{ zero: item.gross === 0 }">
                    {{ item.gross > 0 ? item.grossShort : 'Rp 0' }}
                  </span>
                  <div class="fin-bar-pair">
                    <div
                      class="fin-bar gross"
                      :class="{ empty: item.gross === 0 }"
                      :style="{ height: item.gross > 0 ? item.grossPct + '%' : '4px' }"
                      :title="`Uang Kotor: ${formatRupiah(item.gross)}`"
                    ></div>
                    <div
                      class="fin-bar cash"
                      :class="{ empty: item.cashReceived === 0 }"
                      :style="{ height: item.cashReceived > 0 ? item.cashPct + '%' : '4px' }"
                      :title="`Uang Masuk: ${formatRupiah(item.cashReceived)}`"
                    ></div>
                  </div>
                  <span class="fin-bar-xlabel">{{ item.day }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Ringkasan Detail Angka Jelas di Bawah Grafik -->
          <div v-if="activeChartSummary" class="fin-chart-summary-bar">
            <span class="fin-sum-period">📅 {{ activeChartSummary.fullLabel }}:</span>
            <span class="fin-sum-item indigo">
              Uang Kotor: <strong>{{ formatRupiah(activeChartSummary.gross) }}</strong>
            </span>
            <span class="fin-sum-item emerald">
              Uang Masuk: <strong>{{ formatRupiah(activeChartSummary.cashReceived) }}</strong>
            </span>
            <span class="fin-sum-item muted">
              Belum Masuk: <strong>{{ formatRupiah(Math.max(0, activeChartSummary.gross - activeChartSummary.cashReceived)) }}</strong>
            </span>
          </div>
        </div>
      </article>

      <!-- PROPORSI PER KATEGORI -->
      <article class="panel breakdown-panel">
        <div class="panel-heading">
          <div>
            <span class="section-eyebrow">BY SERVICE CATEGORY</span>
            <h3>Komposisi Uang Kotor per Layanan</h3>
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
              <span>🍽️ Catering (Prasmanan &amp; Stall)</span>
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
            Komposisi dihitung dari total nilai kotor pesanan (jika semua dilunasi) pada periode <strong>{{ periodMeta.label }}</strong>.
          </p>
        </div>
      </article>
    </section>

    <!-- REKAP BULANAN DALAM SATU TAHUN (KHUSUS MODE TAHUNAN) -->
    <div v-if="reportMode === 'year'" class="panel table-panel annual-recap-panel">
      <div class="panel-heading-bar">
        <div>
          <span class="section-eyebrow">REKAPITULASI BULANAN TAHUN {{ selectedYear }}</span>
          <h3>Ringkasan Uang Kotor, Pengeluaran &amp; Profit Bersih per Bulan</h3>
        </div>
      </div>

      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Bulan</th>
              <th>Jumlah Event</th>
              <th>Uang Kotor</th>
              <th>Uang Masuk</th>
              <th>Akan Masuk</th>
              <th>Uang Keluar (Hari-H)</th>
              <th>Status Buku</th>
              <th>Uang Bersih (Profit)</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in monthlyClosings" :key="m.month">
              <td><strong>{{ m.label }}</strong></td>
              <td>{{ m.eventCount }} Event ({{ m.recordedExpenseCount }} input keluar)</td>
              <td><strong class="text-gold">{{ formatRupiah(m.grossRevenue) }}</strong></td>
              <td class="text-blue">{{ formatRupiah(m.cashReceived) }}</td>
              <td class="text-amber">{{ formatRupiah(m.remainingReceivable) }}</td>
              <td class="text-rose">{{ formatRupiah(m.totalExpense) }}</td>
              <td>
                <span class="type-badge" :class="m.isClosed ? 'pelunasan' : 'dp'">
                  {{ m.isClosed ? '✓ Tutup Buku' : '⏳ Belum Tutup' }}
                </span>
              </td>
              <td>
                <strong v-if="m.isClosed" class="text-green">{{ formatRupiah(m.netProfit) }}</strong>
                <small v-else class="text-muted">Menunggu tutup buku</small>
              </td>
              <td class="text-right">
                <button class="btn-receipt" @click="jumpToMonthDetail(m.month)">
                  Buka Bulan ➔
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TOOLBAR TABEL EVENT & TRANSAKSI -->
    <div class="toolbar-panel">
      <div class="category-tabs">
        <button
          class="tab-btn"
          :class="{ active: activeTabSection === 'events' }"
          @click="activeTabSection = 'events'"
        >
          🧾 Daftar Event &amp; Pengeluaran Hari-H ({{ filteredEvents.length }})
        </button>
        <button
          class="tab-btn"
          :class="{ active: activeTabSection === 'transactions' }"
          @click="activeTabSection = 'transactions'"
        >
          💳 Riwayat Pembayaran Masuk ({{ filteredTransactions.length }})
        </button>
      </div>

      <div class="filter-controls">
        <select v-model="selectedCategory" class="select-dropdown">
          <option value="semua">Semua Kategori</option>
          <option value="dekor">🌸 Dekor</option>
          <option value="catering">🍽️ Catering</option>
          <option value="wedding">💍 Wedding</option>
        </select>

        <div v-if="activeTabSection === 'events'" class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input v-model="eventSearchQuery" type="text" placeholder="Cari event, pelanggan, paket..." />
          <button v-if="eventSearchQuery" class="clear-search" @click="eventSearchQuery = ''">×</button>
        </div>

        <template v-else>
          <div class="search-input-wrap">
            <span class="search-icon">🔍</span>
            <input v-model="searchQuery" type="text" placeholder="Cari bukti, pelanggan, booking..." />
            <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">×</button>
          </div>

          <select v-model="selectedType" class="select-dropdown">
            <option value="all">Semua Jenis Pembayaran</option>
            <option value="dp">Hanya DP (Rp 1 Jt)</option>
            <option value="pelunasan">Hanya Pelunasan</option>
          </select>
        </template>
      </div>
    </div>

    <!-- TABEL 1: DAFTAR EVENT, UANG KOTOR, & INPUT PENGELUARAN HARI-H -->
    <div v-if="activeTabSection === 'events'" class="panel table-panel">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Tanggal Acara</th>
              <th>Event &amp; Pelanggan</th>
              <th>Paket &amp; Kategori</th>
              <th>Uang Kotor</th>
              <th>Sudah Masuk</th>
              <th>Akan Masuk</th>
              <th>Pengeluaran Hari-H</th>
              <th>Profit Bersih Event</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredEvents.length === 0">
              <td colspan="9" style="text-align: center; padding: 48px 16px; color: #8F887B;">
                Belum ada data event untuk periode {{ periodMeta.label }}.
              </td>
            </tr>
            <tr v-for="ev in filteredEvents" :key="ev.bookingId">
              <td>
                <div class="time-info">
                  <strong>📅 {{ formatDateIndo(ev.eventDate) }}</strong>
                  <small>{{ ev.bookingNumber }}</small>
                </div>
              </td>
              <td>
                <div class="customer-info">
                  <strong>{{ ev.eventName }}</strong>
                  <small>{{ ev.customerName }} ({{ ev.customerPhone }})</small>
                </div>
              </td>
              <td>
                <div class="pkg-info">
                  <span>{{ ev.packageName }}</span>
                  <span class="cat-pill" :class="ev.category">{{ (ev.category || 'layanan').toUpperCase() }}</span>
                </div>
              </td>
              <td>
                <strong class="text-gold">{{ formatRupiah(ev.grossAmount) }}</strong>
              </td>
              <td>
                <span class="text-blue">{{ formatRupiah(ev.paidAmount) }}</span>
              </td>
              <td>
                <span :class="ev.remainingAmount > 0 ? 'text-amber' : 'text-green'">
                  {{ ev.remainingAmount > 0 ? formatRupiah(ev.remainingAmount) : '✓ Lunas' }}
                </span>
              </td>
              <td>
                <div v-if="ev.eventExpense !== null">
                  <strong class="text-rose">{{ formatRupiah(ev.eventExpense) }}</strong>
                  <small v-if="ev.expenseNote" style="display: block; color: #64748b; max-width: 180px;">
                    {{ ev.expenseNote }}
                  </small>
                </div>
                <span v-else class="badge-expense-missing">Belum Diinput</span>
              </td>
              <td>
                <strong v-if="ev.netProfit !== null" :class="ev.netProfit >= 0 ? 'text-green' : 'text-rose'">
                  {{ formatRupiah(ev.netProfit) }}
                </strong>
                <small v-else class="text-muted">Menunggu input keluar</small>
              </td>
              <td class="text-right">
                <button class="btn-expense-edit" @click="openExpenseModal(ev)">
                  {{ ev.eventExpense !== null ? '✏️ Edit Keluar' : '📝 Input Keluar' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TABEL 2: DATA PEMBAYARAN MASUK (PRD 5.2) -->
    <div v-else class="panel table-panel">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID Transaksi</th>
              <th>No. Pesanan</th>
              <th>Pelanggan</th>
              <th>Paket &amp; Kategori</th>
              <th>Jenis Pembayaran</th>
              <th>Nominal</th>
              <th>Metode &amp; Saluran</th>
              <th>Tanggal &amp; Waktu</th>
              <th class="text-right">Kwitansi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="filteredTransactions.length === 0">
              <td colspan="9" style="text-align: center; padding: 48px 16px; color: #8F887B;">
                Belum ada transaksi pembayaran yang tercatat pada periode {{ periodMeta.label }}.
              </td>
            </tr>
            <tr v-for="t in filteredTransactions" :key="t.id">
              <td><span class="trx-id">{{ String(t.id || '').slice(-8).toUpperCase() }}</span></td>
              <td><span class="booking-link">{{ t.bookingId }}</span></td>
              <td>
                <div class="customer-info">
                  <strong>{{ t.customerName }}</strong>
                  <small>{{ t.customerPhone }}</small>
                </div>
              </td>
              <td>
                <div class="pkg-info">
                  <span>{{ t.packageName }}</span>
                  <span class="cat-pill" :class="t.category">{{ (t.category || 'layanan').toUpperCase() }}</span>
                </div>
              </td>
              <td>
                <span class="type-badge" :class="t.type">
                  {{ t.type === 'dp' ? '🪙 DP (Rp 1 Jt)' : '✓ Pelunasan (Admin)' }}
                </span>
              </td>
              <td>
                <strong class="nominal-text" :class="t.type === 'pelunasan' ? 'text-green' : 'text-gold'">
                  {{ formatRupiah(t.amount) }}
                </strong>
              </td>
              <td>
                <div class="method-info">
                  <strong>{{ t.method }}</strong>
                  <small class="channel-tag" :class="t.channel === 'Payment Gateway' ? 'auto' : 'manual'">
                    {{ t.channel }}
                  </small>
                </div>
              </td>
              <td>
                <div class="time-info">
                  <span>{{ formatDateIndo(t.date) }}</span>
                  <small>{{ t.time }}</small>
                </div>
              </td>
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

    <!-- ==================== MODAL INPUT PENGELUARAN HARI-H PER EVENT ==================== -->
    <div v-if="isExpenseModalOpen && activeExpenseEvent" class="modal-backdrop" @click.self="isExpenseModalOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">PENGELUARAN OPERASIONAL HARI-H</span>
            <h3 class="modal-title">Input Uang Keluar Event</h3>
            <small style="color: #64748b;">
              {{ activeExpenseEvent.bookingNumber }} • {{ activeExpenseEvent.eventName }} ({{ formatDateIndo(activeExpenseEvent.eventDate) }})
            </small>
          </div>
          <button class="modal-close" @click="isExpenseModalOpen = false">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="saveEventExpense">
          <div class="export-summary-box" style="margin-bottom: 14px;">
            <div class="summary-line">
              <span>Nilai Event (Uang Kotor):</span>
              <strong class="text-gold">{{ formatRupiah(activeExpenseEvent.grossAmount) }}</strong>
            </div>
            <div class="summary-line">
              <span>Sudah Masuk:</span>
              <strong class="text-blue">{{ formatRupiah(activeExpenseEvent.paidAmount) }}</strong>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Jumlah Uang Keluar / Modal Event (Rp) <span class="req">*</span></label>
            <input
              v-model.number="expenseForm.amount"
              type="number"
              min="0"
              class="form-control"
              placeholder="Contoh: 4500000"
              required
            />
            <small v-if="expenseForm.amount !== '' && !isNaN(Number(expenseForm.amount))" style="color: #059669; font-weight: 700;">
              Estimasi Profit Bersih Event: {{ formatRupiah(activeExpenseEvent.grossAmount - Number(expenseForm.amount || 0)) }}
            </small>
          </div>

          <div class="form-group">
            <label class="form-label">Rincian / Catatan Pengeluaran (Opsional)</label>
            <textarea
              v-model="expenseForm.note"
              rows="3"
              class="form-control"
              placeholder="Contoh: Belanja bunga segar Rp 1.5jt, honor tim kru 6 orang Rp 1.8jt, transport & sewa tenda Rp 1.2jt"
            ></textarea>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-cancel" @click="isExpenseModalOpen = false">Batal</button>
            <button type="submit" class="btn-primary" :disabled="savingExpense">
              {{ savingExpense ? 'Menyimpan...' : '✓ Simpan Pengeluaran Event' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL TUTUP BUKU AKHIR BULAN ==================== -->
    <div v-if="isCloseBookModalOpen" class="modal-backdrop" @click.self="isCloseBookModalOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">TUTUP BUKU AKHIR BULAN</span>
            <h3 class="modal-title">Konfirmasi Tutup Buku {{ periodMeta.label }}</h3>
          </div>
          <button class="modal-close" @click="isCloseBookModalOpen = false">✕</button>
        </div>

        <div class="modal-body">
          <div v-if="financialStats.unrecordedExpenseCount > 0" class="warning-alert-box">
            <span>⚠️</span>
            <p>
              Masih ada <strong>{{ financialStats.unrecordedExpenseCount }} event</strong> pada bulan {{ periodMeta.label }} yang belum diisi jumlah pengeluaran hari-H nya.
              Disarankan melengkapi pengeluaran semua event terlebih dahulu agar Uang Bersih akurat.
            </p>
          </div>

          <div class="export-summary-box">
            <div class="summary-line">
              <span>Total Uang Kotor ({{ financialStats.totalEvents }} Event):</span>
              <strong class="text-gold">{{ formatRupiah(financialStats.grossRevenue) }}</strong>
            </div>
            <div class="summary-line">
              <span>Uang Masuk Riil Saat Ini:</span>
              <strong class="text-blue">{{ formatRupiah(financialStats.cashReceived) }}</strong>
            </div>
            <div class="summary-line">
              <span>Total Uang Keluar (Pengeluaran Hari-H):</span>
              <strong class="text-rose">- {{ formatRupiah(financialStats.totalExpense) }}</strong>
            </div>
            <div class="summary-line" style="border-top: 1px dashed #cbd5e1; padding-top: 8px; margin-top: 6px;">
              <span><strong>Profit Bersih Bulan {{ periodMeta.label }}:</strong></span>
              <strong class="text-green" style="font-size: 16px;">
                {{ formatRupiah(financialStats.grossRevenue - financialStats.totalExpense) }}
              </strong>
            </div>
          </div>

          <div class="form-group" style="margin-top: 12px;">
            <label class="form-label">Catatan Tutup Buku (Opsional)</label>
            <textarea
              v-model="closeBookNotes"
              rows="2"
              class="form-control"
              placeholder="Contoh: Tutup buku akhir bulan sudah diverifikasi bersama tim operasional."
            ></textarea>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn-cancel" @click="isCloseBookModalOpen = false">Batal</button>
          <button
            v-if="financialStats.unrecordedExpenseCount === 0"
            type="button"
            class="btn-primary"
            :disabled="closingBookSubmitting"
            @click="submitCloseMonthlyBook(false)"
          >
            {{ closingBookSubmitting ? 'Memproses...' : '🔒 Konfirmasi Tutup Buku' }}
          </button>
          <button
            v-else
            type="button"
            class="btn-close-book"
            :disabled="closingBookSubmitting"
            @click="submitCloseMonthlyBook(true)"
          >
            {{ closingBookSubmitting ? 'Memproses...' : '🔒 Tetap Tutup Buku Sekarang' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL EKSPOR LAPORAN KEUANGAN (PRD 5.2) ==================== -->
    <div v-if="isExportModalOpen" class="modal-backdrop" @click.self="isExportModalOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">REKAP &amp; PELAPORAN RESMI</span>
            <h3 class="modal-title">Ekspor Laporan Keuangan</h3>
          </div>
          <button class="modal-close" @click="isExportModalOpen = false">✕</button>
        </div>

        <div class="modal-body">
          <div class="info-alert-box">
            <span>ℹ️</span>
            <p>
              Laporan keuangan untuk periode <strong>{{ periodMeta.label }}</strong> dapat diekspor ke dalam format <strong>Excel / CSV</strong> maupun dicetak sebagai <strong>PDF</strong>.
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">Format Dokumen Ekspor <span class="req">*</span></label>
            <div class="export-format-grid">
              <label class="export-format-card" :class="{ selected: exportOptions.format === 'excel' }">
                <input v-model="exportOptions.format" type="radio" value="excel" class="sr-only" />
                <span class="format-icon">📊</span>
                <div class="format-desc">
                  <strong>Excel (.CSV / Spreadsheet)</strong>
                  <small>Lengkap dengan uang kotor, uang masuk, pengeluaran &amp; profit bersih</small>
                </div>
              </label>

              <label class="export-format-card" :class="{ selected: exportOptions.format === 'pdf' }">
                <input v-model="exportOptions.format" type="radio" value="pdf" class="sr-only" />
                <span class="format-icon">📑</span>
                <div class="format-desc">
                  <strong>PDF / Cetak Browser</strong>
                  <small>Siap cetak langsung dari tampilan laporan</small>
                </div>
              </label>
            </div>
          </div>

          <div class="export-summary-box">
            <div class="summary-line">
              <span>Periode Laporan:</span>
              <strong>{{ periodMeta.label }}</strong>
            </div>
            <div class="summary-line">
              <span>Total Event Terfilter:</span>
              <strong>{{ filteredEvents.length }} Event</strong>
            </div>
            <div class="summary-line">
              <span>Total Uang Kotor:</span>
              <strong class="text-gold">{{ formatRupiah(financialStats.grossRevenue) }}</strong>
            </div>
            <div class="summary-line">
              <span>Total Uang Masuk:</span>
              <strong class="text-blue">{{ formatRupiah(financialStats.totalIncome) }}</strong>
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

/* GROUPED BAR CHART KEUANGAN (MUDAH DIBACA ORANG AWAM) */
.legend-item .dot.indigo {
  background: #4f46e5;
}
.legend-item .dot.emerald {
  background: #10b981;
}

.fin-bar-chart-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fin-bar-body {
  display: flex;
  gap: 10px;
  align-items: stretch;
  height: 215px;
}

.fin-y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px 0 24px;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-align: right;
  min-width: 60px;
  flex-shrink: 0;
}

.fin-bars-area {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.fin-grid-lines {
  position: absolute;
  left: 0;
  right: 0;
  top: 22px;
  bottom: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.fin-grid-lines .grid-line {
  border-top: 1px dashed #e2e8f0;
  width: 100%;
}

.fin-grid-lines .grid-line.solid {
  border-top: 1.5px solid #cbd5e1;
}

.fin-bars-row {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-around;
  align-items: stretch;
  gap: 6px;
  height: 100%;
  padding: 0 4px;
}

.fin-bar-group {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  min-width: 0;
}

.fin-bar-top-val {
  font-size: 10px;
  font-weight: 700;
  color: #1e293b;
  height: 20px;
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.fin-bar-top-val.zero {
  color: #94a3b8;
  font-weight: 500;
}

.fin-bar-pair {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 3px;
  padding-bottom: 2px;
}

.fin-bar {
  width: 42%;
  max-width: 22px;
  border-radius: 6px 6px 2px 2px;
  transition: height 0.3s ease, transform 0.2s ease, filter 0.2s ease;
}

.fin-bar.gross {
  background: linear-gradient(180deg, #6366f1 0%, #4338ca 100%);
}

.fin-bar.cash {
  background: linear-gradient(180deg, #34d399 0%, #059669 100%);
}

.fin-bar.empty {
  background: #e2e8f0;
  border-radius: 2px;
}

.fin-bar-group:hover .fin-bar:not(.empty) {
  filter: brightness(1.08);
  transform: translateY(-2px);
}

.fin-bar-xlabel {
  height: 22px;
  display: flex;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  white-space: nowrap;
}

.fin-chart-summary-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 18px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 12px;
}

.fin-sum-period {
  font-weight: 700;
  color: #0f172a;
}

.fin-sum-item.indigo {
  color: #4338ca;
}

.fin-sum-item.emerald {
  color: #047857;
}

.fin-sum-item.muted {
  color: #64748b;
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

.mode-toggle-group {
  display: inline-flex;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 10px;
  gap: 4px;
  border: 1px solid #e2e8f0;
}

.mode-btn {
  padding: 7px 13px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: #475569;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.mode-btn.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
}

.btn-close-book {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 15px;
  border-radius: 10px;
  border: 1px solid #d97706;
  background: #fef3c7;
  color: #92400e;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}

.btn-close-book:hover {
  background: #d97706;
  color: #ffffff;
}

.btn-reopen-book {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 15px;
  border-radius: 10px;
  border: 1px solid #10b981;
  background: #ecfdf5;
  color: #065f46;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}

.btn-reopen-book:hover {
  background: #d1fae5;
}

.stats-overview-5 {
  grid-template-columns: repeat(auto-fit, minmax(235px, 1fr));
}

.stats-overview-5 .pill-value {
  font-size: 18px;
}

.pill-icon.expense {
  background: linear-gradient(135deg, #e11d48, #fb7185);
  box-shadow: 0 4px 12px rgba(225, 29, 72, 0.25);
}

.text-rose {
  color: #e11d48;
}

.text-muted-status {
  color: #b45309;
  font-size: 15px !important;
}

.stat-pill.highlight-green {
  border-color: #10b981;
  background: linear-gradient(180deg, #ffffff 0%, #ecfdf5 100%);
}

.stat-pill.highlight-pending {
  border-color: #f59e0b;
  background: linear-gradient(180deg, #ffffff 0%, #fffbeb 100%);
}

.closing-status-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  border-radius: 12px;
  border: 1px solid #fcd34d;
  background: #fffbeb;
  color: #78350f;
}

.closing-status-banner.closed {
  border-color: #6ee7b7;
  background: #ecfdf5;
  color: #064e3b;
}

.closing-banner-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.closing-banner-icon {
  font-size: 22px;
}

.closing-banner-left strong {
  display: block;
  font-size: 13.5px;
  margin-bottom: 2px;
}

.closing-banner-left small {
  font-size: 12px;
  opacity: 0.9;
}

.btn-close-book-sm {
  padding: 8px 14px;
  border-radius: 8px;
  border: none;
  background: #d97706;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.btn-close-book-sm:hover {
  background: #b45309;
}

.panel-heading-bar {
  padding: 16px 20px;
  border-bottom: 1px solid #e2e8f0;
}

.panel-heading-bar h3 {
  margin: 4px 0 0;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.badge-expense-missing {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 6px;
  background: #fef3c7;
  color: #92400e;
  font-size: 11px;
  font-weight: 700;
}

.btn-expense-edit {
  padding: 6px 11px;
  border-radius: 7px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #1e293b;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.btn-expense-edit:hover {
  background: #1e293b;
  color: #ffffff;
  border-color: #1e293b;
}

.warning-alert-box {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  color: #92400e;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 12.5px;
  margin-bottom: 14px;
}

.warning-alert-box p {
  margin: 0;
  line-height: 1.5;
}
</style>

