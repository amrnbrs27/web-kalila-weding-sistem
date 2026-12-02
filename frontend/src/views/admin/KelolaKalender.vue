<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import calendarService from '../../services/calendarService';
import bookingService from '../../services/bookingService';

const emit = defineEmits(['navigate', 'order-updated', 'open-order']);

// Notification Toast
const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 4000);
};

// Filter Kategori (PRD 5.4: Kalender per kategori: semua, dekor, catering)
const selectedCategory = ref('semua'); // 'semua' | 'dekor' | 'catering'

// Kalender Navigation State (Default Hari Ini)
const currentYear = ref(new Date().getFullYear());
const currentMonth = ref(new Date().getMonth()); // 0-indexed

const monthNames = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const currentMonthLabel = computed(() => {
  return `${monthNames[currentMonth.value]} ${currentYear.value}`;
});

const prevMonth = () => {
  if (currentMonth.value === 0) {
    currentMonth.value = 11;
    currentYear.value--;
  } else {
    currentMonth.value--;
  }
};

const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentMonth.value = 0;
    currentYear.value++;
  } else {
    currentMonth.value++;
  }
};

const goToToday = () => {
  const now = new Date();
  currentYear.value = now.getFullYear();
  currentMonth.value = now.getMonth();
};

// Data Acara Aktif Kalila (Dari Database MongoDB)
const activeEvents = ref([]);

// Data Blokir Kalender oleh Admin (Dari Database MongoDB)
const calendarBlocks = ref([]);

// Batas Maksimal Acara per Tanggal
const maxEventsPerDay = {
  dekor: 2,
  catering: 2,
};

// Hitung Hari dalam Grid Kalender (Sen - Min)
const calendarDaysGrid = computed(() => {
  const year = currentYear.value;
  const month = currentMonth.value;

  // Hari pertama bulan (0 = Minggu, 1 = Senin, ..., 6 = Sabtu)
  const firstDay = new Date(year, month, 1).getDay();
  // Konversi ke format Senin = 0, Minggu = 6
  const startDayOffset = firstDay === 0 ? 6 : firstDay - 1;

  // Jumlah hari bulan ini
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Jumlah hari bulan sebelumnya
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const days = [];

  // 1. Hari dari bulan sebelumnya (Muted)
  for (let i = startDayOffset - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const prevM = month === 0 ? 12 : month;
    const prevY = month === 0 ? year - 1 : year;
    const dateStr = `${prevY}-${String(prevM).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({
      day: d,
      dateStr,
      muted: true,
      events: [],
      blocks: [],
      isToday: false,
    });
  }

  // 2. Hari bulan ini
  for (let i = 1; i <= daysInMonth; i++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;

    // Gabungkan activeEvents dan allDraftBookings agar event selalu tampil di kalender (kecuali yang dibatalkan)
    const combinedDayEvents = [...activeEvents.value];
    allDraftBookings.value.forEach((db) => {
      if (db.date === dateStr && db.status !== 'dibatalkan') {
        if (!combinedDayEvents.some((ae) => (ae.id && ae.id === db.id) || (ae._id && ae._id === db._id))) {
          combinedDayEvents.push(db);
        }
      }
    });

    // Cari acara yang cocok dengan kategori yang sedang aktif
    const dayEvents = combinedDayEvents.filter((e) => {
      if (e.date !== dateStr) return false;
      if (selectedCategory.value === 'semua') return true;
      return e.category === selectedCategory.value;
    });

    // Cari blokir
    const dayBlocks = calendarBlocks.value.filter((b) => {
      if (b.date !== dateStr) return false;
      if (b.category === 'semua') return true;
      if (selectedCategory.value === 'semua') return true;
      return b.category === selectedCategory.value;
    });

    const isBlocked = dayBlocks.length > 0;
    const eventCount = dayEvents.length;

    // Evaluasi status ketersediaan
    let status = 'tersedia';
    if (isBlocked) {
      status = 'diblokir';
    } else if (eventCount >= 2) {
      status = 'penuh';
    } else if (eventCount > 0) {
      status = 'terisi';
    }

    days.push({
      day: i,
      dateStr,
      muted: false,
      events: dayEvents,
      blocks: dayBlocks,
      isBlocked,
      status,
      eventCount,
      isToday: year === new Date().getFullYear() && month === new Date().getMonth() && i === new Date().getDate(),
    });
  }

  // 3. Hari bulan berikutnya untuk melengkapi kelipatan 7
  const remainingDays = 42 - days.length;
  if (remainingDays > 0 && remainingDays < 7) {
    for (let i = 1; i <= remainingDays; i++) {
      const nextM = month === 11 ? 1 : month + 2;
      const nextY = month === 11 ? year + 1 : year;
      const dateStr = `${nextY}-${String(nextM).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      days.push({
        day: i,
        dateStr,
        muted: true,
        events: [],
        blocks: [],
        isToday: false,
      });
    }
  }

  return days;
});

// Selected Day untuk Drawer Detail Tanggal
const selectedDateObj = ref(null);
const isDateDrawerOpen = ref(false);

const selectDateCell = (dayItem) => {
  if (dayItem.muted) return;
  selectedDateObj.value = dayItem;
  isDateDrawerOpen.value = true;
};

// ==================== PREVIEW GAMBAR & FORMAT HELPER ====================
const fullImageUrl = ref('');

const previewFullImage = (url) => {
  if (url) {
    fullImageUrl.value = url;
  }
};

const formatRupiah = (val) => {
  if (val === null || val === undefined || val === '') return '-';
  return 'Rp ' + Number(val).toLocaleString('id-ID');
};

const todayDateStr = computed(() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
});

// ==================== FITUR BLOKIR & BUKA BLOKIR (PRD 5.4) ====================
const isBlockModalOpen = ref(false);
const blockForm = ref({
  date: '',
  category: 'semua',
  reason: '',
});

const openQuickBlockModal = (presetDate = null) => {
  blockForm.value = {
    date: presetDate || new Date().toISOString().split('T')[0],
    category: selectedCategory.value !== 'semua' ? selectedCategory.value : 'semua',
    reason: '',
  };
  isBlockModalOpen.value = true;
};

// Simpan Pemblokiran Tanggal ke Database MongoDB
const saveBlockDate = async () => {
  if (!blockForm.value.date) {
    alert('Pilih tanggal yang ingin diblokir.');
    return;
  }

  if (blockForm.value.date < todayDateStr.value) {
    showToast('Tanggal yang diblokir tidak boleh tanggal yang sudah lewat.', 'error');
    return;
  }

  const existing = calendarBlocks.value.find(
    (b) => b.date === blockForm.value.date && (b.category === blockForm.value.category || b.category === 'semua')
  );

  if (existing) {
    showToast(`Tanggal ${formatDateIndo(blockForm.value.date)} sudah diblokir sebelumnya.`, 'error');
    return;
  }

  const reasonText = blockForm.value.reason.trim() || 'Diblokir oleh admin (Acara besar / Libur tim)';

  try {
    const payload = {
      date: blockForm.value.date,
      category: blockForm.value.category,
      reason: reasonText,
    };
    const res = await calendarService.createBlocks(payload);
    const createdList = Array.isArray(res?.data?.created) ? res.data.created : [];
    const skippedList = Array.isArray(res?.data?.skipped) ? res.data.skipped : [];

    if (createdList.length === 0 && skippedList.length > 0) {
      showToast(`Tanggal ${formatDateIndo(blockForm.value.date)} sudah diblokir di database sebelumnya.`, 'error');
      await fetchCalendarData();
      isBlockModalOpen.value = false;
      return;
    }

    const mappedCreated = createdList.map((blk) => ({
      id: blk.id || blk._id,
      _id: blk._id || blk.id,
      date: blk.date,
      category: blk.category,
      reason: blk.reason || reasonText,
      createdAt: todayDateStr.value,
    }));

    mappedCreated.forEach((nb) => {
      if (!calendarBlocks.value.some((b) => String(b.id) === String(nb.id))) {
        calendarBlocks.value.unshift(nb);
      }
      if (selectedDateObj.value && selectedDateObj.value.dateStr === nb.date) {
        selectedDateObj.value.blocks.push(nb);
        selectedDateObj.value.isBlocked = true;
        selectedDateObj.value.status = 'diblokir';
      }
    });

    await fetchCalendarData();

    showToast(
      `Tanggal ${formatDateIndo(blockForm.value.date)} berhasil diblokir ke database (${
        blockForm.value.category === 'semua' ? 'SEMUA KATEGORI' : blockForm.value.category.toUpperCase()
      })!`
    );
    isBlockModalOpen.value = false;
  } catch (err) {
    console.error('[saveBlockDate] Gagal menyimpan blokir tanggal:', err);
    const errMsg =
      err?.response?.data?.errors?.[0]?.message ||
      err?.response?.data?.message ||
      err?.message ||
      'Gagal menyimpan blokir tanggal ke database.';
    showToast(errMsg, 'error');
  }
};

// Buka Kembali Tanggal yang Diblokir (PRD 5.4)
const unblockDate = async (blockId) => {
  try {
    await calendarService.deleteBlock(blockId);
  } catch (err) {
    console.error('[unblockDate] Gagal membuka blokir:', err);
    showToast(err?.response?.data?.message || 'Gagal membuka blokir tanggal di database.', 'error');
    return;
  }

  const idx = calendarBlocks.value.findIndex((b) => b.id === blockId || b._id === blockId);
  if (idx !== -1) {
    const unblocked = calendarBlocks.value[idx];
    calendarBlocks.value.splice(idx, 1);
    showToast(`Blokir tanggal ${formatDateIndo(unblocked.date)} berhasil dibuka. Pelanggan dapat memesan kembali.`);

    if (selectedDateObj.value && selectedDateObj.value.dateStr === unblocked.date) {
      selectedDateObj.value.blocks = selectedDateObj.value.blocks.filter((b) => b.id !== blockId && b._id !== blockId);
      selectedDateObj.value.isBlocked = selectedDateObj.value.blocks.length > 0;
      if (!selectedDateObj.value.isBlocked) {
        selectedDateObj.value.status = selectedDateObj.value.eventCount > 0 ? 'terisi' : 'tersedia';
      }
    }
  }
  await fetchCalendarData();
};

const fetchCalendarData = async () => {
  try {
    const monthStr = `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}`;
    const res = await calendarService.getAdminCalendar({
      month: monthStr,
      category: selectedCategory.value !== 'semua' ? selectedCategory.value : undefined,
    });
    const eventsList = res?.data?.events || res?.events || [];
    activeEvents.value = eventsList.map((e) => ({
      id: e.bookingNumber || e._id,
      _id: e._id,
      date: (e.eventDate || e.date || '').split('T')[0],
      eventName: e.eventName,
      customerName: e.customerName || e.contactName || 'Klien',
      customerPhone: e.customerPhone || e.contactPhone || '',
      category: e.category,
      packageName: e.packageName || 'Paket Layanan',
      packagePrice: e.packagePrice ?? e.totalPrice,
      packageDescription: e.packageDescription || e.notes || '',
      location: e.location,
      guestCount: e.guestCount ?? null,
      notes: e.notes || '',
      formData: e.formData || {},
      status: e.status,
    }));

    const blocksList = res?.data?.blocks || res?.blocks || [];
    calendarBlocks.value = blocksList.map((b) => ({
      id: b._id,
      _id: b._id,
      date: (b.date || b.dateStr || '').split('T')[0],
      category: b.category,
      reason: b.reason || 'Diblokir admin',
      createdAt: (b.createdAt || '').split('T')[0],
    }));
  } catch (err) {
    console.warn('[KelolaKalender] Gagal sinkron ke backend:', err?.message);
  }
};

onMounted(() => {
  fetchCalendarData();
  fetchDraftBookings();
});

watch([currentMonth, currentYear, selectedCategory], () => {
  fetchCalendarData();
});

// Format Helpers
const formatDateIndo = (dateStr) => {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const d = parseInt(parts[2], 10);
    const m = months[parseInt(parts[1], 10) - 1];
    const y = parts[0];
    return `${d} ${m} ${y}`;
  }
  return dateStr;
};

// Ringkasan Statistik Kalender (Jadwal Dekorasi & Catering, Wedding dihapus sesuai permintaan)
const calendarStats = computed(() => {
  const currentMonthPrefix = `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}`;
  
  // Gabungkan activeEvents dan allDraftBookings untuk menghitung statistik bulan ini
  const combined = [...activeEvents.value];
  allDraftBookings.value.forEach((db) => {
    if (db.date && db.date.startsWith(currentMonthPrefix)) {
      if (!combined.some((ce) => (ce.id && ce.id === db.id) || (ce._id && ce._id === db._id))) {
        combined.push(db);
      }
    }
  });

  const thisMonthEvents = combined.filter((e) => e.date && e.date.startsWith(currentMonthPrefix));
  const thisMonthBlocks = calendarBlocks.value.filter((b) => b.date && b.date.startsWith(currentMonthPrefix));

  return {
    totalEvents: thisMonthEvents.length,
    dekorEvents: thisMonthEvents.filter((e) => e.category === 'dekor').length,
    cateringEvents: thisMonthEvents.filter((e) => e.category === 'catering').length,
    totalBlocks: new Set(thisMonthBlocks.map((b) => b.date)).size,
  };
});

// Kelompokkan blokir kalender per tanggal agar 1 tanggal tidak tampil berulang 3 baris
const groupedCalendarBlocks = computed(() => {
  const byDate = new Map();
  for (const blk of calendarBlocks.value) {
    if (!blk.date) continue;
    if (!byDate.has(blk.date)) {
      byDate.set(blk.date, {
        date: blk.date,
        ids: [],
        categories: [],
        reason: blk.reason || 'Diblokir admin',
        createdAt: blk.createdAt || '',
      });
    }
    const group = byDate.get(blk.date);
    group.ids.push(blk.id || blk._id);
    if (blk.category && !group.categories.includes(blk.category)) {
      group.categories.push(blk.category);
    }
    if (!group.reason && blk.reason) group.reason = blk.reason;
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
});

const unblockDateGroup = async (group) => {
  if (!group || !group.ids?.length) return;
  try {
    await Promise.all(group.ids.map((id) => calendarService.deleteBlock(id)));
    calendarBlocks.value = calendarBlocks.value.filter((b) => b.date !== group.date);
    showToast(`Blokir tanggal ${formatDateIndo(group.date)} berhasil dibuka. Pelanggan dapat memesan kembali.`);
    if (selectedDateObj.value && selectedDateObj.value.dateStr === group.date) {
      selectedDateObj.value.blocks = [];
      selectedDateObj.value.isBlocked = false;
      selectedDateObj.value.status = selectedDateObj.value.eventCount > 0 ? 'terisi' : 'tersedia';
    }
    await fetchCalendarData();
  } catch (err) {
    console.error('[unblockDateGroup] Gagal membuka blokir:', err);
    showToast(err?.response?.data?.message || 'Gagal membuka blokir tanggal di database.', 'error');
  }
};

// ==================== LIST PESANAN TERSINKRONISASI DENGAN KELOLA PESANAN ====================
const draftCategory = ref('semua'); // 'semua' | 'dekor' | 'catering' | 'wedding'
const selectedListStatus = ref('all'); // 'all' | 'menunggu_dp' | 'terkonfirmasi' | 'berlangsung' | 'selesai' | 'dibatalkan'
const selectedListPayment = ref('all'); // 'all' | 'belum_dp' | 'dp_dibayar' | 'lunas'
const listSearchQuery = ref('');
const showOrderHistory = ref(false);
const historySearchQuery = ref('');
const completingOrderId = ref(null);
const draftPage = ref(1);
const draftPerPage = 10;
const allDraftBookings = ref([]);

const isPastEvent = (dateStr) => {
  if (!dateStr) return false;
  return dateStr < todayDateStr.value;
};

const statusLabel = (st) => {
  switch (st) {
    case 'menunggu_dp': return 'Menunggu DP';
    case 'menunggu_verifikasi': return 'Menunggu Verifikasi';
    case 'terkonfirmasi': return 'Terkonfirmasi';
    case 'berlangsung': return 'Berlangsung';
    case 'selesai': return 'Selesai';
    case 'dibatalkan': return 'Dibatalkan';
    default: return st || '-';
  }
};

const paymentLabel = (pay) => {
  switch (pay) {
    case 'belum_dp': return 'Belum DP';
    case 'menunggu_verifikasi': return 'Menunggu Verifikasi';
    case 'dp_dibayar': return 'DP Dibayar';
    case 'lunas': return 'Lunas';
    case 'ditolak': return 'Ditolak';
    default: return pay || '-';
  }
};

// Ambil semua pesanan dari backend agar list kalender & kelola pesanan selalu 100% sama
const fetchDraftBookings = async () => {
  try {
    const res = await bookingService.getBookings({ limit: 100 });
    const list =
      res?.data?.items ||
      res?.data?.bookings ||
      res?.items ||
      res?.bookings ||
      (Array.isArray(res?.data) ? res.data : []);

    if (Array.isArray(list)) {
      allDraftBookings.value = list.map((b) => ({
        id: b.bookingNumber || b._id,
        _id: b._id,
        bookingNumber: b.bookingNumber || b._id,
        date: b.eventDate ? b.eventDate.split('T')[0] : '',
        eventDate: b.eventDate ? b.eventDate.split('T')[0] : '',
        eventName: b.eventName,
        customerName: b.customerSnapshot?.name || b.customer?.name || b.contactName || 'Klien',
        customerPhone: b.customerSnapshot?.phone || b.customer?.phone || b.contactPhone || '',
        category: b.category,
        packageName: b.packageSnapshot?.name || b.package?.name || 'Paket Layanan',
        packagePrice: b.packageSnapshot?.price ?? b.package?.price ?? b.totalPrice ?? null,
        packageDescription: b.packageSnapshot?.description || b.package?.description || b.notes || '',
        location: b.location,
        guestCount: b.guestCount ?? null,
        notes: b.notes || '',
        formData: b.formData || {},
        source: b.source || 'website',
        status: b.status,
        paymentStatus: b.paymentStatus || 'belum_dp',
        createdAt: b.createdAt,
      }));
    }
  } catch (err) {
    console.warn('[fetchDraftBookings] Backend fetch notice:', err?.message);
    if (activeEvents.value.length && !allDraftBookings.value.length) {
      allDraftBookings.value = [...activeEvents.value];
    }
  }
};

// Tandai Pesanan Selesai langsung dari Kalender & Sinkronkan ke Kelola Pesanan
const markOrderCompleted = async (item) => {
  if (!item || item.status === 'selesai' || item.status === 'dibatalkan') return;
  completingOrderId.value = item._id || item.id;
  const note = isPastEvent(item.date)
    ? 'Acara sudah lewat tanggal & ditandai selesai dari Kalender'
    : 'Pesanan ditandai selesai dari Kalender';

  try {
    if (item._id) {
      await bookingService.updateStatus(item._id, 'selesai', note);
    }
    // Sinkronkan status di semua state lokal (draft list, activeEvents, dan drawer)
    const targetDraft = allDraftBookings.value.find((b) => (b._id && b._id === item._id) || b.id === item.id);
    if (targetDraft) targetDraft.status = 'selesai';
    const targetActive = activeEvents.value.find((e) => (e._id && e._id === item._id) || e.id === item.id);
    if (targetActive) targetActive.status = 'selesai';
    item.status = 'selesai';

    showToast(`Pesanan ${item.id} ditandai Selesai & masuk ke Riwayat Pesanan!`);
    emit('order-updated');
  } catch (err) {
    console.error('[KelolaKalender] markOrderCompleted error:', err);
    showToast(err?.response?.data?.message || 'Gagal menandai pesanan selesai.', 'error');
  } finally {
    completingOrderId.value = null;
  }
};

// Hitung jumlah pesanan aktif (belum selesai) per kategori
const activeSourceList = computed(() => {
  const source = allDraftBookings.value.length > 0 ? allDraftBookings.value : activeEvents.value;
  return source.filter((e) => e.status !== 'selesai');
});

const countAllActive = computed(() => activeSourceList.value.length);
const countDekor = computed(() => activeSourceList.value.filter((e) => e.category === 'dekor').length);
const countCatering = computed(() => activeSourceList.value.filter((e) => e.category === 'catering').length);
const countWedding = computed(() => activeSourceList.value.filter((e) => e.category === 'wedding').length);

// Filter list aktif (Sama persis dengan logika KelolaPesanan.vue)
const filteredDraftList = computed(() => {
  const source = allDraftBookings.value.length > 0 ? allDraftBookings.value : activeEvents.value;
  return source
    .filter((ev) => {
      if (selectedListStatus.value === 'all' && ev.status === 'selesai') return false;
      if (draftCategory.value !== 'semua' && ev.category !== draftCategory.value) return false;
      if (selectedListStatus.value !== 'all' && ev.status !== selectedListStatus.value) return false;
      if (selectedListPayment.value !== 'all' && ev.paymentStatus !== selectedListPayment.value) return false;
      if (listSearchQuery.value.trim()) {
        const q = listSearchQuery.value.toLowerCase().trim();
        const matchId = (ev.id || '').toLowerCase().includes(q);
        const matchCust = (ev.customerName || '').toLowerCase().includes(q) || (ev.customerPhone || '').includes(q);
        const matchEv = (ev.eventName || '').toLowerCase().includes(q) || (ev.location || '').toLowerCase().includes(q);
        const matchPkg = (ev.packageName || '').toLowerCase().includes(q);
        if (!matchId && !matchCust && !matchEv && !matchPkg) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));
});

// Daftar Riwayat Pesanan Selesai (Sama persis dengan KelolaPesanan.vue)
const completedDraftList = computed(() => {
  const source = allDraftBookings.value.length > 0 ? allDraftBookings.value : activeEvents.value;
  return source
    .filter((ev) => {
      if (ev.status !== 'selesai') return false;
      if (draftCategory.value !== 'semua' && ev.category !== draftCategory.value) return false;
      if (historySearchQuery.value.trim()) {
        const q = historySearchQuery.value.toLowerCase().trim();
        const matchId = (ev.id || '').toLowerCase().includes(q);
        const matchCust = (ev.customerName || '').toLowerCase().includes(q) || (ev.customerPhone || '').includes(q);
        const matchEv = (ev.eventName || '').toLowerCase().includes(q) || (ev.location || '').toLowerCase().includes(q);
        const matchPkg = (ev.packageName || '').toLowerCase().includes(q);
        if (!matchId && !matchCust && !matchEv && !matchPkg) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));
});

// Total Halaman
const totalDraftPages = computed(() => {
  return Math.ceil(filteredDraftList.value.length / draftPerPage) || 1;
});

// Item yang ditampilkan pada halaman aktif
const paginatedDraftList = computed(() => {
  const start = (draftPage.value - 1) * draftPerPage;
  return filteredDraftList.value.slice(start, start + draftPerPage);
});

// Ganti kategori list saat stat card atau tab diklik
const setDraftCategory = (cat) => {
  draftCategory.value = cat;
  draftPage.value = 1;
};

watch([selectedListStatus, selectedListPayment, listSearchQuery], () => {
  draftPage.value = 1;
});

// Navigasi halaman draft list
const prevDraftPage = () => {
  if (draftPage.value > 1) {
    draftPage.value--;
  }
};

const nextDraftPage = () => {
  if (draftPage.value < totalDraftPages.value) {
    draftPage.value++;
  }
};

// Klik pada salah satu baris list untuk membuka detail jadwal acara (Drawer yang sama dengan kalender)
const openEventDetailFromDraft = async (item) => {
  const targetDateStr = item.date;
  if (!targetDateStr) return;

  // Cek apakah tanggal berada di bulan/tahun yang berbeda dari kalender saat ini
  const parts = targetDateStr.split('-');
  if (parts.length >= 2) {
    const targetY = parseInt(parts[0], 10);
    const targetM = parseInt(parts[1], 10) - 1;
    if (targetY !== currentYear.value || targetM !== currentMonth.value) {
      currentYear.value = targetY;
      currentMonth.value = targetM;
      await fetchCalendarData();
    }
  }

  // Cari day cell di kalender
  let dayItem = calendarDaysGrid.value.find((d) => d.dateStr === targetDateStr);
  if (!dayItem) {
    dayItem = {
      day: parseInt(targetDateStr.split('-')[2], 10),
      dateStr: targetDateStr,
      muted: false,
      events: [item],
      blocks: [],
      isBlocked: false,
      status: 'terisi',
      eventCount: 1,
      isToday: false,
    };
  } else {
    // Pastikan item ada dalam events dayItem
    if (!dayItem.events.some((e) => (e.id && e.id === item.id) || (e._id && e._id === item._id))) {
      dayItem.events.push(item);
    }
  }

  selectedDateObj.value = dayItem;
  isDateDrawerOpen.value = true;
};

// ==================== FITUR CETAK JADWAL & DOWNLOAD PDF (DEKORASI & CATERING) ====================
const isPrintModalOpen = ref(false);
const printCategoryOption = ref('semua'); // 'semua' | 'dekor' | 'catering'
const printScopeOption = ref('bulan_aktif'); // 'bulan_aktif' | 'semua_aktif' | 'termasuk_selesai'

const getDayNameIndo = (dateStr) => {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return '-';
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (isNaN(d.getTime())) return '-';
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return days[d.getDay()];
};

const openPrintScheduleModal = (presetCat = null) => {
  if (presetCat === 'dekor' || presetCat === 'catering') {
    printCategoryOption.value = presetCat;
  } else if (draftCategory.value === 'dekor' || draftCategory.value === 'catering') {
    printCategoryOption.value = draftCategory.value;
  } else {
    printCategoryOption.value = 'semua';
  }
  isPrintModalOpen.value = true;
};

const printScheduleBase = computed(() => {
  const source = allDraftBookings.value.length > 0 ? allDraftBookings.value : activeEvents.value;
  const monthPrefix = `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}`;

  return source
    .filter((ev) => {
      if (ev.status === 'dibatalkan') return false;
      if (printScopeOption.value !== 'termasuk_selesai' && ev.status === 'selesai') return false;
      if (printScopeOption.value === 'bulan_aktif') {
        if (!ev.date || !ev.date.startsWith(monthPrefix)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt));
});

const printDekorRows = computed(() => {
  if (printCategoryOption.value === 'catering') return [];
  return printScheduleBase.value
    .filter((ev) => ev.category === 'dekor')
    .map((ev) => ({
      ...ev,
      dayName: getDayNameIndo(ev.date),
      dateFormatted: formatDateIndo(ev.date),
    }));
});

const printCateringRows = computed(() => {
  if (printCategoryOption.value === 'dekor') return [];
  return printScheduleBase.value
    .filter((ev) => ev.category === 'catering')
    .map((ev) => {
      const fd = ev.formData || {};
      const stalls = Array.isArray(fd.stallItems) ? fd.stallItems : [];
      const prasmananName = fd.prasmananPackageName || (!stalls.length ? ev.packageName : '');
      const prasmananPortions = Number(fd.prasmananPortions) || (!stalls.length ? Number(ev.guestCount) || 0 : 0);
      return {
        ...ev,
        dayName: getDayNameIndo(ev.date),
        dateFormatted: formatDateIndo(ev.date),
        prasmananName,
        prasmananPortions,
        stalls,
      };
    });
});

const executePrintSchedule = () => {
  document.body.classList.add('kalila-printing-schedule');
  const cleanup = () => {
    document.body.classList.remove('kalila-printing-schedule');
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  setTimeout(() => {
    window.print();
    setTimeout(cleanup, 1500);
  }, 120);
};
</script>

<template>
  <div class="kelola-kalender-view">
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
        <span class="eyebrow">SCHEDULE & AVAILABILITY / KALENDER KERJA</span>
        <h2>Kelola <span>Kalender & Jadwal</span></h2>
        <p>Atur ketersediaan tanggal acara, pantau jadwal dekorasi & catering, serta kelola blokir kalender kerja.</p>
      </div>

      <div class="header-actions">
        <button class="btn-print-schedule" @click="openPrintScheduleModal()">
          <span class="btn-icon">🖨️</span> Cetak Jadwal
        </button>
        <button class="btn-secondary" @click="openQuickBlockModal()">
          <span class="btn-icon">🔒</span> Blokir Tanggal
        </button>
      </div>
    </div>

    <!-- STATS OVERVIEW CARDS (Jadwal Dekorasi & Catering) -->
    <div class="stats-overview">
      <div class="stat-pill">
        <div class="pill-icon gold">▦</div>
        <div class="pill-info">
          <span class="pill-label">Total Acara ({{ currentMonthLabel }})</span>
          <strong class="pill-value text-gold">{{ calendarStats.totalEvents }} Acara</strong>
          <small class="pill-sub">Booking aktif terkunci</small>
        </div>
      </div>

      <div
        class="stat-pill clickable"
        :class="{ 'active-purple': draftCategory === 'dekor' }"
        title="Klik untuk membuka Draft List Jadwal Dekorasi"
        @click="setDraftCategory('dekor')"
      >
        <div class="pill-icon purple">🌸</div>
        <div class="pill-info">
          <div class="pill-label-row">
            <span class="pill-label">Jadwal Dekorasi ({{ currentMonthLabel }})</span>
            <span v-if="draftCategory === 'dekor'" class="active-badge-dot">● Aktif di List</span>
          </div>
          <strong class="pill-value text-purple">{{ calendarStats.dekorEvents }} Acara</strong>
          <small class="pill-sub">Klik kotak ini untuk beralih ke list dekorasi</small>
        </div>
      </div>

      <div
        class="stat-pill clickable"
        :class="{ 'active-green': draftCategory === 'catering' }"
        title="Klik untuk membuka Draft List Jadwal Catering"
        @click="setDraftCategory('catering')"
      >
        <div class="pill-icon green">🍽️</div>
        <div class="pill-info">
          <div class="pill-label-row">
            <span class="pill-label">Jadwal Catering ({{ currentMonthLabel }})</span>
            <span v-if="draftCategory === 'catering'" class="active-badge-dot green">● Aktif di List</span>
          </div>
          <strong class="pill-value text-green">{{ calendarStats.cateringEvents }} Acara</strong>
          <small class="pill-sub">Klik kotak ini untuk beralih ke list catering</small>
        </div>
      </div>

      <div class="stat-pill">
        <div class="pill-icon red">🔒</div>
        <div class="pill-info">
          <span class="pill-label">Diblokir ({{ currentMonthLabel }})</span>
          <strong class="pill-value text-red">{{ calendarStats.totalBlocks }} Hari</strong>
          <small class="pill-sub">Tertutup untuk pemesanan baru</small>
        </div>
      </div>
    </div>

    <!-- ==================== LIST JADWAL & PESANAN (TERSINKRONISASI DENGAN KELOLA PESANAN) ==================== -->
    <div class="panel draft-list-panel">
      <div class="draft-list-header">
        <div class="draft-title-wrap">
          <span class="draft-badge" :class="draftCategory">
            {{ draftCategory === 'semua' ? '📋 SEMUA' : draftCategory === 'dekor' ? '🌸 DEKORASI' : draftCategory === 'catering' ? '🍽️ CATERING' : '💍 WEDDING' }}
          </span>
          <div>
            <h3 class="draft-main-title">
              Daftar Jadwal &amp; Pesanan {{ draftCategory === 'semua' ? 'Aktif' : draftCategory === 'dekor' ? 'Dekorasi' : draftCategory === 'catering' ? 'Catering' : 'Wedding' }}
            </h3>
            <p class="draft-sub-desc">
              List ini tersinkronisasi 100% dengan <strong>Kelola Pesanan</strong> (pesanan belum selesai maupun sudah selesai). Klik baris untuk detail jadwal.
            </p>
          </div>
        </div>

        <div class="draft-actions-wrap">
          <!-- CATEGORY TABS SWITCHER (SAMA SEPERTI KELOLA PESANAN) -->
          <div class="draft-toggle-tabs">
            <button
              class="draft-tab-btn"
              :class="{ active: draftCategory === 'semua' }"
              @click="setDraftCategory('semua')"
            >
              Semua ({{ countAllActive }})
            </button>
            <button
              class="draft-tab-btn"
              :class="{ active: draftCategory === 'dekor' }"
              @click="setDraftCategory('dekor')"
            >
              🌸 Dekor ({{ countDekor }})
            </button>
            <button
              class="draft-tab-btn"
              :class="{ active: draftCategory === 'catering' }"
              @click="setDraftCategory('catering')"
            >
              🍽️ Catering ({{ countCatering }})
            </button>
            <button
              class="draft-tab-btn"
              :class="{ active: draftCategory === 'wedding' }"
              @click="setDraftCategory('wedding')"
            >
              💍 Wedding ({{ countWedding }})
            </button>
          </div>

          <!-- PAGINATION CONTROLS -->
          <div v-if="filteredDraftList.length > draftPerPage" class="draft-pagination">
            <span class="page-info-text">
              {{ (draftPage - 1) * draftPerPage + 1 }} - {{ Math.min(draftPage * draftPerPage, filteredDraftList.length) }} dari {{ filteredDraftList.length }}
            </span>
            <div class="page-nav-btns">
              <button
                class="btn-arrow-nav"
                :disabled="draftPage === 1"
                title="Halaman Sebelumnya"
                @click="prevDraftPage"
              >
                ‹
              </button>
              <span class="page-pill-badge">{{ draftPage }} / {{ totalDraftPages }}</span>
              <button
                class="btn-arrow-nav"
                :disabled="draftPage >= totalDraftPages"
                title="Halaman Berikutnya"
                @click="nextDraftPage"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- FILTER BAR (SAMA SEPERTI KELOLA PESANAN) -->
      <div class="synced-filter-bar">
        <div class="search-input-wrap-cal">
          <span class="search-icon">🔍</span>
          <input
            v-model="listSearchQuery"
            type="text"
            placeholder="Cari ID, pelanggan, acara..."
          />
          <button v-if="listSearchQuery" class="clear-search-cal" @click="listSearchQuery = ''">×</button>
        </div>

        <select v-model="selectedListStatus" class="select-dropdown-cal">
          <option value="all">Semua Status (Aktif)</option>
          <option value="menunggu_dp">Menunggu DP</option>
          <option value="terkonfirmasi">Terkonfirmasi</option>
          <option value="berlangsung">Berlangsung</option>
          <option value="selesai">Selesai</option>
          <option value="dibatalkan">Dibatalkan</option>
        </select>

        <select v-model="selectedListPayment" class="select-dropdown-cal">
          <option value="all">Semua Pembayaran</option>
          <option value="belum_dp">Belum DP</option>
          <option value="dp_dibayar">DP Dibayar</option>
          <option value="lunas">Lunas</option>
        </select>
      </div>

      <!-- TABLE DRAFT LIST (KOLOM SAMA PERSIS DENGAN KELOLA PESANAN) -->
      <div v-if="paginatedDraftList.length" class="table-wrapper draft-table-wrapper">
        <table class="draft-table">
          <thead>
            <tr>
              <th style="width: 140px;">Tanggal</th>
              <th style="width: 165px;">Nama Pemesan</th>
              <th style="width: 185px;">Nama Pengantin / Acara</th>
              <th style="width: 165px;">Venue / Lokasi</th>
              <th style="width: 135px;">Harga Dipilih</th>
              <th>Rincian / Isi Paket</th>
              <th style="width: 135px;">Status &amp; Pembayaran</th>
              <th style="width: 170px; text-align: right;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in paginatedDraftList"
              :key="item.id"
              class="draft-row clickable-row"
              title="Klik untuk membuka detail jadwal acara"
              @click="openEventDetailFromDraft(item)"
            >
              <!-- TANGGAL -->
              <td>
                <div class="draft-date-badge" :class="{ 'is-past': isPastEvent(item.date) && item.status !== 'selesai' && item.status !== 'dibatalkan' }">
                  <span class="cal-icon">📅</span>
                  <strong>{{ formatDateIndo(item.date) }}</strong>
                </div>
                <span
                  v-if="isPastEvent(item.date) && item.status !== 'selesai' && item.status !== 'dibatalkan'"
                  class="past-event-tag"
                >
                  ⏰ Lewat Tanggal
                </span>
                <div class="order-sub-id-cal">
                  <small>{{ item.id }}</small>
                  <span class="source-micro-tag" :class="item.source">
                    {{ item.source === 'manual' ? 'Manual' : 'Web' }}
                  </span>
                </div>
              </td>

              <!-- NAMA PEMESAN -->
              <td>
                <div class="draft-customer-cell">
                  <strong>👤 {{ item.customerName }}</strong>
                  <small v-if="item.customerPhone" class="text-phone">{{ item.customerPhone }}</small>
                </div>
              </td>

              <!-- NAMA PENGANTIN / ACARA -->
              <td>
                <div class="draft-event-name">
                  <strong>{{ item.eventName }}</strong>
                  <span class="cat-micro-pill" :class="item.category">
                    {{ item.category === 'dekor' ? '🌸 Dekor' : item.category === 'catering' ? '🍽️ Catering' : '💍 Wedding' }}
                  </span>
                </div>
              </td>

              <!-- VENUE -->
              <td>
                <div class="draft-venue-cell">
                  <span class="venue-icon">📍</span>
                  <span class="venue-text" :title="item.location">{{ item.location }}</span>
                </div>
              </td>

              <!-- HARGA PAKET -->
              <td>
                <strong class="draft-price-text">
                  {{ formatRupiah(item.packagePrice) }}
                </strong>
              </td>

              <!-- RINCIAN / ISI PAKET -->
              <td>
                <div class="draft-desc-cell">
                  <strong class="pkg-name-highlight">{{ item.packageName }}</strong>
                  <p v-if="item.packageDescription" class="pkg-desc-snippet" :title="item.packageDescription">
                    {{ item.packageDescription }}
                  </p>
                </div>
              </td>

              <!-- STATUS & PEMBAYARAN -->
              <td>
                <div class="status-stack-cal">
                  <span class="status-badge-cal" :class="item.status">{{ statusLabel(item.status) }}</span>
                  <span class="payment-badge-cal" :class="item.paymentStatus">{{ paymentLabel(item.paymentStatus) }}</span>
                </div>
              </td>

              <!-- AKSI -->
              <td style="text-align: right;" @click.stop>
                <div class="cal-action-group">
                  <button
                    class="btn-view-draft-detail"
                    title="Lihat Detail Acara"
                    @click="openEventDetailFromDraft(item)"
                  >
                    Detail ➔
                  </button>
                  <button
                    v-if="item.status !== 'selesai' && item.status !== 'dibatalkan'"
                    class="btn-complete-cal"
                    :class="{ highlighted: isPastEvent(item.date) }"
                    :disabled="completingOrderId === (item._id || item.id)"
                    title="Tandai Pesanan Selesai"
                    @click="markOrderCompleted(item)"
                  >
                    {{ completingOrderId === (item._id || item.id) ? '...' : '✓ Selesai' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- EMPTY STATE JIKA BELUM ADA ACARA -->
      <div v-else class="empty-draft-box">
        <span class="empty-draft-icon">{{ draftCategory === 'dekor' ? '🌸' : draftCategory === 'catering' ? '🍽️' : '📋' }}</span>
        <h4>Belum ada jadwal aktif yang sesuai filter</h4>
        <p>Belum ada data reservasi aktif yang tercatat atau sesuai filter. Anda dapat menambahkan pesanan baru melalui Kelola Pesanan.</p>
        <button class="btn-primary-sm mt-2" @click="emit('navigate', 'Kelola Pesanan')">
          ➕ Buat Pesanan di Kelola Pesanan
        </button>
      </div>

      <!-- TOMBOL & PANEL RIWAYAT PESANAN SELESAI (TERHUBUNG DENGAN KELOLA PESANAN) -->
      <div class="history-section-cal">
        <button
          type="button"
          class="btn-history-toggle-cal"
          :class="{ active: showOrderHistory }"
          @click="showOrderHistory = !showOrderHistory"
        >
          <span class="history-btn-left">
            <span>📜</span>
            <span>{{ showOrderHistory ? 'Sembunyikan Riwayat Pesanan' : 'Riwayat Pesanan' }}</span>
          </span>
          <span class="history-btn-right">
            <span class="history-count-pill-cal">{{ completedDraftList.length }} Selesai</span>
            <span>{{ showOrderHistory ? '▲' : '▼' }}</span>
          </span>
        </button>

        <div v-if="showOrderHistory" class="history-panel-cal">
          <div class="history-panel-header-cal">
            <div>
              <h4>📜 Riwayat Pesanan Selesai</h4>
              <p>Pesanan yang sudah ditandai selesai di Kalender maupun di Kelola Pesanan.</p>
            </div>
            <div class="search-input-wrap-cal history-search-cal">
              <span class="search-icon">🔍</span>
              <input
                v-model="historySearchQuery"
                type="text"
                placeholder="Cari riwayat ID, pelanggan, acara..."
              />
              <button v-if="historySearchQuery" class="clear-search-cal" @click="historySearchQuery = ''">×</button>
            </div>
          </div>

          <div v-if="!completedDraftList.length" class="history-empty-cal">
            <p>Belum ada pesanan yang ditandai selesai.</p>
          </div>

          <div v-else class="table-wrapper draft-table-wrapper">
            <table class="draft-table">
              <thead>
                <tr>
                  <th style="width: 140px;">Tanggal Acara</th>
                  <th style="width: 165px;">Nama Pemesan</th>
                  <th style="width: 185px;">Nama Acara</th>
                  <th style="width: 165px;">Lokasi / Venue</th>
                  <th style="width: 160px;">Paket &amp; Harga</th>
                  <th style="width: 135px;">Status</th>
                  <th style="width: 120px; text-align: right;">Aksi</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="hb in completedDraftList"
                  :key="hb.id"
                  class="draft-row clickable-row"
                  @click="openEventDetailFromDraft(hb)"
                >
                  <td>
                    <div class="draft-date-badge">
                      <span class="cal-icon">📅</span>
                      <strong>{{ formatDateIndo(hb.date) }}</strong>
                    </div>
                    <small class="text-muted">{{ hb.id }}</small>
                  </td>
                  <td>
                    <div class="draft-customer-cell">
                      <strong>👤 {{ hb.customerName }}</strong>
                      <small v-if="hb.customerPhone" class="text-phone">{{ hb.customerPhone }}</small>
                    </div>
                  </td>
                  <td>
                    <div class="draft-event-name">
                      <strong>{{ hb.eventName }}</strong>
                      <span class="cat-micro-pill" :class="hb.category">
                        {{ hb.category === 'dekor' ? '🌸 Dekor' : hb.category === 'catering' ? '🍽️ Catering' : '💍 Wedding' }}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span class="venue-text">{{ hb.location }}</span>
                  </td>
                  <td>
                    <div class="draft-desc-cell">
                      <strong class="pkg-name-highlight">{{ hb.packageName }}</strong>
                      <small class="draft-price-text">{{ formatRupiah(hb.packagePrice) }}</small>
                    </div>
                  </td>
                  <td>
                    <div class="status-stack-cal">
                      <span class="status-badge-cal selesai">✓ Selesai</span>
                      <span class="payment-badge-cal" :class="hb.paymentStatus">{{ paymentLabel(hb.paymentStatus) }}</span>
                    </div>
                  </td>
                  <td style="text-align: right;" @click.stop>
                    <button class="btn-view-draft-detail" @click="openEventDetailFromDraft(hb)">
                      Detail ➔
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- MAIN CALENDAR CONTAINER -->
    <div class="calendar-container-panel">
      <!-- CALENDAR CONTROLS & CATEGORY TABS -->
      <div class="calendar-top-bar">
        <!-- CATEGORY TABS -->
        <div class="category-tabs">
          <button class="tab-btn" :class="{ active: selectedCategory === 'semua' }" @click="selectedCategory = 'semua'">
            🌐 Semua Kategori
          </button>
          <button class="tab-btn" :class="{ active: selectedCategory === 'dekor' }" @click="selectedCategory = 'dekor'">
            🌸 Dekorasi
          </button>
          <button class="tab-btn" :class="{ active: selectedCategory === 'catering' }" @click="selectedCategory = 'catering'">
            🍽️ Catering
          </button>
        </div>

        <!-- MONTH SWITCHER -->
        <div class="month-nav-controls">
          <button class="btn-nav-month" title="Bulan Sebelumnya" @click="prevMonth">‹</button>
          <h3 class="current-month-display">{{ currentMonthLabel }}</h3>
          <button class="btn-nav-month" title="Bulan Berikutnya" @click="nextMonth">›</button>
          <button class="btn-today" @click="goToToday">Bulan Ini</button>
        </div>
      </div>

      <!-- LEGEND BAR -->
      <div class="legend-bar">
        <span class="legend-item"><i class="dot green"></i> Tersedia (Bisa Dipesan)</span>
        <span class="legend-item"><i class="dot gold"></i> Terisi (Ada Acara)</span>
        <span class="legend-item"><i class="dot orange"></i> Slot Penuh (Maks. 2 Acara)</span>
        <span class="legend-item"><i class="dot red"></i> Diblokir Admin (Ditutup)</span>
      </div>

      <!-- CALENDAR GRID -->
      <div class="calendar-main-grid">
        <!-- WEEKDAY HEADERS -->
        <div class="calendar-weekdays-row">
          <span v-for="d in ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']" :key="d" class="weekday-col">
            {{ d }}
          </span>
        </div>

        <!-- DAY CELLS -->
        <div class="calendar-days-cells">
          <div
            v-for="(dayItem, idx) in calendarDaysGrid"
            :key="idx"
            class="day-cell"
            :class="{
              muted: dayItem.muted,
              today: dayItem.isToday,
              blocked: dayItem.isBlocked,
              booked: dayItem.eventCount > 0,
              full: dayItem.status === 'penuh',
              selected: selectedDateObj?.dateStr === dayItem.dateStr
            }"
            @click="selectDateCell(dayItem)"
          >
            <!-- CELL HEADER (DAY NUMBER & BADGE) -->
            <div class="cell-top">
              <span class="cell-day-num" :class="{ 'num-today': dayItem.isToday }">{{ dayItem.day }}</span>
              <span v-if="dayItem.isToday" class="today-pill">Hari Ini</span>
              <span v-if="dayItem.isBlocked" class="block-mini-pill">🔒 Blokir</span>
            </div>

            <!-- CELL EVENTS PREVIEW -->
            <div v-if="!dayItem.muted" class="cell-events-list">
              <!-- BLOCKED BADGE -->
              <div v-if="dayItem.isBlocked" class="blocked-alert-pill" :title="dayItem.blocks[0]?.reason">
                <span>
                  ⛔ {{ dayItem.blocks.length >= 3 ? 'SEMUA' : dayItem.blocks.map((b) => b.category.toUpperCase()).join(' & ') }} DITUTUP
                </span>
              </div>

              <!-- EVENTS PILLS -->
              <div
                v-for="ev in dayItem.events.slice(0, 2)"
                :key="ev.id"
                class="event-pill"
                :class="ev.category"
                :title="`${ev.eventName} (${ev.packageName})`"
              >
                <span class="ev-dot"></span>
                <span class="ev-title">{{ ev.eventName }}</span>
              </div>

              <div v-if="dayItem.events.length > 2" class="more-events-count">
                +{{ dayItem.events.length - 2 }} acara lainnya
              </div>

              <!-- AVAILABLE HINT IF EMPTY -->
              <div v-if="!dayItem.isBlocked && !dayItem.events.length" class="available-hint">
                <span>Tersedia</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- TABEL REKAP BLOKIR TANGGAL AKTIF & BUKA BLOKIR (PRD 5.4) -->
    <div class="panel blocks-summary-panel">
      <div class="panel-heading">
        <div>
          <span class="section-eyebrow">ACTIVE CALENDAR BLOCKS</span>
          <h3>Daftar Tanggal yang Sedang Diblokir Admin</h3>
        </div>
        <button class="btn-secondary" @click="openQuickBlockModal()">
          + Tambah Blokir Baru
        </button>
      </div>

      <div v-if="groupedCalendarBlocks.length" class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Kategori Terblokir</th>
              <th>Alasan Pemblokiran</th>
              <th>Dibuat Tanggal</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="blk in groupedCalendarBlocks" :key="blk.date">
              <td>
                <strong class="text-gold">📅 {{ formatDateIndo(blk.date) }}</strong>
              </td>
              <td>
                <span v-if="blk.categories.length >= 3 || blk.categories.includes('semua')" class="cat-pill semua">
                  SEMUA KATEGORI
                </span>
                <div v-else style="display: flex; gap: 4px; flex-wrap: wrap;">
                  <span v-for="cat in blk.categories" :key="cat" class="cat-pill" :class="cat">
                    {{ cat.toUpperCase() }}
                  </span>
                </div>
              </td>
              <td>
                <span class="block-reason">{{ blk.reason }}</span>
              </td>
              <td>
                <small class="text-muted">{{ formatDateIndo(blk.createdAt) }}</small>
              </td>
              <td class="text-right">
                <button class="btn-unblock" title="Buka kembali tanggal agar bisa dipesan" @click="unblockDateGroup(blk)">
                  🔓 Buka Blokir
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="empty-blocks-note">
        <span>✓ Tidak ada tanggal yang diblokir saat ini. Seluruh jadwal terbuka sesuai ketersediaan.</span>
      </div>
    </div>

    <!-- ==================== DRAWER / MODAL DETAIL SLOT TANGGAL ==================== -->
    <div v-if="isDateDrawerOpen && selectedDateObj" class="modal-backdrop" @click.self="isDateDrawerOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">DETAIL JADWAL ACARA</span>
            <h3 class="modal-title">📅 {{ formatDateIndo(selectedDateObj.dateStr) }}</h3>
          </div>
          <button class="modal-close" @click="isDateDrawerOpen = false">✕</button>
        </div>

        <div class="modal-body">
          <!-- STATUS KETERSEDIAAN BOX -->
          <div class="slot-status-box" :class="selectedDateObj.status">
            <div class="status-box-header">
              <span class="status-title-icon">
                {{ selectedDateObj.isBlocked ? '⛔' : selectedDateObj.status === 'penuh' ? '⚠️' : '✓' }}
              </span>
              <div>
                <strong>Status Tanggal: {{ selectedDateObj.isBlocked ? 'DIBLOKIR ADMIN' : selectedDateObj.status === 'penuh' ? 'SLOT PENUH (2/2 ACARA)' : selectedDateObj.eventCount > 0 ? 'TERISI SEBAGIAN' : 'TERSEDIA UNTUK DIPESAN' }}</strong>
                <p>Kategori: {{ selectedCategory.toUpperCase() }}</p>
              </div>
            </div>
          </div>

          <!-- JIKA DIBLOKIR -->
          <div v-if="selectedDateObj.isBlocked" class="blocked-info-card">
            <h4>Alasan Pemblokiran Tanggal Ini:</h4>
            <div v-for="b in selectedDateObj.blocks" :key="b.id" class="block-reason-row">
              <p>• <strong>{{ b.category.toUpperCase() }}</strong>: "{{ b.reason }}"</p>
              <button class="btn-unblock-sm" @click="unblockDate(b.id)">
                🔓 Buka Blokir
              </button>
            </div>
          </div>

          <!-- DAFTAR ACARA DI TANGGAL INI -->
          <div class="date-events-section">
            <h4 class="section-subtitle">Daftar Acara Booking ({{ selectedDateObj.events.length }} Acara):</h4>

            <div v-if="selectedDateObj.events.length" class="events-timeline">
              <div v-for="ev in selectedDateObj.events" :key="ev.id" class="event-detail-card">
                <div class="event-card-top">
                  <strong class="ev-name">{{ ev.eventName }}</strong>
                  <div style="display: flex; gap: 6px; align-items: center;">
                    <span v-if="ev.status" class="status-badge-cal" :class="ev.status">{{ statusLabel(ev.status) }}</span>
                    <span class="cat-pill" :class="ev.category">{{ ev.category === 'dekor' ? '🌸 DEKORASI' : ev.category === 'catering' ? '🍽️ CATERING' : '💍 WEDDING' }}</span>
                  </div>
                </div>
                <div class="event-card-body">
                  <div class="ev-info-line">👤 Pemesan: <strong>{{ ev.customerName }}</strong> <span v-if="ev.customerPhone">({{ ev.customerPhone }})</span></div>
                  <div class="ev-info-line">📦 Paket: <strong>{{ ev.packageName }}</strong> <span v-if="ev.packagePrice" class="text-price">({{ formatRupiah(ev.packagePrice) }})</span></div>
                  <div class="ev-info-line">📍 Lokasi: {{ ev.location }}</div>
                  
                  <!-- PERTANYAAN KHUSUS SESUAI FORM CLIENT PRD 4.5 -->
                  <div v-if="ev.category === 'dekor' && ev.formData?.decorArea" class="ev-info-line text-purple">
                    📐 Ukuran / Area Dekor: <strong>{{ ev.formData.decorArea }}</strong>
                  </div>

                  <!-- FOTO / DESAIN DEKORASI TERPILIH -->
                  <div v-if="ev.category === 'dekor' && ev.formData?.decorImage" class="ev-decor-preview-block">
                    <span class="ev-decor-preview-title">🖼️ Desain / Foto Dekorasi Terpilih:</span>
                    <div class="ev-decor-thumb-box" title="Klik untuk memperbesar gambar" @click="previewFullImage(ev.formData.decorImage)">
                      <img :src="ev.formData.decorImage" alt="Desain Dekorasi" class="ev-decor-drawer-img" />
                      <div class="thumb-hover-overlay">
                        <span>🔍 Klik Perbesar</span>
                      </div>
                    </div>
                  </div>
                  <div v-if="ev.category === 'catering'" class="ev-catering-tags">
                    <span v-if="ev.guestCount" class="tag-pill-catering">👥 {{ ev.guestCount }} Porsi</span>
                    <span v-if="ev.formData?.servingTime" class="tag-pill-catering">⏰ Penyajian: {{ ev.formData.servingTime }} WIB</span>
                  </div>

                  <div v-if="ev.packageDescription" class="ev-desc-box">
                    <span class="ev-desc-title">Rincian / Isi Paket:</span>
                    <p class="ev-desc-text">{{ ev.packageDescription }}</p>
                  </div>
                  <div v-if="ev.notes && ev.notes !== ev.packageDescription" class="ev-notes-box">
                    <span class="ev-notes-title">Catatan Khusus:</span>
                    <p class="ev-notes-text">{{ ev.notes }}</p>
                  </div>

                  <div class="ev-drawer-actions">
                    <button
                      v-if="ev.status && ev.status !== 'selesai' && ev.status !== 'dibatalkan'"
                      type="button"
                      class="btn-complete-cal highlighted"
                      :disabled="completingOrderId === (ev._id || ev.id)"
                      @click="markOrderCompleted(ev)"
                    >
                      {{ completingOrderId === (ev._id || ev.id) ? '...' : '✓ Tandai Selesai' }}
                    </button>
                    <button
                      type="button"
                      class="btn-view-draft-detail"
                      @click="isDateDrawerOpen = false; emit('open-order', { rawId: ev._id, id: ev.id })"
                    >
                      Buka di Kelola Pesanan ➔
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="empty-events-box">
              <span>Tidak ada acara booking pada tanggal ini. Slot masih kosong dan dapat dipesan.</span>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button v-if="!selectedDateObj.isBlocked" class="btn-block-action" @click="openQuickBlockModal(selectedDateObj.dateStr); isDateDrawerOpen = false;">
            🔒 Blokir Tanggal Ini
          </button>
          <button class="btn-secondary" @click="isDateDrawerOpen = false">
            Tutup
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL FORM BLOKIR TANGGAL (PRD 5.4) ==================== -->
    <div v-if="isBlockModalOpen" class="modal-backdrop" @click.self="isBlockModalOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">PENGATURAN KETERSEDIAAN</span>
            <h3 class="modal-title">Blokir Tanggal Acara</h3>
          </div>
          <button class="modal-close" @click="isBlockModalOpen = false">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="saveBlockDate">
          <div class="info-alert-box">
            <span>ℹ️</span>
            <p>
              Sesuai PRD Poin 5.4 & 6.2: Admin dapat memblokir tanggal per kategori (misalnya karena ada acara besar,
              gedung penuh, atau libur tim). Tanggal yang diblokir otomatis <strong>tidak dapat dipilih pelanggan</strong> di katalog website.
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">Tanggal yang Ingin Diblokir <span class="req">*</span></label>
            <input v-model="blockForm.date" type="date" :min="todayDateStr" class="form-control" required />
          </div>

          <div class="form-group">
            <label class="form-label">Kategori Layanan yang Ditutup <span class="req">*</span></label>
            <select v-model="blockForm.category" class="form-control" required>
              <option value="semua">Semua Kategori (Tutup Total)</option>
              <option value="dekor">Hanya Dekorasi</option>
              <option value="catering">Hanya Catering</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Alasan Pemblokiran (Opsional)</label>
            <textarea
              v-model="blockForm.reason"
              rows="3"
              class="form-control"
              placeholder="Contoh: Acara Akbar Pernikahan VIP 1.500 Tamu di Graha Saba / Libur Bersama Karyawan..."
            ></textarea>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-cancel" @click="isBlockModalOpen = false">Batal</button>
            <button type="submit" class="btn-danger">
              🔒 Konfirmasi Blokir Tanggal
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL CETAK JADWAL & DOWNLOAD PDF ==================== -->
    <div v-if="isPrintModalOpen" class="modal-backdrop print-schedule-backdrop" @click.self="isPrintModalOpen = false">
      <div class="modal-box print-schedule-modal">
        <!-- TOPBAR KONTROL (TIDAK IKUT TERCETAK) -->
        <div class="print-modal-topbar no-print">
          <div class="print-topbar-left">
            <span class="modal-eyebrow">CETAK &amp; EXPORT PDF JADWAL KERJA</span>
            <h3 class="modal-title">Pratinjau Jadwal Dekorasi &amp; Catering</h3>
          </div>
          <div class="print-topbar-actions">
            <button type="button" class="btn-print-pdf" @click="executePrintSchedule">
              🖨️ Cetak / Download PDF
            </button>
            <button type="button" class="modal-close" @click="isPrintModalOpen = false">✕</button>
          </div>
        </div>

        <!-- FILTER OPSI KATEGORI & PERIODE (TIDAK IKUT TERCETAK) -->
        <div class="print-filter-bar no-print">
          <div class="print-option-group">
            <label>Pilih Jenis Jadwal:</label>
            <div class="print-option-pills">
              <button
                type="button"
                class="print-pill-btn"
                :class="{ active: printCategoryOption === 'dekor' }"
                @click="printCategoryOption = 'dekor'"
              >
                🌸 Dekorasi
              </button>
              <button
                type="button"
                class="print-pill-btn"
                :class="{ active: printCategoryOption === 'catering' }"
                @click="printCategoryOption = 'catering'"
              >
                🍽️ Catering
              </button>
              <button
                type="button"
                class="print-pill-btn"
                :class="{ active: printCategoryOption === 'semua' }"
                @click="printCategoryOption = 'semua'"
              >
                📋 Dekorasi &amp; Catering
              </button>
            </div>
          </div>

          <div class="print-option-group">
            <label>Rentang Data Jadwal:</label>
            <select v-model="printScopeOption" class="print-scope-select">
              <option value="bulan_aktif">Bulan Kalender ({{ currentMonthLabel }})</option>
              <option value="semua_aktif">Semua Jadwal Aktif (Belum Selesai)</option>
              <option value="termasuk_selesai">Semua Jadwal (Termasuk Selesai)</option>
            </select>
          </div>
        </div>

        <!-- AREA LEMBAR CETAK / PDF -->
        <div id="printable-schedule-content" class="printable-schedule-sheet">
          <header class="print-sheet-header">
            <div>
              <h2>KALILA WEDDING ORGANIZER</h2>
              <p>Jadwal Operasional Layanan Dekorasi &amp; Catering</p>
            </div>
            <div class="print-sheet-meta">
              <div>
                <strong>Kategori:</strong>
                {{
                  printCategoryOption === 'dekor'
                    ? 'Dekorasi'
                    : printCategoryOption === 'catering'
                      ? 'Catering'
                      : 'Dekorasi & Catering'
                }}
              </div>
              <div>
                <strong>Periode:</strong>
                {{
                  printScopeOption === 'bulan_aktif'
                    ? currentMonthLabel
                    : printScopeOption === 'semua_aktif'
                      ? 'Semua Jadwal Aktif'
                      : 'Semua Jadwal (Aktif & Selesai)'
                }}
              </div>
              <div><strong>Dicetak:</strong> {{ formatDateIndo(todayDateStr) }}</div>
            </div>
          </header>

          <!-- BAGIAN 1: JADWAL DEKORASI -->
          <section v-if="printCategoryOption !== 'catering'" class="print-schedule-section">
            <div class="print-section-title">
              <span>🌸 JADWAL LAYANAN DEKORASI</span>
              <small>{{ printDekorRows.length }} Jadwal</small>
            </div>

            <table v-if="printDekorRows.length" class="print-schedule-table">
              <thead>
                <tr>
                  <th style="width: 36px; text-align: center;">No.</th>
                  <th style="width: 118px;">Tanggal</th>
                  <th style="width: 78px;">Hari</th>
                  <th style="width: 150px;">Nama Pemesan</th>
                  <th style="width: 85px;">Jenis</th>
                  <th style="width: 165px;">Venue</th>
                  <th>Rincian (Isi Paket)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(ev, idx) in printDekorRows" :key="'p-dekor-' + ev.id">
                  <td style="text-align: center; font-weight: 700;">{{ idx + 1 }}</td>
                  <td><strong>{{ ev.dateFormatted }}</strong></td>
                  <td>{{ ev.dayName }}</td>
                  <td>
                    <strong>{{ ev.customerName }}</strong>
                    <div v-if="ev.eventName" class="print-sub">{{ ev.eventName }}</div>
                    <div v-if="ev.customerPhone" class="print-sub">{{ ev.customerPhone }}</div>
                  </td>
                  <td><span class="print-jenis-badge dekor">Dekorasi</span></td>
                  <td>{{ ev.location || '-' }}</td>
                  <td>
                    <strong>{{ ev.packageName }}</strong>
                    <div v-if="ev.formData?.decorArea" class="print-sub">
                      Area/Panjang: {{ ev.formData.decorArea }}
                    </div>
                    <div v-if="ev.packageDescription" class="print-desc-lines">
                      {{ ev.packageDescription }}
                    </div>
                    <div v-if="ev.notes && ev.notes !== ev.packageDescription" class="print-sub">
                      Catatan: {{ ev.notes }}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-else class="print-empty-note">Tidak ada jadwal Dekorasi untuk periode yang dipilih.</p>
          </section>

          <!-- BAGIAN 2: JADWAL CATERING -->
          <section v-if="printCategoryOption !== 'dekor'" class="print-schedule-section">
            <div class="print-section-title catering">
              <span>🍽️ JADWAL LAYANAN CATERING</span>
              <small>{{ printCateringRows.length }} Jadwal</small>
            </div>

            <table v-if="printCateringRows.length" class="print-schedule-table">
              <thead>
                <tr>
                  <th style="width: 36px; text-align: center;">No.</th>
                  <th style="width: 118px;">Tanggal</th>
                  <th style="width: 78px;">Hari</th>
                  <th style="width: 150px;">Nama Pemesan</th>
                  <th style="width: 85px;">Jenis</th>
                  <th style="width: 165px;">Venue</th>
                  <th>Rincian (Isi Paket &amp; Jumlah Porsi / Pax)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(ev, idx) in printCateringRows" :key="'p-cat-' + ev.id">
                  <td style="text-align: center; font-weight: 700;">{{ idx + 1 }}</td>
                  <td><strong>{{ ev.dateFormatted }}</strong></td>
                  <td>{{ ev.dayName }}</td>
                  <td>
                    <strong>{{ ev.customerName }}</strong>
                    <div v-if="ev.eventName" class="print-sub">{{ ev.eventName }}</div>
                    <div v-if="ev.customerPhone" class="print-sub">{{ ev.customerPhone }}</div>
                  </td>
                  <td><span class="print-jenis-badge catering">Catering</span></td>
                  <td>{{ ev.location || '-' }}</td>
                  <td>
                    <div v-if="ev.prasmananName" class="print-catering-line">
                      <strong>Prasmanan: {{ ev.prasmananName }}</strong>
                      <span v-if="ev.prasmananPortions" class="print-pax-tag">
                        — {{ ev.prasmananPortions }} pax
                      </span>
                    </div>
                    <div
                      v-for="(st, sIdx) in ev.stalls"
                      :key="'p-st-' + sIdx"
                      class="print-catering-line"
                    >
                      <strong>Stall: {{ st.packageName }}</strong>
                      <span v-if="st.portions" class="print-pax-tag">
                        — {{ st.portions }} pax
                      </span>
                    </div>
                    <div v-if="!ev.prasmananName && !ev.stalls.length" class="print-catering-line">
                      <strong>{{ ev.packageName }}</strong>
                      <span v-if="ev.guestCount" class="print-pax-tag">— {{ ev.guestCount }} pax</span>
                    </div>
                    <div v-if="ev.guestCount" class="print-sub">
                      Total Kuantitas: <strong>{{ ev.guestCount }} Porsi / Pax</strong>
                      <span v-if="ev.formData?.servingTime"> | Jam Saji: {{ ev.formData.servingTime }} WIB</span>
                    </div>
                    <div v-if="ev.packageDescription" class="print-desc-lines">
                      {{ ev.packageDescription }}
                    </div>
                    <div v-if="ev.notes && ev.notes !== ev.packageDescription" class="print-sub">
                      Catatan: {{ ev.notes }}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-else class="print-empty-note">Tidak ada jadwal Catering untuk periode yang dipilih.</p>
          </section>
        </div>
      </div>
    </div>

    <!-- ==================== LIGHTBOX MODAL PREVIEW FOTO DEKORASI ==================== -->
    <div v-if="fullImageUrl" class="modal-backdrop lightbox-backdrop" @click="fullImageUrl = ''">
      <div class="lightbox-modal-content" @click.stop>
        <button class="lightbox-close-btn" title="Tutup Pratinjau" @click="fullImageUrl = ''">✕</button>
        <img :src="fullImageUrl" alt="Foto Dekorasi Penuh" class="lightbox-img" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.kelola-kalender-view {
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

.toast-notification.error {
  border-color: #ef4444;
  background: #fef2f2;
  color: #991b1b;
  box-shadow: 0 10px 25px rgba(239, 68, 68, 0.15);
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

.btn-secondary {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: #f8fafc;
  border-color: #94a3b8;
  color: #0f172a;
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

.btn-danger {
  background: #ef4444;
  color: white;
  border: 0;
  border-radius: 8px;
  padding: 10px 18px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.2);
  transition: all 0.2s;
}

.btn-danger:hover {
  background: #dc2626;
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
.pill-icon.purple { background: linear-gradient(135deg, #8b5cf6, #a78bfa); box-shadow: 0 4px 12px rgba(139, 92, 246, 0.25); }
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
  margin: 2px 0;
  line-height: 1.1;
}

.pill-sub {
  font-size: 11px;
  color: #94a3b8;
}

.text-gold { color: #6366f1 !important; }
.text-purple { color: #8b5cf6 !important; }
.text-green { color: #10b981 !important; }
.text-red { color: #ef4444 !important; }

/* CALENDAR CONTAINER */
.calendar-container-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.calendar-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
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

.month-nav-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.current-month-display {
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  min-width: 170px;
  text-align: center;
}

.btn-nav-month {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  color: #334155;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  font-size: 18px;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: all 0.2s;
}

.btn-nav-month:hover {
  background: #6366f1;
  color: #ffffff;
  border-color: #6366f1;
}

.btn-today {
  background: transparent;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.btn-today:hover {
  background: #f1f5f9;
  color: #0f172a;
}

/* LEGEND BAR */
.legend-bar {
  display: flex;
  justify-content: flex-end;
  gap: 18px;
  font-size: 11px;
  color: #64748b;
  border-top: 1px solid #f1f5f9;
  border-bottom: 1px solid #f1f5f9;
  padding: 10px 0;
  flex-wrap: wrap;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.dot.green { background: #10b981; }
.dot.gold { background: #6366f1; }
.dot.orange { background: #f59e0b; }
.dot.red { background: #ef4444; }

/* CALENDAR GRID */
.calendar-main-grid {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.calendar-weekdays-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
  text-align: center;
  padding-bottom: 6px;
}

.weekday-col {
  font-size: 11px;
  color: #64748b;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.calendar-days-cells {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
}

.day-cell {
  min-height: 100px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  transition: all 0.2s;
  overflow: hidden;
}

.day-cell:hover:not(.muted) {
  border-color: #6366f1;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.1);
  transform: translateY(-1px);
}

.day-cell.muted {
  opacity: 0.35;
  background: #f8fafc;
  cursor: default;
}

.day-cell.today {
  border-color: #6366f1;
  background: #eef2ff;
}

.day-cell.blocked {
  background: #fef2f2;
  border-color: #fecaca;
}

.day-cell.selected {
  outline: 2px solid #6366f1;
  outline-offset: -1px;
}

.cell-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.cell-day-num {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
}

.num-today {
  background: #6366f1;
  color: #ffffff;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
}

.today-pill {
  font-size: 9px;
  background: #e0e7ff;
  color: #4338ca;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 700;
}

.block-mini-pill {
  font-size: 9px;
  background: #fee2e2;
  color: #b91c1c;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 700;
}

.cell-events-list {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: auto;
}

.blocked-alert-pill {
  background: #fee2e2;
  color: #b91c1c;
  font-size: 9px;
  font-weight: 700;
  padding: 3px 6px;
  border-radius: 4px;
  text-align: center;
}

.event-pill {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #f8fafc;
  border-radius: 4px;
  padding: 3px 6px;
  font-size: 10px;
  color: #0f172a;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.event-pill.wedding { border-left: 3px solid #8b5cf6; }
.event-pill.catering { border-left: 3px solid #10b981; }
.event-pill.dekor { border-left: 3px solid #f59e0b; }

.ev-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #6366f1;
  flex-shrink: 0;
}

.ev-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
}

.more-events-count {
  font-size: 9px;
  color: #6366f1;
  font-weight: 600;
  text-align: right;
}

.available-hint {
  font-size: 9px;
  color: #94a3b8;
  text-align: right;
  margin-top: auto;
}

/* BLOCKS SUMMARY PANEL */
.blocks-summary-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 20px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.table-wrapper {
  overflow-x: auto;
  margin-top: 10px;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

th {
  padding: 12px 14px;
  font-size: 11px;
  letter-spacing: 0.5px;
  color: #64748b;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  font-weight: 600;
}

td {
  padding: 12px 14px;
  font-size: 12px;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
}

.cat-pill {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-block;
}

.cat-pill.dekor { background: #fed7aa; color: #9a3412; }
.cat-pill.catering { background: #bbf7d0; color: #166534; }
.cat-pill.wedding { background: #e9d5ff; color: #6b21a8; }
.cat-pill.semua { background: #e0e7ff; color: #4338ca; }

.block-reason {
  color: #0f172a;
  font-weight: 500;
}

.btn-unblock {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-unblock:hover {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #fca5a5;
}

.empty-blocks-note {
  text-align: center;
  padding: 20px;
  font-size: 12px;
  color: #10b981;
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
  padding: 18px 22px;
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
  margin: 3px 0 0;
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
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.modal-footer {
  padding: 14px 20px;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

/* SLOT STATUS CARD */
.slot-status-box {
  border-radius: 10px;
  padding: 14px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.slot-status-box.diblokir {
  background: #fef2f2;
  border-color: #fecaca;
}

.status-box-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-title-icon { font-size: 24px; }

.status-box-header strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.status-box-header p {
  margin: 2px 0 0;
  font-size: 11px;
  color: #64748b;
}

.blocked-info-card {
  background: #fee2e2;
  border: 1px dashed #ef4444;
  border-radius: 8px;
  padding: 10px 12px;
}

.blocked-info-card h4 {
  font-size: 12px;
  color: #b91c1c;
  margin: 0 0 6px;
}

.block-reason-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #334155;
}

.btn-unblock-sm {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #b91c1c;
  border-radius: 4px;
  padding: 3px 8px;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.section-subtitle {
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 8px;
}

.events-timeline {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.event-detail-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
}

.event-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.ev-name {
  color: #0f172a;
  font-size: 13px;
  font-weight: 700;
}

.event-card-body {
  font-size: 11px;
  color: #64748b;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.empty-events-box {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  padding: 16px;
  text-align: center;
  font-size: 12px;
  color: #64748b;
}

.btn-block-action {
  background: #fee2e2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-block-action:hover {
  background: #ef4444;
  color: white;
}

/* FORM CONTROLS */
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

/* RESPONSIVE */
@media (max-width: 900px) {
  .stats-overview { grid-template-columns: repeat(2, 1fr); }
  .day-cell { min-height: 80px; }
}

@media (max-width: 600px) {
  .view-header { flex-direction: column; align-items: flex-start; }
  .stats-overview { grid-template-columns: 1fr; }
  .calendar-top-bar { flex-direction: column; align-items: stretch; }
  .day-cell { min-height: 65px; padding: 4px; }
  .event-pill { font-size: 8px; }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ADD SCHEDULE MODAL EXTRA STYLES */
.modal-lg {
  max-width: 680px;
}

.category-toggle-pills {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.cat-pill-opt {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}

.cat-pill-opt:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
  color: #0f172a;
}

.cat-pill-opt.active {
  background: #ede9fe;
  color: #6366f1;
  border-color: #818cf8;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.15);
}

.form-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.price-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-prefix {
  position: absolute;
  left: 12px;
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  pointer-events: none;
}

.price-control {
  padding-left: 36px !important;
}

.field-hint-price {
  font-size: 11px;
  font-weight: 600;
  color: #6366f1;
  margin-top: 2px;
  display: block;
}

.checkbox-group-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 16px;
  margin-top: 4px;
}

.styled-checkbox-label {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  cursor: pointer;
}

.styled-checkbox {
  width: 18px;
  height: 18px;
  accent-color: #6366f1;
  margin-top: 2px;
}

.styled-checkbox-label span {
  display: flex;
  flex-direction: column;
}

.styled-checkbox-label strong {
  font-size: 13px;
  color: #0f172a;
}

.styled-checkbox-label small {
  font-size: 11.5px;
  color: #64748b;
}

.btn-primary-sm {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: white;
  border: none;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.25);
}

.btn-primary-sm:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.text-price {
  color: #059669;
  font-weight: 600;
}

.ev-desc-box {
  margin-top: 6px;
  padding: 8px 10px;
  background: #ffffff;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.ev-desc-title {
  display: block;
  font-size: 10.5px;
  font-weight: 700;
  color: #6366f1;
  margin-bottom: 2px;
  text-transform: uppercase;
}

.ev-desc-text {
  font-size: 11px;
  color: #334155;
  margin: 0;
  line-height: 1.4;
  white-space: pre-line;
}

/* CATEGORY SPECIFIC BOXES (PRD 4.5) */
.category-specific-box {
  border-radius: 12px;
  padding: 16px;
  margin: 8px 0 16px;
  transition: all 0.2s ease;
}

.dekor-box {
  background: #faf5ff;
  border: 1px solid #e9d5ff;
}

.catering-box {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}

.specific-box-header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.specific-icon {
  font-size: 20px;
  line-height: 1.2;
}

.specific-box-header strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.dekor-box .specific-box-header strong {
  color: #6d28d9;
}

.catering-box .specific-box-header strong {
  color: #15803d;
}

.specific-box-header small {
  font-size: 11.5px;
  color: #64748b;
}

.field-hint {
  font-size: 11px;
  color: #64748b;
  margin-top: 3px;
  display: block;
}

.mt-3 {
  margin-top: 12px;
}

.text-purple {
  color: #7c3aed !important;
}

.ev-catering-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 4px 0;
}

.tag-pill-catering {
  background: #dcfce7;
  color: #15803d;
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid #bbf7d0;
}

.ev-notes-box {
  margin-top: 6px;
  padding: 8px 10px;
  background: #fffbeb;
  border-radius: 6px;
  border: 1px solid #fde68a;
}

.ev-notes-title {
  display: block;
  font-size: 10.5px;
  font-weight: 700;
  color: #b45309;
  margin-bottom: 2px;
  text-transform: uppercase;
}

.ev-notes-text {
  font-size: 11px;
  color: #78350f;
  margin: 0;
  line-height: 1.4;
}

/* ==================== DECORATION IMAGE UPLOAD & PREVIEW STYLES ==================== */
.img-mode-selector {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.img-mode-tab {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 12px;
  font-size: 11.5px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  transition: all 0.2s ease;
}

.img-mode-tab:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.img-mode-tab.active {
  background: #ede9fe;
  color: #7c3aed;
  border-color: #a78bfa;
}

.file-input-hidden {
  display: none;
}

.img-dropzone {
  border: 2px dashed #c4b5fd;
  background: #ffffff;
  border-radius: 10px;
  padding: 16px;
  text-align: center;
  transition: all 0.2s ease;
  cursor: pointer;
}

.img-dropzone:hover {
  border-color: #7c3aed;
  background: #faf5ff;
}

.dropzone-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}

.dropzone-icon {
  font-size: 26px;
  line-height: 1;
}

.dropzone-title {
  font-size: 13px;
  font-weight: 600;
  color: #4338ca;
}

.dropzone-hint {
  font-size: 11px;
  color: #64748b;
}

.url-input-wrap {
  display: flex;
  gap: 8px;
}

.btn-apply-url {
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
}

.btn-apply-url:hover {
  background: #4f46e5;
}

.decor-img-preview-card {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.preview-thumb-wrap {
  position: relative;
  width: 90px;
  height: 65px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  cursor: pointer;
  flex-shrink: 0;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.2s;
}

.preview-thumb-wrap:hover .preview-img {
  transform: scale(1.06);
}

.preview-zoom-badge {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(15, 23, 42, 0.7);
  color: white;
  font-size: 8.5px;
  font-weight: 600;
  text-align: center;
  padding: 2px 0;
  pointer-events: none;
}

.preview-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
}

.preview-badge-status {
  font-size: 12px;
  font-weight: 700;
  color: #059669;
}

.preview-subtext {
  font-size: 11px;
  color: #64748b;
  margin: 0;
}

.preview-action-row {
  margin-top: 4px;
}

.btn-remove-preview {
  background: #fee2e2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-remove-preview:hover {
  background: #fca5a5;
  color: #7f1d1d;
}

/* DRAWER IMAGE PREVIEW */
.ev-decor-preview-block {
  margin-top: 8px;
  padding: 10px 12px;
  background: #ffffff;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.ev-decor-preview-title {
  display: block;
  font-size: 11px;
  font-weight: 700;
  color: #7c3aed;
  margin-bottom: 6px;
  text-transform: uppercase;
}

.ev-decor-thumb-box {
  position: relative;
  width: 100%;
  height: 150px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
  cursor: pointer;
}

.ev-decor-drawer-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.thumb-hover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s ease;
  color: white;
  font-size: 12px;
  font-weight: 600;
}

.ev-decor-thumb-box:hover .thumb-hover-overlay {
  opacity: 1;
}

.ev-decor-thumb-box:hover .ev-decor-drawer-img {
  transform: scale(1.04);
}

/* LIGHTBOX MODAL */
.lightbox-backdrop {
  z-index: 99999 !important;
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.lightbox-modal-content {
  position: relative;
  max-width: 90vw;
  max-height: 85vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lightbox-img {
  max-width: 100%;
  max-height: 85vh;
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  border: 2px solid rgba(255, 255, 255, 0.15);
}

.lightbox-close-btn {
  position: absolute;
  top: -44px;
  right: 0;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: #ffffff;
  font-size: 22px;
  font-weight: 700;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.lightbox-close-btn:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: scale(1.1);
}

/* ==================== INTERACTIVE STAT PILLS & DRAFT LIST ==================== */
.stat-pill.clickable {
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}

.stat-pill.clickable:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(99, 102, 241, 0.12);
  border-color: #cbd5e1;
}

.stat-pill.active-purple {
  border-color: #8b5cf6 !important;
  background: linear-gradient(135deg, #ffffff, #faf5ff) !important;
  box-shadow: 0 6px 20px rgba(139, 92, 246, 0.18) !important;
}

.stat-pill.active-green {
  border-color: #10b981 !important;
  background: linear-gradient(135deg, #ffffff, #f0fdf4) !important;
  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.18) !important;
}

.pill-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.active-badge-dot {
  font-size: 9.5px;
  font-weight: 700;
  color: #7c3aed;
  background: #ede9fe;
  padding: 1px 6px;
  border-radius: 4px;
  white-space: nowrap;
}

.active-badge-dot.green {
  color: #059669;
  background: #dcfce7;
}

/* DRAFT LIST PANEL */
.draft-list-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 2px 12px rgba(15, 23, 42, 0.04);
}

.draft-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.draft-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.draft-badge {
  font-size: 11px;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 6px;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.draft-badge.dekor {
  background: #ede9fe;
  color: #6d28d9;
  border: 1px solid #ddd6fe;
}

.draft-badge.catering {
  background: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.draft-main-title {
  font-size: 17px;
  font-weight: 800;
  color: #0f172a;
  margin: 0;
  letter-spacing: -0.2px;
}

.draft-sub-desc {
  font-size: 12px;
  color: #64748b;
  margin: 3px 0 0;
}

.draft-actions-wrap {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.draft-toggle-tabs {
  display: flex;
  gap: 4px;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 10px;
}

.draft-tab-btn {
  background: transparent;
  border: none;
  padding: 7px 14px;
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.draft-tab-btn:hover {
  color: #0f172a;
}

.draft-tab-btn.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.draft-pagination {
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-info-text {
  font-size: 12px;
  color: #64748b;
  font-weight: 500;
}

.page-nav-btns {
  display: flex;
  align-items: center;
  gap: 4px;
}

.btn-arrow-nav {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: all 0.2s;
}

.btn-arrow-nav:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #6366f1;
  color: #6366f1;
}

.btn-arrow-nav:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.page-pill-badge {
  font-size: 11px;
  font-weight: 700;
  color: #6366f1;
  background: #ede9fe;
  padding: 4px 8px;
  border-radius: 6px;
}

/* DRAFT TABLE */
.draft-table-wrapper {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.draft-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.draft-table th {
  background: #f8fafc;
  padding: 12px 14px;
  text-align: left;
  font-size: 11.5px;
  font-weight: 700;
  color: #475569;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}

.draft-table td {
  padding: 12px 14px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.draft-row.clickable-row {
  cursor: pointer;
  transition: background 0.15s ease;
}

.draft-row.clickable-row:hover {
  background: #f8fafc;
}

.draft-date-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #0f172a;
  white-space: nowrap;
}

.draft-event-name {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.draft-event-name strong {
  font-size: 12.5px;
  color: #0f172a;
}

.cat-micro-pill {
  font-size: 9.5px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  width: fit-content;
}

.cat-micro-pill.dekor {
  background: #ede9fe;
  color: #6d28d9;
}

.cat-micro-pill.catering {
  background: #dcfce7;
  color: #15803d;
}

.draft-customer-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.draft-customer-cell strong {
  font-size: 12px;
  color: #334155;
}

.text-phone {
  color: #64748b;
  font-size: 11px;
}

.draft-venue-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #334155;
}

.venue-text {
  max-width: 170px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.draft-price-text {
  font-size: 12.5px;
  font-weight: 700;
  color: #059669;
  white-space: nowrap;
}

.draft-desc-cell {
  max-width: 240px;
}

.pkg-name-highlight {
  font-size: 12px;
  font-weight: 600;
  color: #4338ca;
  display: block;
}

.pkg-desc-snippet {
  font-size: 11px;
  color: #64748b;
  margin: 2px 0 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.btn-view-draft-detail {
  background: #eef2ff;
  color: #4f46e5;
  border: 1px solid #c7d2fe;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-view-draft-detail:hover {
  background: #6366f1;
  color: #ffffff;
  border-color: #6366f1;
  transform: translateX(1px);
}

.empty-draft-box {
  text-align: center;
  padding: 36px 20px;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px dashed #cbd5e1;
}

.empty-draft-icon {
  font-size: 32px;
  display: block;
  margin-bottom: 8px;
}

.empty-draft-box h4 {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 6px;
}

.empty-draft-box p {
  font-size: 12px;
  color: #64748b;
  margin: 0 0 12px;
  max-width: 480px;
  margin-left: auto;
  margin-right: auto;
}

/* SYNCHRONIZED LIST & HISTORY STYLES */
.synced-filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 14px;
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.search-input-wrap-cal {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 10px;
  flex: 1;
  min-width: 200px;
}

.search-input-wrap-cal input {
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 12px;
  color: #0f172a;
  flex: 1;
}

.clear-search-cal {
  border: 0;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  font-size: 14px;
}

.select-dropdown-cal {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 7px 10px;
  font-size: 12px;
  color: #334155;
  font-weight: 500;
  outline: 0;
}

.past-event-tag {
  display: inline-block;
  margin-top: 4px;
  background: #fef3c7;
  color: #b45309;
  border: 1px solid #fcd34d;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 6px;
}

.draft-date-badge.is-past {
  color: #b45309;
}

.order-sub-id-cal {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}

.order-sub-id-cal small {
  font-size: 10px;
  color: #64748b;
}

.source-micro-tag {
  font-size: 9px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  background: #eef2ff;
  color: #4338ca;
}

.source-micro-tag.manual {
  background: #fef3c7;
  color: #b45309;
}

.cat-micro-pill.wedding {
  background: #e9d5ff;
  color: #6b21a8;
}

.draft-badge.semua {
  background: #e0e7ff;
  color: #4338ca;
}

.draft-badge.wedding {
  background: #e9d5ff;
  color: #6b21a8;
}

.status-stack-cal {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
}

.status-badge-cal {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 600;
}

.status-badge-cal.menunggu_dp,
.status-badge-cal.menunggu_verifikasi { background: #fef3c7; color: #b45309; }
.status-badge-cal.terkonfirmasi { background: #dcfce7; color: #15803d; }
.status-badge-cal.berlangsung { background: #e0f2fe; color: #0369a1; }
.status-badge-cal.selesai { background: #f1f5f9; color: #475569; }
.status-badge-cal.dibatalkan { background: #fee2e2; color: #b91c1c; }

.payment-badge-cal {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 600;
}

.payment-badge-cal.belum_dp,
.payment-badge-cal.ditolak { background: #fee2e2; color: #b91c1c; }
.payment-badge-cal.dp_dibayar,
.payment-badge-cal.menunggu_verifikasi { background: #fef3c7; color: #b45309; }
.payment-badge-cal.lunas { background: #dcfce7; color: #15803d; font-weight: 700; }

.cal-action-group {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.btn-complete-cal {
  background: #eef2ff;
  color: #4338ca;
  border: 1px solid #c7d2fe;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-complete-cal:hover {
  background: #4f46e5;
  color: #ffffff;
}

.btn-complete-cal.highlighted {
  background: #059669;
  color: #ffffff;
  border-color: #047857;
}

.btn-complete-cal.highlighted:hover {
  background: #047857;
}

.ev-drawer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #e2e8f0;
}

.history-section-cal {
  margin-top: 16px;
}

.btn-history-toggle-cal {
  width: 100%;
  background: #f8fafc;
  border: 1.5px dashed #cbd5e1;
  border-radius: 10px;
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 700;
  color: #334155;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-history-toggle-cal:hover,
.btn-history-toggle-cal.active {
  background: #ffffff;
  border-style: solid;
  border-color: #6366f1;
}

.history-btn-left,
.history-btn-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.history-count-pill-cal {
  background: #e2e8f0;
  color: #334155;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 20px;
}

.btn-history-toggle-cal.active .history-count-pill-cal {
  background: #dcfce7;
  color: #15803d;
}

.history-panel-cal {
  margin-top: 12px;
  border: 1px solid #e2e8f0;
  border-top: 3px solid #10b981;
  border-radius: 10px;
  overflow: hidden;
  background: #ffffff;
}

.history-panel-header-cal {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  flex-wrap: wrap;
}

.history-panel-header-cal h4 {
  margin: 0 0 2px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.history-panel-header-cal p {
  margin: 0;
  font-size: 11.5px;
  color: #64748b;
}

.history-search-cal {
  flex: 0 0 240px;
}

.history-empty-cal {
  padding: 28px;
  text-align: center;
  font-size: 12px;
  color: #64748b;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-print-schedule {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 10px;
  border: 1px solid #c8a96a;
  background: #fef9ee;
  color: #8c6a2b;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-print-schedule:hover {
  background: #b48a3e;
  color: #ffffff;
  border-color: #b48a3e;
}

.print-schedule-modal {
  width: min(1050px, 95vw);
  max-height: 92vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
}

.print-modal-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 22px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.print-topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-print-pdf {
  padding: 9px 18px;
  border-radius: 8px;
  border: none;
  background: #1e293b;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.btn-print-pdf:hover {
  background: #0f172a;
}

.print-filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 22px;
  border-bottom: 1px solid #e2e8f0;
  background: #ffffff;
}

.print-option-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.print-option-group label {
  font-size: 12px;
  font-weight: 700;
  color: #475569;
}

.print-option-pills {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.print-pill-btn {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.print-pill-btn.active {
  background: #fef3c7;
  color: #92400e;
  border-color: #f59e0b;
}

.print-scope-select {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  font-size: 12px;
  color: #1e293b;
  background: #ffffff;
}

.printable-schedule-sheet {
  padding: 24px 26px;
  overflow-y: auto;
  background: #ffffff;
  color: #0f172a;
}

.print-sheet-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding-bottom: 14px;
  margin-bottom: 18px;
  border-bottom: 2px solid #b48a3e;
}

.print-sheet-header h2 {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.4px;
  color: #0f172a;
}

.print-sheet-header p {
  margin: 0;
  font-size: 12px;
  color: #64748b;
}

.print-sheet-meta {
  font-size: 12px;
  line-height: 1.55;
  text-align: right;
  color: #334155;
}

.print-schedule-section {
  margin-bottom: 22px;
}

.print-section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #f5f3ff;
  border-left: 4px solid #7c3aed;
  border-radius: 6px;
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 800;
  color: #4c1d95;
}

.print-section-title.catering {
  background: #ecfdf5;
  border-left-color: #059669;
  color: #065f46;
}

.print-schedule-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.print-schedule-table th,
.print-schedule-table td {
  border: 1px solid #cbd5e1;
  padding: 8px 9px;
  text-align: left;
  vertical-align: top;
}

.print-schedule-table th {
  background: #f1f5f9;
  font-weight: 700;
  color: #1e293b;
}

.print-sub {
  font-size: 11px;
  color: #475569;
  margin-top: 2px;
}

.print-desc-lines {
  font-size: 11px;
  color: #334155;
  white-space: pre-line;
  margin-top: 4px;
  line-height: 1.45;
}

.print-catering-line {
  margin-bottom: 3px;
}

.print-pax-tag {
  font-weight: 700;
  color: #047857;
}

.print-jenis-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
}

.print-jenis-badge.dekor {
  background: #f3e8ff;
  color: #6b21a8;
}

.print-jenis-badge.catering {
  background: #dcfce7;
  color: #166534;
}

.print-empty-note {
  font-size: 12px;
  color: #64748b;
  font-style: italic;
  padding: 10px 4px;
}
</style>

<style>
@media print {
  body.kalila-printing-schedule * {
    visibility: hidden !important;
  }

  body.kalila-printing-schedule .no-print {
    display: none !important;
  }

  body.kalila-printing-schedule #printable-schedule-content,
  body.kalila-printing-schedule #printable-schedule-content * {
    visibility: visible !important;
  }

  body.kalila-printing-schedule .print-schedule-backdrop {
    position: static !important;
    background: transparent !important;
    padding: 0 !important;
    display: block !important;
  }

  body.kalila-printing-schedule .print-schedule-modal {
    position: static !important;
    width: 100% !important;
    max-width: 100% !important;
    max-height: none !important;
    box-shadow: none !important;
    border: none !important;
    overflow: visible !important;
  }

  body.kalila-printing-schedule #printable-schedule-content {
    position: static !important;
    width: 100% !important;
    padding: 0 !important;
    overflow: visible !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  body.kalila-printing-schedule .print-schedule-table tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>