<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import bookingService from '../../services/bookingService';
import packageService from '../../services/packageService';
import logoImg from '../../assets/logo.png';

const router = useRouter();

const props = defineProps({
  openManualBookingOnMount: {
    type: Boolean,
    default: false,
  },
  initialBookingId: {
    type: String,
    default: '',
  },
  initialStatus: {
    type: String,
    default: '',
  },
  initialSearchQuery: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['navigate', 'order-updated']);

// Notification Toast
const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 4000);
};

const isLoading = ref(false);

// Filter & Search State
const selectedCategory = ref('semua'); // 'semua' | 'dekor' | 'catering' | 'wedding'
const selectedStatus = ref('all'); // 'all' | 'menunggu_dp' | 'terkonfirmasi' | 'berlangsung' | 'selesai' | 'dibatalkan'
const selectedPayment = ref('all'); // 'all' | 'belum_dp' | 'dp_dibayar' | 'lunas'
const searchQuery = ref('');
const filterDate = ref('');
const sortBy = ref('tanggal_asc'); // 'tanggal_asc' | 'tanggal_desc' | 'terbaru'
const viewMode = ref('table'); // 'table' | 'grid'

// Data Pesanan (Dari Database MongoDB)
const bookings = ref([]);

// Daftar Paket Pilihan untuk Pesanan Manual (Dari Database MongoDB)
const availablePackages = ref([]);

const fetchPackages = async () => {
  try {
    const res = await packageService.getPackages({ limit: 100 });
    const list =
      res?.data?.items ||
      res?.data?.packages ||
      res?.items ||
      res?.packages ||
      (Array.isArray(res?.data) ? res.data : []);
    if (Array.isArray(list) && list.length > 0) {
      availablePackages.value = list.map((p) => ({
        id: p._id,
        name: p.name,
        category: p.category,
        cateringType: p.cateringType || '',
        price: p.price,
        description: p.description || (Array.isArray(p.inclusions) ? p.inclusions.join('\n') : ''),
      }));
    }
  } catch (err) {
    console.warn('[KelolaPesanan] Gagal memuat daftar paket:', err?.message);
  }
};

const resolveCateringSubType = (p) => {
  if (!p) return 'prasmanan';
  if (p.cateringType === 'stall' || p.cateringType === 'nasi_box' || p.cateringType === 'prasmanan') {
    return p.cateringType;
  }
  const lower = (p.name || '').toLowerCase();
  if (lower.includes('stall')) return 'stall';
  if (lower.includes('nasi box') || lower.includes('nasibox') || lower.includes('box')) return 'nasi_box';
  return 'prasmanan';
};

const prasmananPackages = computed(() =>
  availablePackages.value.filter(
    (p) => p.category === 'catering' && resolveCateringSubType(p) !== 'stall'
  )
);

const stallPackages = computed(() =>
  availablePackages.value.filter(
    (p) => p.category === 'catering' && resolveCateringSubType(p) === 'stall'
  )
);

// Computed Stats
const stats = computed(() => {
  const all = bookings.value;
  const menungguDp = all.filter((b) => b.status === 'menunggu_dp').length;
  const menungguVerif = all.filter((b) => b.status === 'menunggu_verifikasi').length;
  return {
    total: all.length,
    menunggu_dp: menungguDp,
    menunggu_verifikasi: menungguVerif,
    belum_terkonfirmasi: menungguVerif,
    terkonfirmasi: all.filter((b) => b.status === 'terkonfirmasi').length,
    berlangsung: all.filter((b) => b.status === 'berlangsung').length,
    selesai: all.filter((b) => b.status === 'selesai').length,
    dibatalkan: all.filter((b) => b.status === 'dibatalkan').length,
  };
});

const ITEMS_PER_PAGE = 5;
const incomingPage = ref(1);
const ordersPage = ref(1);
const historyPage = ref(1);
const cancelledPage = ref(1);

const sortByNearestDate = (a, b) => {
  const dateA = a.eventDate ? new Date(a.eventDate).getTime() : new Date(a.createdAt || 0).getTime();
  const dateB = b.eventDate ? new Date(b.eventDate).getTime() : new Date(b.createdAt || 0).getTime();
  return dateA - dateB;
};

// List Pesanan Masuk Website (Sudah unggah bukti DP, Menunggu Konfirmasi Admin)
const unconfirmedBookings = computed(() => {
  return bookings.value
    .filter((b) => b.status === 'menunggu_verifikasi')
    .sort(sortByNearestDate);
});

const incomingTotalPages = computed(() => Math.max(1, Math.ceil(unconfirmedBookings.value.length / ITEMS_PER_PAGE)));
const paginatedUnconfirmedBookings = computed(() => {
  const start = (incomingPage.value - 1) * ITEMS_PER_PAGE;
  return unconfirmedBookings.value.slice(start, start + ITEMS_PER_PAGE);
});

// State Riwayat Pesanan (Selesai) & Pesanan Dibatalkan (Terpisah)
const showOrderHistory = ref(false);
const historySearchQuery = ref('');
const showCancelledOrders = ref(false);
const cancelledSearchQuery = ref('');

// Helper cek apakah tanggal acara sudah lewat dari hari ini
const getTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const isPastEvent = (eventDate) => {
  if (!eventDate) return false;
  return eventDate < getTodayStr();
};

// Filtered Bookings (Daftar Pesanan Terkonfirmasi & Aktif - secara default menyembunyikan yang sudah Selesai, Dibatalkan, dan Belum Terkonfirmasi)
const filteredBookings = computed(() => {
  return bookings.value.filter((b) => {
    // Jika filter status = 'all', tampilkan pesanan yang sudah dikonfirmasi/aktif (belum terkonfirmasi ada di panel atas, selesai & dibatalkan ada di Riwayat)
    if (selectedStatus.value === 'all' && (b.status === 'selesai' || b.status === 'dibatalkan' || b.status === 'menunggu_dp' || b.status === 'menunggu_verifikasi')) {
      return false;
    }
    // Kategori
    if (selectedCategory.value !== 'semua' && b.category !== selectedCategory.value) {
      return false;
    }
    // Status Pesanan
    if (selectedStatus.value === 'belum_terkonfirmasi') {
      if (b.status !== 'menunggu_dp' && b.status !== 'menunggu_verifikasi') return false;
    } else if (selectedStatus.value !== 'all' && b.status !== selectedStatus.value) {
      return false;
    }
    // Status Pembayaran
    if (selectedPayment.value !== 'all' && b.paymentStatus !== selectedPayment.value) {
      return false;
    }
    // Tanggal Acara
    if (filterDate.value && b.eventDate !== filterDate.value) {
      return false;
    }
    // Pencarian
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim();
      const matchNumber = b.id.toLowerCase().includes(q) || b.bookingNumber.toLowerCase().includes(q);
      const matchCustomer = b.customer.name.toLowerCase().includes(q) || b.customer.phone.includes(q);
      const matchEvent = b.eventName.toLowerCase().includes(q) || b.location.toLowerCase().includes(q);
      const matchPkg = b.package.name.toLowerCase().includes(q);
      if (!matchNumber && !matchCustomer && !matchEvent && !matchPkg) return false;
    }
    return true;
  }).sort((a, b) => {
    if (sortBy.value === 'tanggal_asc') return sortByNearestDate(a, b);
    if (sortBy.value === 'tanggal_desc') return sortByNearestDate(b, a);
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
});

const ordersTotalPages = computed(() => Math.max(1, Math.ceil(filteredBookings.value.length / ITEMS_PER_PAGE)));
const paginatedFilteredBookings = computed(() => {
  const start = (ordersPage.value - 1) * ITEMS_PER_PAGE;
  return filteredBookings.value.slice(start, start + ITEMS_PER_PAGE);
});

// Daftar Riwayat Pesanan (Khusus Pesanan Selesai)
const completedBookings = computed(() => {
  return bookings.value
    .filter((b) => {
      if (b.status !== 'selesai') return false;
      if (selectedCategory.value !== 'semua' && b.category !== selectedCategory.value) return false;
      if (historySearchQuery.value.trim()) {
        const q = historySearchQuery.value.toLowerCase().trim();
        const matchNumber = b.id.toLowerCase().includes(q) || b.bookingNumber.toLowerCase().includes(q);
        const matchCustomer = b.customer.name.toLowerCase().includes(q) || b.customer.phone.includes(q);
        const matchEvent = b.eventName.toLowerCase().includes(q) || b.location.toLowerCase().includes(q);
        const matchPkg = b.package.name.toLowerCase().includes(q);
        if (!matchNumber && !matchCustomer && !matchEvent && !matchPkg) return false;
      }
      return true;
    })
    .sort(sortByNearestDate);
});

const historyTotalPages = computed(() => Math.max(1, Math.ceil(completedBookings.value.length / ITEMS_PER_PAGE)));
const paginatedCompletedBookings = computed(() => {
  const start = (historyPage.value - 1) * ITEMS_PER_PAGE;
  return completedBookings.value.slice(start, start + ITEMS_PER_PAGE);
});

// Daftar Pesanan Dibatalkan (List Terpisah setelah Riwayat Pesanan)
const cancelledBookings = computed(() => {
  return bookings.value
    .filter((b) => {
      if (b.status !== 'dibatalkan') return false;
      if (selectedCategory.value !== 'semua' && b.category !== selectedCategory.value) return false;
      if (cancelledSearchQuery.value.trim()) {
        const q = cancelledSearchQuery.value.toLowerCase().trim();
        const matchNumber = b.id.toLowerCase().includes(q) || b.bookingNumber.toLowerCase().includes(q);
        const matchCustomer = b.customer.name.toLowerCase().includes(q) || b.customer.phone.includes(q);
        const matchEvent = b.eventName.toLowerCase().includes(q) || b.location.toLowerCase().includes(q);
        const matchPkg = b.package.name.toLowerCase().includes(q);
        if (!matchNumber && !matchCustomer && !matchEvent && !matchPkg) return false;
      }
      return true;
    })
    .sort(sortByNearestDate);
});

const cancelledTotalPages = computed(() => Math.max(1, Math.ceil(cancelledBookings.value.length / ITEMS_PER_PAGE)));
const paginatedCancelledBookings = computed(() => {
  const start = (cancelledPage.value - 1) * ITEMS_PER_PAGE;
  return cancelledBookings.value.slice(start, start + ITEMS_PER_PAGE);
});

watch([selectedCategory, selectedStatus, selectedPayment, filterDate, searchQuery, sortBy], () => {
  ordersPage.value = 1;
});
watch([selectedCategory, historySearchQuery], () => {
  historyPage.value = 1;
});
watch([selectedCategory, cancelledSearchQuery], () => {
  cancelledPage.value = 1;
});
watch(incomingTotalPages, (maxP) => {
  if (incomingPage.value > maxP) incomingPage.value = maxP;
});
watch(ordersTotalPages, (maxP) => {
  if (ordersPage.value > maxP) ordersPage.value = maxP;
});
watch(historyTotalPages, (maxP) => {
  if (historyPage.value > maxP) historyPage.value = maxP;
});
watch(cancelledTotalPages, (maxP) => {
  if (cancelledPage.value > maxP) cancelledPage.value = maxP;
});

const deletingOrderId = ref('');
const deleteOrderPermanently = async (b) => {
  const targetId = b?._id || b?.id;
  if (!targetId) return;
  if (!confirm(`Hapus permanen pesanan ${b.id} (${b.customer?.name}) dari database MongoDB?\n\nData pesanan dan catatan pembayarannya akan dihapus permanen dan tidak bisa dikembalikan.`)) {
    return;
  }

  deletingOrderId.value = targetId;
  try {
    if (b._id) {
      await bookingService.deleteBooking(b._id);
    }
    showToast(`Pesanan ${b.id} berhasil dihapus permanen dari database.`);
    if (isDetailModalOpen.value && activeDetailBooking.value && (activeDetailBooking.value._id === b._id || activeDetailBooking.value.id === b.id)) {
      isDetailModalOpen.value = false;
      activeDetailBooking.value = null;
    }
    await fetchBookings();
    emit('order-updated');
  } catch (err) {
    const errMsg = err?.response?.data?.message || err?.message || 'Gagal menghapus pesanan.';
    showToast(errMsg, 'error');
  } finally {
    deletingOrderId.value = '';
  }
};

// Format Helper
const formatRupiah = (val) => {
  if (!val && val !== 0) return 'Rp 0';
  return 'Rp ' + Number(val).toLocaleString('id-ID');
};

const getOrderTotalPayment = (b) => {
  if (!b) return 0;
  const fd = b.formData || {};
  const hasPrasmananDetail = fd.prasmananPrice !== undefined || fd.prasmananPortions !== undefined;
  const hasStallDetail = Array.isArray(fd.stallItems) && fd.stallItems.length > 0;

  if (b.totalPrice !== undefined && b.totalPrice !== null && Number(b.totalPrice) > 0) {
    const rawTotal = Number(b.totalPrice);
    const pkgPrice = Number(b.package?.price || 0);
    if (
      b.category === 'catering' &&
      !hasPrasmananDetail &&
      !hasStallDetail &&
      rawTotal === pkgPrice &&
      pkgPrice > 0 &&
      pkgPrice < 500000 &&
      Number(b.guestCount) > 1
    ) {
      return pkgPrice * Number(b.guestCount);
    }
    return rawTotal;
  }

  if (b.category === 'catering' && (hasPrasmananDetail || hasStallDetail)) {
    const pSub = (Number(fd.prasmananPrice) || 0) * (Number(fd.prasmananPortions) || 0);
    const sSub = Array.isArray(fd.stallItems)
      ? fd.stallItems.reduce((acc, s) => acc + (Number(s.pricePerPortion) || 0) * (Number(s.portions) || 0), 0)
      : 0;
    if (pSub + sSub > 0) return pSub + sSub;
  }

  const unitPrice = Number(b.package?.price || 0);
  if (b.category === 'catering' && unitPrice > 0 && unitPrice < 500000 && Number(b.guestCount) > 1) {
    return unitPrice * Number(b.guestCount);
  }
  return unitPrice;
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

// ==================== MODAL DETAIL PESANAN ====================
// ==================== MODAL CETAK INVOICE BOOKING & PELUNASAN (PRD) ====================
const isInvoiceModalOpen = ref(false);
const activeInvoiceBooking = ref(null);
const isEditingInvoice = ref(false);

const invoiceForm = ref({
  invoiceNumber: '',
  issueDate: '',
  bookingId: '',
  paymentMethod: '',
  invoiceTitle: 'INVOICE PELUNASAN RESMI',
  statusStampText: 'LUNAS / FULLY PAID',
  stampCenterText: 'LUNAS',
  stampSubText: 'TERKONFIRMASI',
  paymentType: 'lunas', // 'lunas' | 'dp' | 'belum_dp'
  signerName: 'Bima Dwi Kurnianto, S.E.',
  signerRole: 'Head of Operations & Finance',
  signerNip: 'ID Admin: KLA-ADM-YGY-01',
});

const populateInvoiceForm = (target) => {
  if (!target) return;
  const isLunas = target.paymentStatus === 'lunas';
  const isDpPaid = target.paymentStatus === 'dp_dibayar';
  const paymentType = isLunas ? 'lunas' : (isDpPaid ? 'dp' : 'belum_dp');

  const rawDate = isLunas && target.settlementPayment?.paidAt
    ? target.settlementPayment.paidAt.split('T')[0]
    : (target.dpPayment?.paidAt ? target.dpPayment.paidAt.split('T')[0] : (target.eventDate || new Date().toISOString().split('T')[0]));

  let title = 'INVOICE PELUNASAN RESMI';
  let stampStatus = 'LUNAS / FULLY PAID';
  let stampMain = 'LUNAS';
  let stampSub = 'TERKONFIRMASI';
  let defaultMethod = target.settlementPayment?.method || 'Transfer Bank BCA';

  if (!isLunas) {
    if (isDpPaid) {
      title = 'INVOICE BOOKING & TANDA TERIMA DP';
      stampStatus = 'DP TERVERIFIKASI (SLOT TERKUNCI)';
      stampMain = 'DP LUNAS';
      stampSub = 'SLOT TERKUNCI';
      defaultMethod = target.dpPayment?.method || 'Transfer Bank BCA';
    } else {
      title = 'INVOICE TAGIHAN RESERVASI & DP';
      stampStatus = 'MENUNGGU PEMBAYARAN DP';
      stampMain = 'BOOKING';
      stampSub = 'MENUNGGU DP';
      defaultMethod = 'Transfer Bank BCA / QRIS';
    }
  }

  invoiceForm.value = {
    invoiceNumber: `#INV/KLA/${target.eventDate ? target.eventDate.replace(/-/g, '') : '2026'}/${target.bookingNumber || target.id}`,
    issueDate: formatDateIndo(rawDate),
    bookingId: target.bookingNumber || target.id,
    paymentMethod: defaultMethod,
    invoiceTitle: title,
    statusStampText: stampStatus,
    stampCenterText: stampMain,
    stampSubText: stampSub,
    paymentType,
    signerName: 'Bima Dwi Kurnianto, S.E.',
    signerRole: 'Head of Operations & Finance',
    signerNip: `ID Admin: KLA-ADM-${(target.id || '01').slice(-4)}`,
  };
};

const openInvoiceModal = (b = null) => {
  const target = b || activeDetailBooking.value;
  activeInvoiceBooking.value = target;
  populateInvoiceForm(target);
  isEditingInvoice.value = false;
  isInvoiceModalOpen.value = true;
};

const resetInvoiceForm = () => {
  if (activeInvoiceBooking.value) {
    populateInvoiceForm(activeInvoiceBooking.value);
    showToast('Data invoice dikembalikan ke nilai awal pesanan.');
  }
};

const printInvoice = () => {
  // Tutup mode edit sebelum memunculkan dialog print browser agar hasil cetak/PDF 100% bersih
  isEditingInvoice.value = false;
  setTimeout(() => {
    window.print();
  }, 120);
};

// ==================== MODAL SPK (SURAT PERINTAH KERJA) ====================
const isSpkModalOpen = ref(false);
const activeSpkBooking = ref(null);
const spkAttachmentFileInput = ref(null);
const isUpdatingSpkAttachments = ref(false);

const openSpkModal = (b) => {
  if (!b) return;
  activeSpkBooking.value = b;
  isSpkModalOpen.value = true;
};

const printSpk = () => {
  setTimeout(() => {
    window.print();
  }, 120);
};

// Gambar dekorasi hanya untuk non-catering (Dekorasi & Wedding); Catering tidak ada gambar apapun
const spkDecorImage = computed(() => {
  const b = activeSpkBooking.value;
  if (!b || b.category === 'catering') return '';
  return b.formData?.decorImage || b.design?.pngUrl || '';
});

const spkAttachments = computed(() => {
  const list = activeSpkBooking.value?.formData?.spkAttachments;
  return Array.isArray(list) ? list : [];
});

const saveSpkAttachments = async (nextAttachments) => {
  const target = activeSpkBooking.value;
  if (!target?._id) return;
  isUpdatingSpkAttachments.value = true;
  try {
    const nextFormData = {
      ...(target.formData || {}),
      spkAttachments: nextAttachments,
    };
    await bookingService.updateBooking(target._id, { formData: nextFormData });
    target.formData = nextFormData;
    showToast('Lampiran gambar SPK berhasil diperbarui!');
    await fetchBookings();
    const refreshed = rawBookings.value.find((item) => item._id === target._id);
    if (refreshed) activeSpkBooking.value = refreshed;
    emit('order-updated');
  } catch (err) {
    showToast(err?.response?.data?.message || err?.message || 'Gagal menyimpan lampiran SPK.', 'error');
  } finally {
    isUpdatingSpkAttachments.value = false;
  }
};

const compressImageFile = (file, maxDim = 1100, quality = 0.78) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const handleSpkAttachmentFilesChange = async (event) => {
  const files = Array.from(event.target.files || []);
  if (files.length === 0) return;
  const imageFiles = files.filter((f) => f.type.startsWith('image/'));
  if (imageFiles.length === 0) {
    showToast('Harap pilih file gambar (JPG, PNG, atau WebP).', 'error');
    return;
  }
  isUpdatingSpkAttachments.value = true;
  try {
    const uploaded = [];
    for (const file of imageFiles) {
      const url = await compressImageFile(file);
      uploaded.push({
        url,
        caption: file.name.replace(/\.[^/.]+$/, ''),
      });
    }
    const nextList = [...spkAttachments.value, ...uploaded];
    await saveSpkAttachments(nextList);
  } catch {
    showToast('Gagal memproses gambar lampiran.', 'error');
  } finally {
    isUpdatingSpkAttachments.value = false;
    if (event.target) event.target.value = '';
  }
};

const removeSpkAttachment = async (idx) => {
  const nextList = spkAttachments.value.filter((_, i) => i !== idx);
  await saveSpkAttachments(nextList);
};

const spkPackageItems = computed(() => {
  const b = activeSpkBooking.value;
  if (!b) return [];
  const fd = b.formData || {};
  const lines = [];

  if (b.category === 'catering') {
    const stallList = Array.isArray(fd.stallItems) ? fd.stallItems : [];
    const hasStalls = stallList.length > 0;
    const hasPrasmanan = Boolean(
      fd.prasmananPackageName ||
      fd.prasmananPortions ||
      fd.prasmananPrice !== undefined ||
      !hasStalls
    );
    if (hasPrasmanan) {
      const pName = fd.prasmananPackageName || b.package?.name || 'Paket Prasmanan / Catering';
      const pPax = fd.prasmananPortions || b.guestCount || '-';
      lines.push(`Prasmanan: ${pName} (${pPax} Pax)`);
    }
    if (hasStalls) {
      stallList.forEach((st, idx) => {
        lines.push(`Stall ${idx + 1}: ${st.packageName || 'Paket Stall'} (${st.portions || '-'} Pax)`);
      });
    }
  } else {
    if (b.package?.name) {
      lines.push(`Paket Utama: ${b.package.name}`);
    }
    if (fd.concept || fd.theme) {
      lines.push(`Konsep / Tema Dekorasi: ${fd.concept || fd.theme}`);
    }
    if (fd.decorArea) {
      lines.push(`Ukuran / Area Dekorasi: ${fd.decorArea}`);
    }
    if (fd.colorTone) {
      lines.push(`Nuansa Warna: ${fd.colorTone}`);
    }
    if (b.category === 'wedding' && b.guestCount) {
      lines.push(`Estimasi Tamu: ${b.guestCount} Pax`);
    }
  }

  if (Array.isArray(b.package?.items) && b.package.items.length > 0) {
    b.package.items.forEach((item) => {
      const text = typeof item === 'string' ? item : item?.name || item?.title || '';
      if (text && text.trim()) lines.push(text.trim());
    });
  } else if (b.package?.description) {
    String(b.package.description)
      .split(/\r?\n|•|;/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((s) => lines.push(s));
  }

  if (lines.length === 0) {
    lines.push(b.package?.name || 'Sesuai rincian paket pesanan');
  }

  return lines;
});

// Susun baris item invoice terpisah (memisahkan Prasmanan, masing-masing Paket Stall, maupun Dekor/Wedding)
const invoiceLineItems = computed(() => {
  const b = activeInvoiceBooking.value;
  if (!b) return [];

  if (b.category === 'catering') {
    const fd = b.formData || {};
    const stallList = Array.isArray(fd.stallItems) ? fd.stallItems : [];
    const hasStalls = stallList.length > 0;
    const hasPrasmanan = Boolean(
      fd.prasmananPackageName ||
      fd.prasmananPortions ||
      fd.prasmananPrice !== undefined ||
      !hasStalls
    );

    const items = [];
    if (hasPrasmanan) {
      const pName = fd.prasmananPackageName || b.package?.name || 'Paket Prasmanan';
      const portions = Number(fd.prasmananPortions) || (!hasStalls ? Number(b.guestCount) || 0 : 0);
      const rawUnitPrice =
        fd.prasmananPrice !== undefined && fd.prasmananPrice !== null && fd.prasmananPrice !== ''
          ? Number(fd.prasmananPrice)
          : (Number(b.package?.price) > 0 && Number(b.package?.price) < 500000
              ? Number(b.package?.price)
              : 0);

      const lineTotal =
        rawUnitPrice > 0 && portions > 0
          ? rawUnitPrice * portions
          : (!hasStalls ? getOrderTotalPayment(b) : rawUnitPrice);

      const isNasiBox = pName.toLowerCase().includes('nasi box') || pName.toLowerCase().includes('nasibox');
      const cleanedDesc = (b.package?.description || '')
        .split('\n')
        .filter((line) => !hasStalls || !line.trim().toLowerCase().startsWith('stall:'))
        .filter((line) => !hasStalls || !line.trim().toLowerCase().startsWith('prasmanan:'))
        .join('\n')
        .trim();

      items.push({
        title: pName,
        categoryLabel: isNasiBox ? 'NASI BOX' : 'PRASMANAN',
        categoryClass: 'catering',
        qtyText: portions > 0 ? `${portions} pax` : '1 Paket',
        unitPriceText: rawUnitPrice > 0 ? formatRupiah(rawUnitPrice) : '-',
        total: lineTotal,
        descriptionLines: cleanedDesc ? cleanedDesc.split('\n') : [],
      });
    }

    stallList.forEach((st) => {
      const portions = Number(st.portions) || 0;
      const unitPrice = Number(st.pricePerPortion) || 0;
      const lineTotal = unitPrice * portions;
      items.push({
        title: st.packageName || 'Paket Stall',
        categoryLabel: 'STALL',
        categoryClass: 'catering',
        qtyText: portions > 0 ? `${portions} pax` : '1 Paket',
        unitPriceText: unitPrice > 0 ? formatRupiah(unitPrice) : '-',
        total: lineTotal,
        descriptionLines: [],
      });
    });

    if (items.length > 0) return items;
  }

  // Default untuk Dekorasi, Wedding, atau catering tunggal
  const totalPay = getOrderTotalPayment(b);
  return [
    {
      title: b.package?.name || 'Paket Layanan',
      categoryLabel: (b.category || 'layanan').toUpperCase(),
      categoryClass: b.category || 'dekor',
      qtyText: b.guestCount ? `${b.guestCount} pax` : '1 Paket',
      unitPriceText: formatRupiah(totalPay),
      total: totalPay,
      descriptionLines: b.package?.description ? b.package.description.split('\n') : [],
    },
  ];
});

const isDetailModalOpen = ref(false);
const activeDetailBooking = ref(null);

const confirmingPaymentId = ref('');
const dpProofBlobUrl = ref('');
const loadingDpProof = ref(false);

const confirmDpPayment = async (b) => {
  const paymentId = b?.pendingDpPayment?._id;
  if (!paymentId) {
    showToast('Bukti transfer DP belum diunggah oleh client. Minta client unggah bukti DP terlebih dahulu.', 'error');
    return;
  }
  if (!confirm(`Konfirmasi bahwa DP masuk untuk pesanan ${b.id} (${b.customer?.name})?\n\nSetelah dikonfirmasi, tanggal acara (${formatDateIndo(b.eventDate)}) dan paket (${b.package?.name}) akan langsung masuk ke Jadwal Kalender dan List Pesanan.`)) {
    return;
  }

  confirmingPaymentId.value = paymentId;
  try {
    await bookingService.approvePayment(paymentId);
    showToast(`DP pesanan ${b.id} terkonfirmasi! Jadwal dan list pesanan telah diperbarui.`);
    await fetchBookings();
    if (isDetailModalOpen.value && activeDetailBooking.value && (activeDetailBooking.value._id === b._id || activeDetailBooking.value.id === b.id)) {
      const updated = bookings.value.find((item) => item._id === b._id || item.id === b.id);
      if (updated) activeDetailBooking.value = updated;
    }
    emit('order-updated');
  } catch (err) {
    showToast(err?.response?.data?.message || err?.message || 'Gagal mengonfirmasi DP.', 'error');
  } finally {
    confirmingPaymentId.value = '';
  }
};

const rejectDpPayment = async (b) => {
  const paymentId = b?.pendingDpPayment?._id;
  if (!paymentId) return;
  const reason = prompt(`Masukkan alasan penolakan bukti transfer DP untuk pesanan ${b.id}:`, 'Bukti transfer kurang jelas / nominal tidak sesuai');
  if (reason === null) return;
  if (!reason.trim()) {
    showToast('Alasan penolakan wajib diisi.', 'error');
    return;
  }

  confirmingPaymentId.value = paymentId;
  try {
    await bookingService.rejectPayment(paymentId, reason.trim());
    showToast(`Bukti DP pesanan ${b.id} ditolak. Client dapat mengunggah ulang bukti transfer.`);
    await fetchBookings();
    if (isDetailModalOpen.value && activeDetailBooking.value && (activeDetailBooking.value._id === b._id || activeDetailBooking.value.id === b.id)) {
      const updated = bookings.value.find((item) => item._id === b._id || item.id === b.id);
      if (updated) activeDetailBooking.value = updated;
    }
    emit('order-updated');
  } catch (err) {
    showToast(err?.response?.data?.message || err?.message || 'Gagal menolak bukti DP.', 'error');
  } finally {
    confirmingPaymentId.value = '';
  }
};

const openDetailModal = async (b) => {
  activeDetailBooking.value = b;
  isDetailModalOpen.value = true;
  if (dpProofBlobUrl.value) {
    URL.revokeObjectURL(dpProofBlobUrl.value);
    dpProofBlobUrl.value = '';
  }

  if (b?._id) {
    loadingDpProof.value = true;
    try {
      const res = await bookingService.getBookingById(b._id);
      const payments = res?.data?.payments || [];
      const pendingDp = payments.find((p) => p.type === 'dp' && p.status === 'pending');
      const approvedDp = payments.find((p) => p.type === 'dp' && p.status === 'approved');
      const targetDp = pendingDp || approvedDp;

      if (pendingDp) {
        activeDetailBooking.value = {
          ...b,
          pendingDpPayment: {
            _id: pendingDp._id,
            amount: pendingDp.amount,
            method: pendingDp.method || 'transfer',
            proofUrl: pendingDp.proof?.url || '',
            createdAt: pendingDp.createdAt,
          },
        };
      }

      if (targetDp?._id) {
        try {
          dpProofBlobUrl.value = await bookingService.getPaymentProofBlobUrl(targetDp._id);
        } catch {
          dpProofBlobUrl.value = targetDp.proof?.url || '';
        }
      }
    } catch {
      // Abaikan jika gagal fetch detail pembayaran
    } finally {
      loadingDpProof.value = false;
    }
  }
};

// WhatsApp Link Generator
const openWhatsAppChat = (phone, text) => {
  let cleanPhone = phone.replace(/[^0-9]/g, '');
  if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.slice(1);
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank');
};

// ==================== MODAL CATAT PELUNASAN (PRD 5.3) ====================
const isSettlementModalOpen = ref(false);
const settlementForm = ref({
  amount: '',
  method: 'Transfer Bank BCA',
  date: new Date().toISOString().split('T')[0],
  notes: '',
});

const openSettlementModal = (b) => {
  activeDetailBooking.value = b;
  const totalPay = getOrderTotalPayment(b);
  const dpAmt = b.dpPayment?.amount || 1000000;
  const remaining = Math.max(0, totalPay - dpAmt);
  settlementForm.value = {
    amount: remaining,
    method: 'Transfer Bank BCA',
    date: new Date().toISOString().split('T')[0],
    notes: 'Pelunasan dicatat oleh admin setelah konfirmasi via WhatsApp',
  };
  isSettlementModalOpen.value = true;
};

const saveSettlement = async () => {
  if (!activeDetailBooking.value) return;
  const b = activeDetailBooking.value;
  try {
    if (b._id) {
      await bookingService.recordSettlement(b._id, {
        amount: Number(settlementForm.value.amount),
        method: settlementForm.value.method.toLowerCase().includes('bca') ? 'transfer' : 'tunai',
        note: settlementForm.value.notes,
      });
    }
  } catch (err) {
    console.warn('[saveSettlement] Backend sync notice:', err?.response?.data?.message || err?.message);
  }
  b.paymentStatus = 'lunas';
  if (b.status === 'menunggu_dp') b.status = 'terkonfirmasi';
  b.settlementPayment = {
    amount: Number(settlementForm.value.amount),
    paidAt: new Date().toISOString(),
    method: settlementForm.value.method,
    notes: settlementForm.value.notes,
  };
  b.statusHistory.push({
    status: b.status,
    time: 'Hari ini',
    note: `Pelunasan Rp ${Number(settlementForm.value.amount).toLocaleString('id-ID')} dicatat (Metode: ${settlementForm.value.method})`,
  });

  showToast(`Pelunasan untuk pesanan ${b.id} berhasil dicatat! Status: LUNAS.`);
  isSettlementModalOpen.value = false;
  emit('order-updated');
};

// ==================== MODAL UBAH STATUS PESANAN ====================
const completingOrderId = ref(null);

const markOrderCompleted = async (b) => {
  if (!b || b.status === 'selesai' || b.status === 'dibatalkan') return;
  if (!isPastEvent(b.eventDate)) {
    showToast('Tombol Selesai baru dapat diklik setelah tanggal acara client terlewatkan.', 'error');
    return;
  }
  completingOrderId.value = b._id || b.id;
  const note = isPastEvent(b.eventDate)
    ? 'Acara sudah lewat tanggal & ditandai selesai oleh admin'
    : 'Pesanan ditandai selesai oleh admin';

  try {
    if (b._id) {
      await bookingService.updateStatus(b._id, 'selesai', note);
    }
    b.status = 'selesai';
    if (!Array.isArray(b.statusHistory)) b.statusHistory = [];
    b.statusHistory.push({
      status: 'selesai',
      time: 'Hari ini',
      note,
    });
    showToast(`Pesanan ${b.id} ditandai Selesai & masuk ke Riwayat Pesanan!`);
    if (activeDetailBooking.value && activeDetailBooking.value.id === b.id) {
      isDetailModalOpen.value = false;
    }
    emit('order-updated');
  } catch (err) {
    console.error('[markOrderCompleted] Error:', err);
    showToast(err?.response?.data?.message || 'Gagal menandai pesanan selesai.', 'error');
  } finally {
    completingOrderId.value = null;
  }
};

const updateStatusDirectly = async (b, newStatus) => {
  if (newStatus === 'selesai') {
    await markOrderCompleted(b);
    return;
  }
  try {
    if (b._id) {
      await bookingService.updateStatus(b._id, newStatus);
    }
    b.status = newStatus;
    if (!Array.isArray(b.statusHistory)) b.statusHistory = [];
    b.statusHistory.push({
      status: newStatus,
      time: 'Hari ini',
      note: `Status diubah menjadi "${statusLabel(newStatus)}" oleh admin`,
    });
    showToast(`Status pesanan ${b.id} diubah menjadi "${statusLabel(newStatus)}".`);
    emit('order-updated');
  } catch (err) {
    console.warn('[updateStatusDirectly] Backend sync error:', err?.response?.data?.message || err?.message);
    showToast(err?.response?.data?.message || 'Gagal mengubah status pesanan.', 'error');
  }
};

// ==================== MODAL BATALKAN PESANAN ====================
const isCancelModalOpen = ref(false);
const cancelForm = ref({
  reason: 'Permintaan pembatalan dari pelanggan via WhatsApp',
  refundNote: '',
});

const openCancelModal = (b) => {
  activeDetailBooking.value = b;
  cancelForm.value = {
    reason: 'Permintaan pembatalan dari pelanggan via WhatsApp',
    refundNote: b.paymentStatus === 'dp_dibayar' ? 'DP diproses sesuai ketentuan pembatalan.' : '',
  };
  isCancelModalOpen.value = true;
};

const isCancelling = ref(false);
const confirmCancelBooking = async () => {
  if (!activeDetailBooking.value) return;
  const b = activeDetailBooking.value;
  if (!cancelForm.value.reason.trim()) {
    showToast('Alasan pembatalan wajib diisi.', 'error');
    return;
  }
  isCancelling.value = true;
  try {
    if (b._id) {
      await bookingService.updateStatus(b._id, 'dibatalkan', cancelForm.value.reason.trim());
    }
    showToast(`Pesanan ${b.id} berhasil dibatalkan.`);
    isCancelModalOpen.value = false;
    isDetailModalOpen.value = false;
    await fetchBookings();
    emit('order-updated');
  } catch (err) {
    const errMsg = err?.response?.data?.message || err?.message || 'Gagal membatalkan pesanan.';
    console.warn('[confirmCancelBooking] Error:', errMsg);
    showToast(errMsg, 'error');
  } finally {
    isCancelling.value = false;
  }
};

// ==================== MODAL BUAT / EDIT PESANAN (DEKORASI, CATERING, WEDDING) ====================
const isManualModalOpen = ref(false);
const manualSubmitting = ref(false);
const editingBookingId = ref(null);
const editingBookingNumber = ref('');
const isEditingOrder = computed(() => Boolean(editingBookingId.value));
const fullImageUrl = ref('');

const previewFullImage = (url) => {
  if (url) {
    fullImageUrl.value = url;
  }
};

const todayDateStr = computed(() => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
});

const createEmptyStallRow = () => ({
  packageId: '',
  packageName: '',
  pricePerPortion: '',
  portions: null,
});

const manualForm = ref({
  category: 'dekor', // 'dekor' | 'catering' | 'wedding'
  eventDate: '',
  eventName: '',
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  packageName: '',
  packageId: '',
  price: '',
  location: '',
  description: '', // deskripsi untuk menulis isi paket secara manual
  notes: '', // Catatan khusus (PRD 4.5)
  decorArea: '', // Khusus Dekorasi (PRD 4.5): ukuran/area dekor jika diperlukan
  decorImage: '', // Khusus Dekorasi: gambar/foto dekorasi yang dipilih admin
  decorImageMode: 'file', // 'file' | 'url'
  decorImageUrlInput: '',
  guestCount: null, // Khusus Catering / Wedding (PRD 4.5): jumlah tamu atau porsi
  servingTime: '', // Khusus Catering (PRD 4.5): waktu penyajian makanan (HH:mm)
  prasmananPackageId: '', // Khusus Catering: pilihan paket prasmanan/nasi box (opsional)
  prasmananPackageName: '',
  prasmananPrice: '',
  prasmananPortions: null,
  stallItems: [createEmptyStallRow()], // Khusus Catering: pilihan paket stall (opsional, multi-baris)
  additionalNeeds: '', // Khusus Wedding (PRD 4.5)
  editReason: '', // Catatan alasan edit saat mode ubah detail pesanan
  markDpPaid: true,
  dpMethod: 'tunai',
});

const prasmananSubtotal = computed(() => {
  const price = Number(manualForm.value.prasmananPrice) || 0;
  const portions = Number(manualForm.value.prasmananPortions) || 0;
  return price > 0 && portions > 0 ? price * portions : 0;
});

const stallSubtotal = computed(() =>
  (manualForm.value.stallItems || []).reduce((sum, item) => {
    const p = Number(item.pricePerPortion) || 0;
    const qty = Number(item.portions) || 0;
    return sum + (p > 0 && qty > 0 ? p * qty : 0);
  }, 0)
);

const cateringAutoTotal = computed(() => prasmananSubtotal.value + stallSubtotal.value);

const syncCateringTotalPrice = () => {
  if (manualForm.value.category !== 'catering') return;
  const total = cateringAutoTotal.value;
  if (total > 0) {
    manualForm.value.price = total;
  } else if (!manualForm.value.prasmananPackageName && !(manualForm.value.stallItems || []).some((s) => s.packageName)) {
    manualForm.value.price = '';
  }
};

const openManualModal = (presetCategory = 'dekor') => {
  const cat = typeof presetCategory === 'string' ? presetCategory : 'dekor';
  editingBookingId.value = null;
  editingBookingNumber.value = '';
  manualForm.value = {
    category: cat,
    eventDate: new Date().toISOString().split('T')[0],
    eventName: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    packageName: '',
    packageId: '',
    price: '',
    location: '',
    description: '',
    notes: '',
    decorArea: '',
    decorImage: '',
    decorImageMode: 'file',
    decorImageUrlInput: '',
    guestCount: cat === 'catering' ? 500 : null,
    servingTime: cat === 'catering' ? '11:30' : '',
    prasmananPackageId: '',
    prasmananPackageName: '',
    prasmananPrice: '',
    prasmananPortions: null,
    stallItems: [createEmptyStallRow()],
    additionalNeeds: '',
    editReason: '',
    markDpPaid: true,
    dpMethod: 'tunai',
  };
  fetchPackages();
  isManualModalOpen.value = true;
};

const openEditOrderModal = (b) => {
  if (!b) return;
  const mongoId = b._id || b.id;
  if (!mongoId || !/^[0-9a-fA-F]{24}$/.test(String(mongoId))) {
    showToast('Pesanan ini belum tersimpan di database sehingga tidak dapat diedit.', 'error');
    return;
  }
  editingBookingId.value = String(mongoId);
  editingBookingNumber.value = b.id || b.bookingNumber || '';

  const rawDecorImg = b.formData?.decorImage || '';
  const pkgId = b.package?.id && /^[0-9a-fA-F]{24}$/.test(String(b.package.id)) ? String(b.package.id) : '';
  const fd = b.formData || {};

  let prasmananName = fd.prasmananPackageName || '';
  let prasmananPrice = fd.prasmananPrice ?? '';
  let prasmananPortions = fd.prasmananPortions ?? null;
  let loadedStalls = Array.isArray(fd.stallItems) && fd.stallItems.length > 0
    ? fd.stallItems.map((s) => ({
        packageId: s.packageId || '',
        packageName: s.packageName || '',
        pricePerPortion: s.pricePerPortion ?? '',
        portions: s.portions ?? null,
      }))
    : [createEmptyStallRow()];

  // Dukungan kompatibilitas untuk pesanan catering lama yang belum menyimpan formData prasmanan/stall terpisah
  if (b.category === 'catering' && !prasmananName && (!fd.stallItems || fd.stallItems.length === 0)) {
    prasmananName = b.package?.name || '';
    const rawUnit = Number(b.package?.price || 0);
    if (rawUnit > 0 && rawUnit < 500000) {
      prasmananPrice = rawUnit;
    }
    prasmananPortions = b.guestCount ?? null;
  }

  manualForm.value = {
    category: b.category || 'dekor',
    eventDate: b.eventDate ? String(b.eventDate).split('T')[0] : '',
    eventName: b.eventName || '',
    customerName: b.customer?.name || '',
    customerPhone: b.customer?.phone && b.customer.phone !== '-' ? b.customer.phone : '',
    customerEmail: b.customer?.email && b.customer.email !== '-' ? b.customer.email : '',
    packageName: b.package?.name || '',
    packageId: pkgId,
    price: getOrderTotalPayment(b) || b.package?.price || '',
    location: b.location || '',
    description: b.package?.description || '',
    notes: b.notes || '',
    decorArea: fd.decorArea || '',
    decorImage: rawDecorImg,
    decorImageMode: rawDecorImg.startsWith('http') ? 'url' : 'file',
    decorImageUrlInput: rawDecorImg.startsWith('http') ? rawDecorImg : '',
    guestCount: b.guestCount ?? (b.category === 'catering' ? 500 : null),
    servingTime: fd.servingTime || '',
    prasmananPackageId: pkgId,
    prasmananPackageName: prasmananName,
    prasmananPrice,
    prasmananPortions,
    stallItems: loadedStalls,
    additionalNeeds: fd.additionalNeeds || '',
    editReason: '',
    markDpPaid: b.paymentStatus !== 'belum_dp',
    dpMethod: b.dpPayment?.method || 'tunai',
  };
  fetchPackages();
  isManualModalOpen.value = true;
};

// Handler perubahan paket dari dropdown paket tersedia (Dekor / Wedding)
const onPackageSelect = () => {
  const selectedPkg = availablePackages.value.find((p) => p.id === manualForm.value.packageId);
  if (selectedPkg) {
    manualForm.value.packageName = selectedPkg.name;
    manualForm.value.price = selectedPkg.price;
    if (selectedPkg.description && !manualForm.value.description) {
      manualForm.value.description = selectedPkg.description;
    }
  }
};

const onPrasmananPackageSelect = () => {
  const selectedPkg = prasmananPackages.value.find((p) => p.id === manualForm.value.prasmananPackageId);
  if (selectedPkg) {
    manualForm.value.prasmananPackageName = selectedPkg.name;
    manualForm.value.prasmananPrice = selectedPkg.price;
    if (!manualForm.value.prasmananPortions) {
      manualForm.value.prasmananPortions = 500;
    }
    if (selectedPkg.description && !manualForm.value.description) {
      manualForm.value.description = selectedPkg.description;
    }
    syncCateringTotalPrice();
  }
};

const onStallPackageSelect = (idx) => {
  const row = manualForm.value.stallItems[idx];
  if (!row) return;
  const selectedPkg = stallPackages.value.find((p) => p.id === row.packageId);
  if (selectedPkg) {
    row.packageName = selectedPkg.name;
    row.pricePerPortion = selectedPkg.price;
    if (!row.portions) {
      row.portions = 200;
    }
    syncCateringTotalPrice();
  }
};

const addStallRow = () => {
  manualForm.value.stallItems.push(createEmptyStallRow());
};

const removeStallRow = (idx) => {
  if (manualForm.value.stallItems.length > 1) {
    manualForm.value.stallItems.splice(idx, 1);
  } else {
    manualForm.value.stallItems[0] = createEmptyStallRow();
  }
  syncCateringTotalPrice();
};

// Handler Upload Gambar Dekorasi dengan Client-Side Compression
const handleDecorImageUpload = (event) => {
  const file = event.target.files?.[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    alert('Harap pilih file gambar (JPG, PNG, atau WebP).');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 1200;
      let width = img.width;
      let height = img.height;

      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      manualForm.value.decorImage = canvas.toDataURL('image/jpeg', 0.85);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

const applyDecorImageUrl = () => {
  const url = manualForm.value.decorImageUrlInput?.trim();
  if (!url) {
    alert('Masukkan tautan / URL gambar yang valid.');
    return;
  }
  manualForm.value.decorImage = url;
};

const removeDecorImage = () => {
  manualForm.value.decorImage = '';
  manualForm.value.decorImageUrlInput = '';
};

const isUpdatingDetailDecor = ref(false);
const detailDecorFileInput = ref(null);
const detailDecorUrlInput = ref('');

const saveDetailDecorImage = async (imageVal) => {
  const target = activeDetailBooking.value;
  if (!target?._id) return;
  isUpdatingDetailDecor.value = true;
  try {
    const nextFormData = {
      ...(target.formData || {}),
      decorImage: imageVal,
    };
    await bookingService.updateBooking(target._id, { formData: nextFormData });
    target.formData = nextFormData;
    detailDecorUrlInput.value = '';
    showToast(imageVal ? 'Gambar dekorasi berhasil disimpan ke pesanan!' : 'Gambar dekorasi dihapus dari pesanan.');
    await fetchBookings();
    emit('order-updated');
  } catch (err) {
    showToast(err?.response?.data?.message || err?.message || 'Gagal memperbarui gambar dekorasi.', 'error');
  } finally {
    isUpdatingDetailDecor.value = false;
  }
};

const openAdminSelfDesignCanvas = (booking) => {
  if (!booking) return;
  const bookingCode = booking.id || booking.bookingNumber || '';
  const designId = booking.formData?.selfDesignId || '';
  router.push({
    path: '/self-design',
    query: {
      mode: 'admin',
      ...(bookingCode ? { bookingCode } : {}),
      ...(designId ? { designId } : {}),
    },
  });
};

const handleDetailDecorFileChange = (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Harap pilih file gambar (JPG, PNG, atau WebP).', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 1200;
      let width = img.width;
      let height = img.height;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      saveDetailDecorImage(dataUrl);
    };
    img.src = e.target?.result;
  };
  reader.readAsDataURL(file);
  event.target.value = '';
};

const applyDetailDecorUrl = () => {
  const url = detailDecorUrlInput.value.trim();
  if (!url) {
    showToast('Masukkan URL gambar yang valid.', 'error');
    return;
  }
  saveDetailDecorImage(url);
};

// Simpan Pesanan Manual (Buat Baru atau Edit Detail Pesanan) ke Database MongoDB & Kalender
const saveManualBooking = async () => {
  if (!manualForm.value.eventDate) {
    alert('Pilih tanggal acara.');
    return;
  }
  if (!isEditingOrder.value && manualForm.value.eventDate < todayDateStr.value) {
    alert('Tanggal acara tidak boleh di masa lalu.');
    return;
  }
  if (!manualForm.value.eventName.trim() || manualForm.value.eventName.trim().length < 3) {
    alert('Nama acara / pengantin wajib diisi minimal 3 karakter.');
    return;
  }
  if (!manualForm.value.location.trim() || manualForm.value.location.trim().length < 3) {
    alert('Lokasi / gedung acara wajib diisi minimal 3 karakter.');
    return;
  }
  if (!manualForm.value.customerName.trim() || manualForm.value.customerName.trim().length < 2) {
    alert('Nama pemesan / klien wajib diisi minimal 2 karakter.');
    return;
  }

  // Validasi nomor telepon format Indonesia
  const phoneClean = manualForm.value.customerPhone.replace(/\D/g, '');
  let normalizedPhone = phoneClean;
  if (normalizedPhone.startsWith('0')) {
    normalizedPhone = '62' + normalizedPhone.slice(1);
  }
  const phoneRegex = /^628[1-9][0-9]{7,11}$/;
  if (!phoneRegex.test(normalizedPhone)) {
    alert('Nomor WhatsApp tidak valid. Format Indonesia harus diawali 08/628 dan terdiri dari 10-14 digit.');
    return;
  }

  // Validasi email jika diisi
  if (manualForm.value.customerEmail?.trim()) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(manualForm.value.customerEmail.trim())) {
      alert('Format email tidak valid.');
      return;
    }
  }

  // Persiapan & validasi khusus catering (Prasmanan dan/atau Stall)
  let validStalls = [];
  let hasPrasmanan = false;
  let computedCateringPkgName = manualForm.value.packageName.trim();
  let computedCateringGuestCount = manualForm.value.guestCount;

  if (manualForm.value.category === 'catering') {
    const pName = (manualForm.value.prasmananPackageName || '').trim();
    const pPrice = Number(manualForm.value.prasmananPrice) || 0;
    const pPortions = Number(manualForm.value.prasmananPortions) || 0;
    hasPrasmanan = Boolean(pName || pPrice > 0 || pPortions > 0);

    validStalls = (manualForm.value.stallItems || [])
      .filter((s) => (s.packageName && s.packageName.trim()) || Number(s.portions) > 0 || Number(s.pricePerPortion) > 0)
      .map((s) => ({
        packageId: s.packageId || '',
        packageName: (s.packageName || '').trim() || 'Paket Stall',
        pricePerPortion: Number(s.pricePerPortion) || 0,
        portions: Number(s.portions) || 0,
      }));

    if (!hasPrasmanan && validStalls.length === 0) {
      alert('Harap isi minimal salah satu layanan catering: Paket Prasmanan atau Paket Stall.');
      return;
    }

    if (!isEditingOrder.value && !manualForm.value.servingTime) {
      alert('Waktu penyajian makanan wajib diisi.');
      return;
    }

    const partsName = [];
    if (hasPrasmanan) {
      partsName.push(pName || 'Paket Prasmanan');
    }
    if (validStalls.length > 0) {
      const stallNames = validStalls.map((s) => s.packageName).join(', ');
      partsName.push(`Stall: ${stallNames}`);
    }
    computedCateringPkgName = partsName.join(' + ') || 'Paket Catering Khusus';

    const totalStallPortions = validStalls.reduce((acc, s) => acc + (s.portions || 0), 0);
    computedCateringGuestCount = (pPortions + totalStallPortions) || Number(manualForm.value.guestCount) || 1;
  }

  manualSubmitting.value = true;
  try {
    let parsedPrice =
      manualForm.value.price !== '' && manualForm.value.price !== null && !isNaN(Number(manualForm.value.price))
        ? Number(manualForm.value.price)
        : null;
    if (manualForm.value.category === 'catering' && (parsedPrice === null || parsedPrice === 0) && cateringAutoTotal.value > 0) {
      parsedPrice = cateringAutoTotal.value;
    }

    const catLabel =
      manualForm.value.category === 'dekor'
        ? 'Dekorasi'
        : (manualForm.value.category === 'catering' ? 'Catering' : 'Wedding');

    // Susun formData sesuai pertanyaan spesifik PRD 4.5 + rincian Prasmanan & Stall
    const formData = {};
    if (manualForm.value.category === 'dekor') {
      if (manualForm.value.decorArea?.trim()) {
        formData.decorArea = manualForm.value.decorArea.trim();
      }
      if (manualForm.value.decorImage) {
        formData.decorImage = manualForm.value.decorImage;
      }
    } else if (manualForm.value.category === 'catering') {
      if (manualForm.value.servingTime?.trim()) {
        formData.servingTime = manualForm.value.servingTime.trim();
      }
      if (hasPrasmanan) {
        if (manualForm.value.prasmananPackageName?.trim()) {
          formData.prasmananPackageName = manualForm.value.prasmananPackageName.trim();
        }
        if (manualForm.value.prasmananPrice !== '' && manualForm.value.prasmananPrice !== null && !isNaN(Number(manualForm.value.prasmananPrice))) {
          formData.prasmananPrice = Number(manualForm.value.prasmananPrice);
        }
        if (manualForm.value.prasmananPortions && Number(manualForm.value.prasmananPortions) > 0) {
          formData.prasmananPortions = Number(manualForm.value.prasmananPortions);
        }
      }
      if (validStalls.length > 0) {
        formData.stallItems = validStalls;
      }
    } else if (manualForm.value.category === 'wedding') {
      if (manualForm.value.additionalNeeds?.trim()) {
        formData.additionalNeeds = manualForm.value.additionalNeeds.trim();
      }
    }

    const finalPackageName =
      manualForm.value.category === 'catering'
        ? computedCateringPkgName
        : (manualForm.value.packageName.trim() || `Paket ${catLabel} Khusus`);

    let finalDescription = manualForm.value.description?.trim() || '';
    if (manualForm.value.category === 'catering' && !finalDescription) {
      const autoDescLines = [];
      if (hasPrasmanan) {
        autoDescLines.push(
          `Prasmanan: ${manualForm.value.prasmananPackageName?.trim() || 'Paket Prasmanan'}${
            manualForm.value.prasmananPortions ? ` (${manualForm.value.prasmananPortions} porsi)` : ''
          }`
        );
      }
      validStalls.forEach((s) => {
        autoDescLines.push(`Stall: ${s.packageName}${s.portions ? ` (${s.portions} porsi)` : ''}`);
      });
      finalDescription = autoDescLines.join('\n');
    }

    if (isEditingOrder.value) {
      const targetId = editingBookingId.value;
      const pkgIdCandidate =
        manualForm.value.category === 'catering'
          ? manualForm.value.prasmananPackageId
          : manualForm.value.packageId;
      const validPkgId = /^[0-9a-fA-F]{24}$/.test(pkgIdCandidate || '')
        ? pkgIdCandidate
        : null;

      const editPayload = {
        category: manualForm.value.category,
        eventDate: manualForm.value.eventDate,
        eventName: manualForm.value.eventName.trim(),
        location: manualForm.value.location.trim(),
        customer: {
          name: manualForm.value.customerName.trim(),
          phone: manualForm.value.customerPhone.trim(),
          email: manualForm.value.customerEmail?.trim() || '',
        },
        packageId: validPkgId,
        packageSnapshot: {
          name: finalPackageName,
          price: parsedPrice,
          category: manualForm.value.category,
          description: finalDescription,
        },
        totalPrice: parsedPrice,
        formData,
        guestCount:
          manualForm.value.category === 'catering'
            ? computedCateringGuestCount
            : (manualForm.value.category === 'wedding' && manualForm.value.guestCount
                ? Number(manualForm.value.guestCount)
                : null),
        notes: manualForm.value.notes?.trim() || '',
        editReason: manualForm.value.editReason?.trim() || undefined,
      };

      await bookingService.updateBooking(targetId, editPayload);
      showToast(`Detail pesanan ${editingBookingNumber.value || ''} berhasil diperbarui!`);
      isManualModalOpen.value = false;
      editingBookingId.value = null;
      editingBookingNumber.value = '';

      await fetchBookings();
      if (isDetailModalOpen.value && activeDetailBooking.value) {
        const refreshed = bookings.value.find(
          (item) => String(item._id || item.id) === String(targetId)
        );
        if (refreshed) {
          activeDetailBooking.value = refreshed;
        }
      }
      emit('order-updated');
      return;
    }

    const payload = {
      category: manualForm.value.category,
      eventDate: manualForm.value.eventDate,
      eventName: manualForm.value.eventName.trim(),
      location: manualForm.value.location.trim(),
      customer: {
        name: manualForm.value.customerName.trim(),
        phone: manualForm.value.customerPhone.trim(),
        email: manualForm.value.customerEmail?.trim() || undefined,
      },
      packageSnapshot: {
        name: finalPackageName,
        price: parsedPrice,
        description: finalDescription,
      },
      totalPrice: parsedPrice,
      formData,
      guestCount:
        manualForm.value.category === 'catering'
          ? computedCateringGuestCount
          : (manualForm.value.category === 'wedding' && manualForm.value.guestCount
              ? Number(manualForm.value.guestCount)
              : undefined),
      notes: manualForm.value.notes?.trim() || finalDescription || undefined,
      dpPaid: manualForm.value.markDpPaid,
      dpMethod: manualForm.value.dpMethod || 'tunai',
    };

    const res = await bookingService.createManualBooking(payload);

    // Optimistically tambahkan pesanan ke tabel agar langsung terlihat seketika
    const created = res?.data || res;
    if (created) {
      const optimisticBooking = {
        id: created.bookingNumber || created._id || `KL-${Date.now().toString().slice(-4)}`,
        _id: created._id || created.id,
        bookingNumber: created.bookingNumber || created._id,
        customer: {
          name: created.customerSnapshot?.name || payload.customer.name,
          phone: created.customerSnapshot?.phone || payload.customer.phone,
          email: created.customerSnapshot?.email || payload.customer.email || '-',
        },
        package: {
          id: created.package || 'custom',
          name: created.packageSnapshot?.name || payload.packageSnapshot.name,
          category: created.category || payload.category,
          price: created.packageSnapshot?.price ?? payload.packageSnapshot.price ?? 0,
          description: created.packageSnapshot?.description || payload.packageSnapshot.description || '',
        },
        category: created.category || payload.category,
        totalPrice: created.totalPrice ?? payload.totalPrice ?? created.packageSnapshot?.price ?? payload.packageSnapshot.price ?? 0,
        eventDate: (created.eventDate || payload.eventDate).split('T')[0],
        eventName: created.eventName || payload.eventName,
        location: created.location || payload.location,
        guestCount: created.guestCount || payload.guestCount,
        notes: created.notes || payload.notes || '',
        formData: created.formData || payload.formData || {},
        source: 'manual',
        status: created.status || (payload.dpPaid ? 'terkonfirmasi' : 'menunggu_dp'),
        paymentStatus: created.paymentStatus || (payload.dpPaid ? 'dp_dibayar' : 'belum_dp'),
        createdAt: created.createdAt || new Date().toISOString(),
        expiresAt: created.expiresAt || null,
        dpPayment: {
          amount: created.dpAmount || 1000000,
          paidAt: payload.dpPaid ? new Date().toISOString() : null,
          method: payload.dpMethod || 'tunai',
        },
        settlementPayment: {
          amount: Math.max(0, (payload.packageSnapshot.price || 0) - 1000000),
          paidAt: null,
          method: null,
          notes: '',
        },
        design: {
          status: 'belum_dibuat',
          pngUrl: null,
        },
        statusHistory: created.statusHistory || [],
      };

      const existIdx = bookings.value.findIndex((b) => (b.id && b.id === optimisticBooking.id) || (b._id && b._id === optimisticBooking._id));
      if (existIdx === -1) {
        bookings.value.unshift(optimisticBooking);
      } else {
        bookings.value[existIdx] = optimisticBooking;
      }
    }

    showToast(`Pesanan manual "${payload.eventName}" (${catLabel}) berhasil disimpan & disinkronkan ke kalender!`);
    isManualModalOpen.value = false;

    // Refresh daftar pesanan langsung dari MongoDB Atlas & notifikasi parent dashboard
    await fetchBookings();
    emit('order-updated');
  } catch (err) {
    console.error('[saveManualBooking] Error:', err);
    let errMsg = err?.response?.data?.message || err?.message || 'Gagal menyimpan pesanan manual.';
    if (err?.response?.data?.errors && Array.isArray(err.response.data.errors) && err.response.data.errors.length > 0) {
      const detailItems = err.response.data.errors.map((e) => `• ${e.field ? `[${e.field}] ` : ''}${e.message}`).join('\n');
      errMsg = `${errMsg}:\n\n${detailItems}`;
    }
    showToast(err?.response?.data?.message || 'Data yang dikirim tidak valid', 'error');
    alert('Gagal menyimpan pesanan manual:\n\n' + errMsg);
  } finally {
    manualSubmitting.value = false;
  }
};

// Status Helpers
const statusLabel = (st) => {
  switch (st) {
    case 'menunggu_dp': return 'Menunggu Upload DP';
    case 'menunggu_verifikasi': return 'Menunggu Konfirmasi DP';
    case 'terkonfirmasi': return 'Terkonfirmasi';
    case 'berlangsung': return 'Berlangsung';
    case 'selesai': return 'Selesai';
    case 'dibatalkan': return 'Dibatalkan';
    default: return st;
  }
};

const paymentLabel = (pay) => {
  switch (pay) {
    case 'belum_dp': return 'Belum DP';
    case 'dp_dibayar': return 'DP Dibayar';
    case 'lunas': return 'Lunas';
    default: return pay;
  }
};

const fetchBookings = async () => {
  isLoading.value = true;
  try {
    const res = await bookingService.getBookings({ limit: 100 });
    const list =
      res?.data?.items ||
      res?.data?.bookings ||
      res?.items ||
      res?.bookings ||
      (Array.isArray(res?.data) ? res.data : []);

    if (Array.isArray(list) && list.length > 0) {
      bookings.value = list.map((b) => ({
        id: b.bookingNumber || b._id,
        _id: b._id,
        bookingNumber: b.bookingNumber || b._id,
        customer: {
          name: b.customerSnapshot?.name || b.customer?.name || b.contactName || 'Pelanggan',
          phone: b.customerSnapshot?.phone || b.customer?.phone || b.contactPhone || '-',
          email: b.customerSnapshot?.email || b.customer?.email || b.contactEmail || '-',
        },
        package: {
          id: b.package?._id || b.packageSnapshot?.name || 'Paket',
          name: b.packageSnapshot?.name || b.package?.name || 'Paket Layanan',
          category: b.category || b.package?.category || 'dekor',
          price: b.packageSnapshot?.price ?? b.package?.price ?? b.totalPrice ?? 0,
          description: b.packageSnapshot?.description || b.package?.description || b.notes || '',
        },
        category: b.category,
        totalPrice: b.totalPrice ?? b.packageSnapshot?.price ?? b.package?.price ?? 0,
        eventDate: b.eventDate ? b.eventDate.split('T')[0] : '',
        eventName: b.eventName,
        location: b.location,
        guestCount: b.guestCount,
        notes: b.notes || '',
        formData: b.formData || {},
        source: b.source || 'website',
        status: b.status,
        paymentStatus: b.paymentStatus,
        createdAt: b.createdAt,
        expiresAt: b.expiresAt,
        dpPayment: {
          amount: b.dpAmount || 1000000,
          paidAt: b.dpPaidAt,
          method: b.dpMethod,
        },
        pendingDpPayment: b.pendingDpPayment || null,
        settlementPayment: {
          amount: Math.max(0, (b.totalPrice || b.packageSnapshot?.price || 0) - (b.dpAmount || 1000000)),
          paidAt: b.settlementPaidAt,
          method: b.settlementMethod,
          notes: b.settlementNote || '',
        },
        design: {
          status: b.design?.status || 'belum_dibuat',
          pngUrl: b.design?.pngUrl || null,
        },
        statusHistory: b.statusHistory || [],
      }));
    }
  } catch (err) {
    console.warn('[KelolaPesanan] Gagal memuat dari backend:', err?.message);
  } finally {
    isLoading.value = false;
  }
};

const syncIncomingProps = () => {
  if (props.initialStatus) {
    selectedStatus.value = props.initialStatus;
  }
  if (props.initialSearchQuery) {
    searchQuery.value = props.initialSearchQuery;
  }
  if (props.openManualBookingOnMount) {
    openManualModal();
  }
  if (props.initialBookingId && bookings.value.length > 0) {
    const target = bookings.value.find(
      (b) => b.id === props.initialBookingId || b._id === props.initialBookingId || b.bookingNumber === props.initialBookingId
    );
    if (target) {
      openDetailModal(target);
    }
  }
};

watch(() => props.openManualBookingOnMount, (val) => {
  if (val) openManualModal();
});

watch(() => props.initialStatus, (val) => {
  if (val) selectedStatus.value = val;
});

watch(() => props.initialSearchQuery, (val) => {
  if (val !== undefined) searchQuery.value = val;
});

watch(() => props.initialBookingId, (val) => {
  if (val && bookings.value.length > 0) {
    const target = bookings.value.find(
      (b) => b.id === val || b._id === val || b.bookingNumber === val
    );
    if (target) {
      openDetailModal(target);
    }
  }
});

onMounted(async () => {
  await fetchBookings();
  fetchPackages();
  syncIncomingProps();
});
</script>

<template>
  <div class="kelola-pesanan-view">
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
        <span class="eyebrow">ORDER MANAGEMENT</span>
        <h2>Kelola <span>Pesanan Pelanggan</span></h2>
        <p>Pantau status booking, verifikasi DP, catat pelunasan, dan input pesanan manual dari WhatsApp.</p>
      </div>

      <div class="header-actions">
        <button class="btn-primary" @click="openManualModal()">
          <span class="btn-icon">+</span> Buat Pesanan Manual
        </button>
      </div>
    </div>

    <!-- STATS OVERVIEW CARDS -->
    <div class="stats-overview">
      <div class="stat-pill" :class="{ active: selectedStatus === 'all' }" @click="selectedStatus = 'all'">
        <div class="pill-icon gold">▦</div>
        <div class="pill-info">
          <span class="pill-label">Total Pesanan</span>
          <strong class="pill-value">{{ stats.total }}</strong>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedStatus === 'belum_terkonfirmasi' }" @click="selectedStatus = 'belum_terkonfirmasi'">
        <div class="pill-icon red">⏳</div>
        <div class="pill-info">
          <span class="pill-label">Pesanan Masuk (Belum Konfirmasi)</span>
          <strong class="pill-value text-red">{{ stats.belum_terkonfirmasi }}</strong>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedStatus === 'terkonfirmasi' }" @click="selectedStatus = 'terkonfirmasi'">
        <div class="pill-icon green">✓</div>
        <div class="pill-info">
          <span class="pill-label">Terkonfirmasi (DP Masuk)</span>
          <strong class="pill-value text-green">{{ stats.terkonfirmasi }}</strong>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedStatus === 'berlangsung' }" @click="selectedStatus = 'berlangsung'">
        <div class="pill-icon blue">⚡</div>
        <div class="pill-info">
          <span class="pill-label">Acara Berlangsung</span>
          <strong class="pill-value text-blue">{{ stats.berlangsung }}</strong>
        </div>
      </div>
    </div>

    <!-- PANEL KHUSUS: PESANAN MASUK WEBSITE (BELUM TERKONFIRMASI DP) -->
    <section v-if="unconfirmedBookings.length > 0" class="incoming-orders-panel">
      <div class="incoming-panel-header">
        <div>
          <h3 class="incoming-title">
            <span>📥 Pesanan Masuk Website (Menunggu Konfirmasi DP)</span>
            <span class="incoming-count-badge">{{ unconfirmedBookings.length }}</span>
          </h3>
          <p class="incoming-subtitle">
            Periksa bukti transfer DP dari client. Klik <strong>Konfirmasi DP Masuk</strong> agar tanggal acara &amp; paket resmi masuk ke <strong>Jadwal Kalender</strong> dan <strong>List Pesanan</strong>.
          </p>
        </div>
      </div>

      <div class="incoming-cards-list">
        <div
          v-for="item in paginatedUnconfirmedBookings"
          :key="'inc-' + item.id"
          class="incoming-order-card"
          :class="{ 'ready-confirm': item.status === 'menunggu_verifikasi' }"
          @click="openDetailModal(item)"
        >
          <div class="incoming-card-main">
            <div class="incoming-card-top">
              <span class="order-card-id">{{ item.id }}</span>
              <span class="status-badge" :class="item.status">{{ statusLabel(item.status) }}</span>
              <span class="cat-micro-pill" :class="item.category">
                {{ item.category === 'dekor' ? '🌸 Dekor' : item.category === 'catering' ? '🍽️ Catering' : '💍 Wedding' }}
              </span>
            </div>

            <div class="incoming-card-info">
              <strong class="incoming-pkg">{{ item.package.name }}</strong>
              <span class="incoming-meta">
                👤 {{ item.customer.name }} ({{ item.customer.phone }}) • 📅 {{ formatDateIndo(item.eventDate) }} • 📍 {{ item.location }}
              </span>
              <span class="incoming-price">Total: {{ formatRupiah(getOrderTotalPayment(item)) }} • DP: {{ formatRupiah(item.dpPayment?.amount || 1000000) }}</span>
            </div>
          </div>

          <div class="incoming-card-actions" @click.stop>
            <button
              v-if="item.pendingDpPayment?._id"
              type="button"
              class="btn-action info"
              title="Lihat Foto Bukti Transfer DP"
              @click="openDetailModal(item)"
            >
              🖼️ Lihat Bukti DP
            </button>
            <button
              v-if="item.pendingDpPayment?._id"
              type="button"
              class="btn-confirm-dp"
              :disabled="confirmingPaymentId === item.pendingDpPayment._id"
              @click="confirmDpPayment(item)"
            >
              ✓ {{ confirmingPaymentId === item.pendingDpPayment._id ? 'Mengonfirmasi...' : 'Konfirmasi DP Masuk' }}
            </button>
            <button
              v-if="item.pendingDpPayment?._id"
              type="button"
              class="btn-action danger"
              :disabled="confirmingPaymentId === item.pendingDpPayment._id"
              @click="rejectDpPayment(item)"
            >
              ✕ Tolak
            </button>
            <span v-else class="waiting-proof-tag">Menunggu client unggah bukti DP</span>
            <button type="button" class="btn-action primary" @click="openDetailModal(item)">
              Detail ➔
            </button>
          </div>
        </div>
      </div>

      <!-- Pagination Panah Kiri/Kanan Pesanan Masuk -->
      <div v-if="unconfirmedBookings.length > ITEMS_PER_PAGE" class="list-pagination-bar">
        <span class="pagination-info">
          Menampilkan {{ (incomingPage - 1) * ITEMS_PER_PAGE + 1 }}–{{ Math.min(incomingPage * ITEMS_PER_PAGE, unconfirmedBookings.length) }} dari {{ unconfirmedBookings.length }} pesanan masuk
        </span>
        <div class="pagination-arrows">
          <button type="button" class="btn-page-arrow" :disabled="incomingPage <= 1" @click="incomingPage--" title="Sebelumnya">‹</button>
          <span class="page-indicator">{{ incomingPage }} / {{ incomingTotalPages }}</span>
          <button type="button" class="btn-page-arrow" :disabled="incomingPage >= incomingTotalPages" @click="incomingPage++" title="Selanjutnya">›</button>
        </div>
      </div>
    </section>

    <!-- TOOLBAR: FILTER & SEARCH -->
    <div class="toolbar-panel">
      <!-- CATEGORY TABS -->
      <div class="category-tabs">
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'semua' }"
          @click="selectedCategory = 'semua'"
        >
          Semua Kategori
        </button>
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'dekor' }"
          @click="selectedCategory = 'dekor'"
        >
          🌸 Dekor
        </button>
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'catering' }"
          @click="selectedCategory = 'catering'"
        >
          🍽️ Catering
        </button>
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'wedding' }"
          @click="selectedCategory = 'wedding'"
        >
          💍 Wedding
        </button>
      </div>

      <!-- FILTERS -->
      <div class="filter-controls">
        <!-- SEARCH BOX -->
        <div class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari ID, pelanggan, acara..."
          />
          <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">×</button>
        </div>

        <!-- STATUS PESANAN -->
        <select v-model="selectedStatus" class="select-dropdown">
          <option value="all">Pesanan Terkonfirmasi & Aktif</option>
          <option value="belum_terkonfirmasi">Pesanan Masuk (Belum Konfirmasi)</option>
          <option value="menunggu_verifikasi">Menunggu Konfirmasi DP</option>
          <option value="menunggu_dp">Menunggu Upload DP</option>
          <option value="terkonfirmasi">Terkonfirmasi</option>
          <option value="berlangsung">Berlangsung</option>
          <option value="selesai">Selesai</option>
          <option value="dibatalkan">Dibatalkan</option>
        </select>

        <!-- STATUS PEMBAYARAN -->
        <select v-model="selectedPayment" class="select-dropdown">
          <option value="all">Semua Pembayaran</option>
          <option value="belum_dp">Belum DP</option>
          <option value="dp_dibayar">DP Dibayar</option>
          <option value="lunas">Lunas</option>
        </select>

        <!-- SORT -->
        <select v-model="sortBy" class="select-dropdown">
          <option value="terbaru">Terbaru Masuk</option>
          <option value="tanggal_asc">Tanggal Terdekat</option>
          <option value="tanggal_desc">Tanggal Terjauh</option>
        </select>

        <!-- VIEW TOGGLE -->
        <div class="view-toggle">
          <button
            class="view-btn"
            :class="{ active: viewMode === 'table' }"
            title="Table View"
            @click="viewMode = 'table'"
          >
            ▤
          </button>
          <button
            class="view-btn"
            :class="{ active: viewMode === 'grid' }"
            title="Grid Cards"
            @click="viewMode = 'grid'"
          >
            ▦
          </button>
        </div>
      </div>
    </div>

    <!-- EMPTY STATE -->
    <div v-if="!filteredBookings.length" class="empty-state">
      <div class="empty-icon">▤</div>
      <h3>Tidak Ada Pesanan Ditemukan</h3>
      <p>Tidak ada data pesanan yang cocok dengan filter atau kata kunci pencarian Anda.</p>
      <button class="btn-secondary" @click="selectedCategory = 'semua'; selectedStatus = 'all'; selectedPayment = 'all'; searchQuery = '';">
        Reset Filter
      </button>
    </div>

    <!-- DATA DISPLAY: TABLE VIEW (DEFAULT & COMPREHENSIVE) -->
    <div v-else-if="viewMode === 'table'" class="panel table-panel draft-table-panel">
      <div class="table-wrapper">
        <table class="orders-table-synced">
          <thead>
            <tr>
              <th style="width: 140px;">Tanggal</th>
              <th style="width: 170px;">Nama Pemesan</th>
              <th style="width: 190px;">Nama Pengantin / Acara</th>
              <th style="width: 170px;">Venue / Lokasi</th>
              <th style="width: 160px;">Total Pembayaran</th>
              <th>Rincian / Isi Paket</th>
              <th style="width: 140px;">Status & Pembayaran</th>
              <th style="width: 140px; text-align: right;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="b in paginatedFilteredBookings"
              :key="b.id"
              class="clickable-row order-row"
              title="Klik baris untuk membuka detail pesanan"
              @click="openDetailModal(b)"
            >
              <!-- TANGGAL ACARA -->
              <td>
                <div class="draft-date-badge" :class="{ 'is-past': isPastEvent(b.eventDate) && b.status !== 'selesai' && b.status !== 'dibatalkan' }">
                  <span class="cal-icon">📅</span>
                  <strong>{{ formatDateIndo(b.eventDate) }}</strong>
                </div>
                <span
                  v-if="isPastEvent(b.eventDate) && b.status !== 'selesai' && b.status !== 'dibatalkan'"
                  class="past-event-tag"
                  title="Tanggal acara telah lewat, tandai sebagai Selesai"
                >
                  ⏰ Lewat Tanggal
                </span>
                <div class="order-sub-id">
                  <small>{{ b.id }}</small>
                  <span class="source-micro-tag" :class="b.source">
                    {{ b.source === 'manual' ? 'Manual' : 'Web' }}
                  </span>
                </div>
              </td>

              <!-- NAMA PEMESAN -->
              <td>
                <div class="draft-customer-cell">
                  <strong>👤 {{ b.customer.name }}</strong>
                  <div class="customer-wa-btn-wrap" @click.stop>
                    <button
                      v-if="b.customer.phone && b.customer.phone !== '-'"
                      class="btn-wa-link-small"
                      title="Kirim Pesan WhatsApp"
                      @click="openWhatsAppChat(b.customer.phone, `Halo Kak ${b.customer.name}, perihal pesanan ${b.id} (${b.package.name}) di Kalila...`)"
                    >
                      💬 {{ b.customer.phone }}
                    </button>
                  </div>
                </div>
              </td>

              <!-- NAMA PENGANTIN / ACARA -->
              <td>
                <div class="draft-event-name">
                  <strong>{{ b.eventName }}</strong>
                  <span class="cat-micro-pill" :class="b.category">
                    {{ b.category === 'dekor' ? '🌸 Dekor' : b.category === 'catering' ? '🍽️ Catering' : '💍 Wedding' }}
                  </span>
                </div>
              </td>

              <!-- VENUE / LOKASI -->
              <td>
                <div class="draft-venue-cell">
                  <span class="venue-icon">📍</span>
                  <span class="venue-text" :title="b.location">{{ b.location }}</span>
                </div>
              </td>

              <!-- TOTAL PEMBAYARAN -->
              <td>
                <strong class="draft-price-text">
                  {{ formatRupiah(getOrderTotalPayment(b)) }}
                </strong>
                <div v-if="b.category === 'catering'" class="catering-price-sub">
                  <small v-if="b.formData?.prasmananPortions">{{ b.formData.prasmananPortions }} pax prasmanan</small>
                  <small v-if="b.formData?.stallItems?.length">
                    {{ b.formData?.prasmananPortions ? '+ ' : '' }}{{ b.formData.stallItems.length }} stall
                  </small>
                  <small v-if="!b.formData?.prasmananPortions && !b.formData?.stallItems?.length && b.guestCount">
                    {{ b.guestCount }} porsi
                  </small>
                </div>
              </td>

              <!-- RINCIAN / ISI PAKET -->
              <td>
                <div class="draft-desc-cell">
                  <strong class="pkg-name-highlight">{{ b.package.name }}</strong>
                  <p v-if="b.package.description" class="pkg-desc-snippet" :title="b.package.description">
                    {{ b.package.description }}
                  </p>
                </div>
              </td>

              <!-- STATUS & PEMBAYARAN -->
              <td>
                <div class="status-stack">
                  <span class="status-badge" :class="b.status">{{ statusLabel(b.status) }}</span>
                  <span class="payment-badge" :class="b.paymentStatus">{{ paymentLabel(b.paymentStatus) }}</span>
                </div>
              </td>

              <!-- AKSI CEPAT -->
              <td class="text-right" @click.stop>
                <div class="action-btn-group">
                  <button
                    v-if="b.pendingDpPayment?._id && b.status === 'menunggu_verifikasi'"
                    class="btn-confirm-dp-sm"
                    :disabled="confirmingPaymentId === b.pendingDpPayment._id"
                    title="Konfirmasi DP Masuk & Kunci Jadwal"
                    @click="confirmDpPayment(b)"
                  >
                    ✓ {{ confirmingPaymentId === b.pendingDpPayment._id ? '...' : 'Konfirmasi DP' }}
                  </button>
                  <button class="btn-action primary" title="Lihat Detail Pesanan" @click="openDetailModal(b)">
                    Detail ➔
                  </button>
                  <button class="btn-action edit" title="Edit Detail Pesanan" @click="openEditOrderModal(b)">
                    ✏️ Edit
                  </button>
                  <button class="btn-action spk" title="Surat Perintah Kerja (SPK)" @click="openSpkModal(b)">
                    📋 SPK
                  </button>
                  <button
                    v-if="b.status !== 'selesai' && b.status !== 'dibatalkan'"
                    class="btn-action complete"
                    :class="{ highlighted: isPastEvent(b.eventDate) }"
                    :disabled="!isPastEvent(b.eventDate) || completingOrderId === (b._id || b.id)"
                    :title="isPastEvent(b.eventDate) ? 'Tandai Pesanan Sudah Selesai' : 'Baru dapat diklik setelah tanggal acara terlewatkan'"
                    @click="markOrderCompleted(b)"
                  >
                    {{ completingOrderId === (b._id || b.id) ? '...' : '✓ Selesai' }}
                  </button>
                  <button
                    v-if="b.paymentStatus !== 'lunas' && b.status !== 'dibatalkan'"
                    class="btn-action success"
                    title="Catat Pelunasan"
                    @click="openSettlementModal(b)"
                  >
                    Pelunasan
                  </button>
                  <button
                    v-if="b.status !== 'dibatalkan' && b.status !== 'selesai'"
                    class="btn-action danger"
                    title="Batalkan Pesanan"
                    @click="openCancelModal(b)"
                  >
                    Batal
                  </button>
                  <button
                    class="btn-action danger"
                    title="Hapus Pesanan Permanen dari Database"
                    :disabled="deletingOrderId === (b._id || b.id)"
                    @click="deleteOrderPermanently(b)"
                  >
                    {{ deletingOrderId === (b._id || b.id) ? '...' : '🗑️ Hapus' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Panah Kiri/Kanan List Pesanan (Table) -->
      <div v-if="filteredBookings.length > ITEMS_PER_PAGE" class="list-pagination-bar">
        <span class="pagination-info">
          Menampilkan {{ (ordersPage - 1) * ITEMS_PER_PAGE + 1 }}–{{ Math.min(ordersPage * ITEMS_PER_PAGE, filteredBookings.length) }} dari {{ filteredBookings.length }} pesanan
        </span>
        <div class="pagination-arrows">
          <button type="button" class="btn-page-arrow" :disabled="ordersPage <= 1" @click="ordersPage--" title="Sebelumnya">‹</button>
          <span class="page-indicator">{{ ordersPage }} / {{ ordersTotalPages }}</span>
          <button type="button" class="btn-page-arrow" :disabled="ordersPage >= ordersTotalPages" @click="ordersPage++" title="Selanjutnya">›</button>
        </div>
      </div>
    </div>

    <!-- DATA DISPLAY: GRID CARDS VIEW -->
    <div v-else>
      <div class="orders-grid">
        <article
          v-for="b in paginatedFilteredBookings"
          :key="b.id"
        class="order-card"
        :class="b.status"
      >
        <div class="order-card-header">
          <div>
            <span class="order-card-id">{{ b.id }}</span>
            <span class="source-tag" :class="b.source">
              {{ b.source === 'manual' ? 'Manual WA' : 'Website' }}
            </span>
          </div>
          <span class="status-badge" :class="b.status">
            {{ statusLabel(b.status) }}
          </span>
        </div>

        <div class="order-card-body">
          <h4 class="card-event-name">{{ b.eventName }}</h4>
          <p class="card-customer">Pelanggan: <strong>{{ b.customer.name }}</strong> ({{ b.customer.phone }})</p>
          
          <div class="card-detail-item">
            <span>Paket:</span>
            <strong>{{ b.package.name }}</strong>
          </div>
          <div class="card-detail-item">
            <span>Total Pembayaran:</span>
            <strong class="text-gold">{{ formatRupiah(getOrderTotalPayment(b)) }}</strong>
          </div>

          <div class="card-detail-item">
            <span>Tanggal:</span>
            <strong :class="{ 'text-amber': isPastEvent(b.eventDate) && b.status !== 'selesai' && b.status !== 'dibatalkan' }">
              📅 {{ formatDateIndo(b.eventDate) }}
              <span
                v-if="isPastEvent(b.eventDate) && b.status !== 'selesai' && b.status !== 'dibatalkan'"
                class="past-event-tag"
                style="margin-left: 6px; margin-top: 0;"
              >
                ⏰ Lewat
              </span>
            </strong>
          </div>

          <div class="card-detail-item">
            <span>Lokasi:</span>
            <span>{{ b.location }}</span>
          </div>

          <div class="card-payment-box">
            <div class="pay-row">
              <span>Status Pembayaran:</span>
              <span class="payment-badge" :class="b.paymentStatus">{{ paymentLabel(b.paymentStatus) }}</span>
            </div>
            <div class="pay-row sub">
              <span>DP Flat Rp 1.000.000:</span>
              <span>{{ b.paymentStatus === 'belum_dp' ? 'Belum Dibayar' : '✓ Terverifikasi' }}</span>
            </div>
          </div>
        </div>

        <div class="order-card-footer">
          <button class="btn-action primary" @click="openDetailModal(b)">
            Detail Pesanan
          </button>
          <button class="btn-action edit" title="Edit Detail Pesanan" @click="openEditOrderModal(b)">
            ✏️ Edit
          </button>
          <button class="btn-action spk" title="Surat Perintah Kerja (SPK)" @click="openSpkModal(b)">
            📋 SPK
          </button>
          <button
            v-if="b.status !== 'selesai' && b.status !== 'dibatalkan'"
            class="btn-action complete"
            :class="{ highlighted: isPastEvent(b.eventDate) }"
            :disabled="!isPastEvent(b.eventDate) || completingOrderId === (b._id || b.id)"
            :title="isPastEvent(b.eventDate) ? 'Tandai Pesanan Sudah Selesai' : 'Baru dapat diklik setelah tanggal acara terlewatkan'"
            @click="markOrderCompleted(b)"
          >
            {{ completingOrderId === (b._id || b.id) ? '...' : '✓ Selesai' }}
          </button>
          <button
            v-if="b.paymentStatus !== 'lunas' && b.status !== 'dibatalkan'"
            class="btn-action success"
            @click="openSettlementModal(b)"
          >
            Catat Pelunasan
          </button>
          <button
            class="btn-action danger"
            title="Hapus Pesanan Permanen"
            :disabled="deletingOrderId === (b._id || b.id)"
            @click="deleteOrderPermanently(b)"
          >
            {{ deletingOrderId === (b._id || b.id) ? '...' : '🗑️ Hapus' }}
          </button>
        </div>
      </article>
      </div>

      <!-- Pagination Panah Kiri/Kanan List Pesanan (Grid) -->
      <div v-if="filteredBookings.length > ITEMS_PER_PAGE" class="list-pagination-bar" style="margin-top: 14px;">
        <span class="pagination-info">
          Menampilkan {{ (ordersPage - 1) * ITEMS_PER_PAGE + 1 }}–{{ Math.min(ordersPage * ITEMS_PER_PAGE, filteredBookings.length) }} dari {{ filteredBookings.length }} pesanan
        </span>
        <div class="pagination-arrows">
          <button type="button" class="btn-page-arrow" :disabled="ordersPage <= 1" @click="ordersPage--" title="Sebelumnya">‹</button>
          <span class="page-indicator">{{ ordersPage }} / {{ ordersTotalPages }}</span>
          <button type="button" class="btn-page-arrow" :disabled="ordersPage >= ordersTotalPages" @click="ordersPage++" title="Selanjutnya">›</button>
        </div>
      </div>
    </div>

    <!-- ==================== TOMBOL & PANEL RIWAYAT PESANAN SELESAI ==================== -->
    <div class="history-section-wrapper">
      <div class="history-toggle-bar">
        <button
          type="button"
          class="btn-history-toggle"
          :class="{ active: showOrderHistory }"
          @click="showOrderHistory = !showOrderHistory"
        >
          <span class="history-btn-left">
            <span class="history-icon">📜</span>
            <span>{{ showOrderHistory ? 'Sembunyikan Riwayat Pesanan' : 'Riwayat Pesanan' }}</span>
          </span>
          <span class="history-btn-right">
            <span class="history-count-pill">{{ completedBookings.length }} Selesai</span>
            <span class="history-chevron">{{ showOrderHistory ? '▲' : '▼' }}</span>
          </span>
        </button>
      </div>

      <!-- PANEL DAFTAR RIWAYAT PESANAN SELESAI -->
      <div v-if="showOrderHistory" class="panel table-panel history-panel">
        <div class="history-panel-header">
          <div>
            <h3>📜 Riwayat Pesanan Selesai</h3>
            <p>Daftar seluruh pesanan yang acaranya telah terlaksana dan ditandai selesai.</p>
          </div>
          <div class="search-input-wrap history-search">
            <span class="search-icon">🔍</span>
            <input
              v-model="historySearchQuery"
              type="text"
              placeholder="Cari riwayat ID, pelanggan, acara..."
            />
            <button v-if="historySearchQuery" class="clear-search" @click="historySearchQuery = ''">×</button>
          </div>
        </div>

        <div v-if="!completedBookings.length" class="history-empty-state">
          <p>Belum ada pesanan yang ditandai selesai.</p>
          <small>Klik tombol <strong>✓ Selesai</strong> pada daftar pesanan di atas untuk memindahkan pesanan yang sudah terlaksana ke riwayat ini.</small>
        </div>

        <div v-else class="table-wrapper">
          <table class="orders-table-synced">
            <thead>
              <tr>
                <th style="width: 140px;">Tanggal Acara</th>
                <th style="width: 160px;">Nama Pemesan</th>
                <th style="width: 180px;">Nama Acara</th>
                <th style="width: 150px;">Lokasi / Venue</th>
                <th style="width: 140px;">Paket &amp; Harga</th>
                <th style="width: 120px;">Status</th>
                <th style="width: 240px; text-align: right;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="hb in paginatedCompletedBookings"
                :key="hb.id"
                class="clickable-row order-row history-row"
                @click="openDetailModal(hb)"
              >
                <td>
                  <div class="draft-date-badge">
                    <span class="cal-icon">📅</span>
                    <strong>{{ formatDateIndo(hb.eventDate) }}</strong>
                  </div>
                  <div class="order-sub-id">
                    <small>{{ hb.id }}</small>
                    <span class="source-micro-tag" :class="hb.source">
                      {{ hb.source === 'manual' ? 'Manual' : 'Web' }}
                    </span>
                  </div>
                </td>
                <td>
                  <div class="draft-customer-cell">
                    <strong>👤 {{ hb.customer.name }}</strong>
                    <small class="text-muted">{{ hb.customer.phone }}</small>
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
                    <strong class="pkg-name-highlight">{{ hb.package.name }}</strong>
                    <small class="draft-price-text">Total: {{ formatRupiah(getOrderTotalPayment(hb)) }}</small>
                  </div>
                </td>
                <td>
                  <div class="status-stack">
                    <span class="status-badge" :class="hb.status">
                      {{ hb.status === 'selesai' ? '✓ Selesai' : '✕ Dibatalkan' }}
                    </span>
                    <span class="payment-badge" :class="hb.paymentStatus">{{ paymentLabel(hb.paymentStatus) }}</span>
                  </div>
                </td>
                <td class="text-right" @click.stop>
                  <div class="action-btn-group">
                    <button class="btn-action primary" @click="openDetailModal(hb)">Detail</button>
                    <button class="btn-action edit" title="Edit Detail Pesanan" @click="openEditOrderModal(hb)">✏️ Edit</button>
                    <button class="btn-action spk" title="Surat Perintah Kerja (SPK)" @click="openSpkModal(hb)">📋 SPK</button>
                    <button class="btn-action" title="Cetak Invoice" @click="openInvoiceModal(hb)">🖨️ Invoice</button>
                    <button
                      class="btn-action danger"
                      title="Hapus Pesanan Permanen dari Database"
                      :disabled="deletingOrderId === (hb._id || hb.id)"
                      @click="deleteOrderPermanently(hb)"
                    >
                      {{ deletingOrderId === (hb._id || hb.id) ? '...' : '🗑️ Hapus' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination Panah Kiri/Kanan Riwayat Pesanan -->
        <div v-if="completedBookings.length > ITEMS_PER_PAGE" class="list-pagination-bar">
          <span class="pagination-info">
            Menampilkan {{ (historyPage - 1) * ITEMS_PER_PAGE + 1 }}–{{ Math.min(historyPage * ITEMS_PER_PAGE, completedBookings.length) }} dari {{ completedBookings.length }} riwayat
          </span>
          <div class="pagination-arrows">
            <button type="button" class="btn-page-arrow" :disabled="historyPage <= 1" @click="historyPage--" title="Sebelumnya">‹</button>
            <span class="page-indicator">{{ historyPage }} / {{ historyTotalPages }}</span>
            <button type="button" class="btn-page-arrow" :disabled="historyPage >= historyTotalPages" @click="historyPage++" title="Selanjutnya">›</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TOMBOL & PANEL LIST PESANAN DIBATALKAN ==================== -->
    <div class="history-section-wrapper">
      <div class="history-toggle-bar">
        <button
          type="button"
          class="btn-history-toggle"
          :class="{ active: showCancelledOrders }"
          @click="showCancelledOrders = !showCancelledOrders"
        >
          <span class="history-btn-left">
            <span class="history-icon">✕</span>
            <span>{{ showCancelledOrders ? 'Sembunyikan Pesanan Dibatalkan' : 'Pesanan Dibatalkan' }}</span>
          </span>
          <span class="history-btn-right">
            <span class="history-count-pill" style="background: #fee2e2; color: #b91c1c;">{{ cancelledBookings.length }} Dibatalkan</span>
            <span class="history-chevron">{{ showCancelledOrders ? '▲' : '▼' }}</span>
          </span>
        </button>
      </div>

      <div v-if="showCancelledOrders" class="panel table-panel history-panel">
        <div class="history-panel-header">
          <div>
            <h3>✕ Daftar Pesanan Dibatalkan</h3>
            <p>Daftar seluruh pesanan yang telah dibatalkan. Klik <strong>🗑️ Hapus</strong> untuk menghapus data pesanan dari MongoDB.</p>
          </div>
          <div class="search-input-wrap history-search">
            <span class="search-icon">🔍</span>
            <input
              v-model="cancelledSearchQuery"
              type="text"
              placeholder="Cari pesanan dibatalkan..."
            />
            <button v-if="cancelledSearchQuery" class="clear-search" @click="cancelledSearchQuery = ''">×</button>
          </div>
        </div>

        <div v-if="!cancelledBookings.length" class="history-empty-state">
          <p>Tidak ada pesanan yang dibatalkan.</p>
          <small>Pesanan yang dibatalkan akan muncul di daftar ini.</small>
        </div>

        <div v-else class="table-wrapper">
          <table class="orders-table-synced">
            <thead>
              <tr>
                <th style="width: 140px;">Tanggal Acara</th>
                <th style="width: 160px;">Nama Pemesan</th>
                <th style="width: 180px;">Nama Acara</th>
                <th style="width: 150px;">Lokasi / Venue</th>
                <th style="width: 140px;">Paket &amp; Harga</th>
                <th style="width: 120px;">Status</th>
                <th style="width: 190px; text-align: right;">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="cb in paginatedCancelledBookings"
                :key="'cancel-' + cb.id"
                class="clickable-row order-row history-row"
                @click="openDetailModal(cb)"
              >
                <td>
                  <div class="draft-date-badge">
                    <span class="cal-icon">📅</span>
                    <strong>{{ formatDateIndo(cb.eventDate) }}</strong>
                  </div>
                  <div class="order-sub-id">
                    <small>{{ cb.id }}</small>
                    <span class="source-micro-tag" :class="cb.source">
                      {{ cb.source === 'manual' ? 'Manual' : 'Web' }}
                    </span>
                  </div>
                </td>
                <td>
                  <div class="draft-customer-cell">
                    <strong>👤 {{ cb.customer.name }}</strong>
                    <small class="text-muted">{{ cb.customer.phone }}</small>
                  </div>
                </td>
                <td>
                  <div class="draft-event-name">
                    <strong>{{ cb.eventName }}</strong>
                    <span class="cat-micro-pill" :class="cb.category">
                      {{ cb.category === 'dekor' ? '🌸 Dekor' : cb.category === 'catering' ? '🍽️ Catering' : '💍 Wedding' }}
                    </span>
                  </div>
                </td>
                <td>
                  <span class="venue-text">{{ cb.location }}</span>
                </td>
                <td>
                  <div class="draft-desc-cell">
                    <strong class="pkg-name-highlight">{{ cb.package.name }}</strong>
                    <small class="draft-price-text">Total: {{ formatRupiah(getOrderTotalPayment(cb)) }}</small>
                  </div>
                </td>
                <td>
                  <div class="status-stack">
                    <span class="status-badge dibatalkan">✕ Dibatalkan</span>
                    <span class="payment-badge" :class="cb.paymentStatus">{{ paymentLabel(cb.paymentStatus) }}</span>
                  </div>
                </td>
                <td class="text-right" @click.stop>
                  <div class="action-btn-group">
                    <button class="btn-action primary" @click="openDetailModal(cb)">Detail</button>
                    <button
                      class="btn-action danger"
                      title="Hapus Pesanan Permanen dari Database"
                      :disabled="deletingOrderId === (cb._id || cb.id)"
                      @click="deleteOrderPermanently(cb)"
                    >
                      {{ deletingOrderId === (cb._id || cb.id) ? '...' : '🗑️ Hapus' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination Panah Kiri/Kanan Pesanan Dibatalkan -->
        <div v-if="cancelledBookings.length > ITEMS_PER_PAGE" class="list-pagination-bar">
          <span class="pagination-info">
            Menampilkan {{ (cancelledPage - 1) * ITEMS_PER_PAGE + 1 }}–{{ Math.min(cancelledPage * ITEMS_PER_PAGE, cancelledBookings.length) }} dari {{ cancelledBookings.length }} pesanan dibatalkan
          </span>
          <div class="pagination-arrows">
            <button type="button" class="btn-page-arrow" :disabled="cancelledPage <= 1" @click="cancelledPage--" title="Sebelumnya">‹</button>
            <span class="page-indicator">{{ cancelledPage }} / {{ cancelledTotalPages }}</span>
            <button type="button" class="btn-page-arrow" :disabled="cancelledPage >= cancelledTotalPages" @click="cancelledPage++" title="Selanjutnya">›</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL DETAIL PESANAN ==================== -->
    <div v-if="isDetailModalOpen && activeDetailBooking" class="modal-backdrop" @click.self="isDetailModalOpen = false">
      <div class="modal-box modal-xl">
        <div class="modal-header">
          <div>
            <div class="modal-top-tags">
              <span class="order-code-badge">{{ activeDetailBooking.id }}</span>
              <span class="status-badge" :class="activeDetailBooking.status">
                {{ statusLabel(activeDetailBooking.status) }}
              </span>
              <span class="payment-badge" :class="activeDetailBooking.paymentStatus">
                {{ paymentLabel(activeDetailBooking.paymentStatus) }}
              </span>
            </div>
            <h3 class="modal-title">{{ activeDetailBooking.eventName }}</h3>
          </div>
          <button class="modal-close" @click="isDetailModalOpen = false">✕</button>
        </div>

        <div class="modal-body">
          <div class="detail-two-col">
            <!-- KOLOM KIRI: INFORMASI PESANAN & PELANGGAN -->
            <div class="detail-col">
              <!-- DATA PELANGGAN -->
              <div class="detail-section-box">
                <h4 class="section-box-title">👤 Informasi Pelanggan</h4>
                <div class="info-row">
                  <span class="info-label">Nama Pemesan:</span>
                  <span class="info-val"><strong>{{ activeDetailBooking.customer.name }}</strong></span>
                </div>
                <div class="info-row">
                  <span class="info-label">Nomor WhatsApp:</span>
                  <span class="info-val">
                    <a
                      href="#"
                      class="wa-direct-btn"
                      @click.prevent="openWhatsAppChat(activeDetailBooking.customer.phone, `Halo Kak ${activeDetailBooking.customer.name}, perihal pesanan ${activeDetailBooking.id} di Kalila...`)"
                    >
                      💬 {{ activeDetailBooking.customer.phone }} (Chat Admin)
                    </a>
                  </span>
                </div>
                <div class="info-row">
                  <span class="info-label">Email:</span>
                  <span class="info-val">{{ activeDetailBooking.customer.email }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Sumber Pesanan:</span>
                  <span class="info-val">
                    {{ activeDetailBooking.source === 'manual' ? 'Manual Input (WhatsApp / Luar Website)' : 'Website Online Booking' }}
                  </span>
                </div>
              </div>

              <!-- DATA ACARA & PAKET -->
              <div class="detail-section-box">
                <h4 class="section-box-title">🎉 Rincian Acara & Layanan</h4>
                <div class="info-row">
                  <span class="info-label">Paket Layanan:</span>
                  <span class="info-val"><strong>{{ activeDetailBooking.package.name }}</strong></span>
                </div>
                <div class="info-row">
                  <span class="info-label">Kategori:</span>
                  <span class="cat-pill" :class="activeDetailBooking.category">{{ activeDetailBooking.category.toUpperCase() }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Tanggal Acara:</span>
                  <span class="info-val highlight-gold">📅 {{ formatDateIndo(activeDetailBooking.eventDate) }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Lokasi Acara:</span>
                  <span class="info-val">{{ activeDetailBooking.location }}</span>
                </div>
                <div class="info-row">
                  <span class="info-label">Jumlah Tamu:</span>
                  <span class="info-val">{{ activeDetailBooking.guestCount ? `${activeDetailBooking.guestCount} Tamu / Porsi` : '-' }}</span>
                </div>
                <div v-if="activeDetailBooking.formData?.decorArea" class="info-row">
                  <span class="info-label">Area Dekorasi:</span>
                  <span class="info-val">{{ activeDetailBooking.formData.decorArea }}</span>
                </div>
                <div v-if="activeDetailBooking.formData?.servingTime" class="info-row">
                  <span class="info-label">Waktu Penyajian:</span>
                  <span class="info-val">{{ activeDetailBooking.formData.servingTime }}</span>
                </div>
                <div v-if="activeDetailBooking.category === 'catering' && (activeDetailBooking.formData?.prasmananPackageName || activeDetailBooking.formData?.prasmananPortions)" class="info-row">
                  <span class="info-label">Paket Prasmanan:</span>
                  <span class="info-val">
                    <strong>{{ activeDetailBooking.formData.prasmananPackageName || activeDetailBooking.package.name }}</strong>
                    <span v-if="activeDetailBooking.formData.prasmananPortions">
                      — {{ activeDetailBooking.formData.prasmananPortions }} porsi
                      <template v-if="activeDetailBooking.formData.prasmananPrice">
                        (@ {{ formatRupiah(activeDetailBooking.formData.prasmananPrice) }})
                      </template>
                    </span>
                  </span>
                </div>
                <div v-if="activeDetailBooking.category === 'catering' && activeDetailBooking.formData?.stallItems?.length" class="info-row">
                  <span class="info-label">Paket Stall:</span>
                  <div class="info-val">
                    <div
                      v-for="(st, sIdx) in activeDetailBooking.formData.stallItems"
                      :key="sIdx"
                      class="detail-stall-item"
                    >
                      <strong>• {{ st.packageName }}</strong>
                      <span>
                        — {{ st.portions || 0 }} porsi
                        <template v-if="st.pricePerPortion">
                          × {{ formatRupiah(st.pricePerPortion) }} = {{ formatRupiah((st.pricePerPortion || 0) * (st.portions || 0)) }}
                        </template>
                      </span>
                    </div>
                  </div>
                </div>
                <div v-if="activeDetailBooking.package.description" class="info-row">
                  <span class="info-label">Rincian / Isi Paket:</span>
                  <span class="info-val notes-box">{{ activeDetailBooking.package.description }}</span>
                </div>
                <div v-if="activeDetailBooking.notes" class="info-row">
                  <span class="info-label">Catatan Khusus:</span>
                  <span class="info-val notes-box">{{ activeDetailBooking.notes }}</span>
                </div>
              </div>
            </div>

            <!-- KOLOM KANAN: STATUS PEMBAYARAN & DESAIN -->
            <div class="detail-col">
              <!-- PEMBAYARAN & PELUNASAN -->
              <div class="detail-section-box">
                <h4 class="section-box-title">💰 Rincian Pembayaran (PRD)</h4>
                
                <div class="price-breakdown">
                  <div class="breakdown-row total">
                    <span>Total Pembayaran:</span>
                    <strong>{{ formatRupiah(getOrderTotalPayment(activeDetailBooking)) }}</strong>
                  </div>

                  <template v-if="activeDetailBooking.category === 'catering'">
                    <div
                      v-if="activeDetailBooking.formData?.prasmananPrice && activeDetailBooking.formData?.prasmananPortions"
                      class="sub-info-row"
                    >
                      <span>Prasmanan ({{ activeDetailBooking.formData.prasmananPortions }} porsi × {{ formatRupiah(activeDetailBooking.formData.prasmananPrice) }}): {{ formatRupiah(activeDetailBooking.formData.prasmananPrice * activeDetailBooking.formData.prasmananPortions) }}</span>
                    </div>
                    <div
                      v-for="(st, sIdx) in (activeDetailBooking.formData?.stallItems || [])"
                      :key="'pay-st-' + sIdx"
                      class="sub-info-row"
                    >
                      <span>Stall {{ st.packageName }} ({{ st.portions || 0 }} porsi × {{ formatRupiah(st.pricePerPortion || 0) }}): {{ formatRupiah((st.pricePerPortion || 0) * (st.portions || 0)) }}</span>
                    </div>
                  </template>

                  <div class="breakdown-row">
                    <span>1. Pembayaran DP (Flat Rp 1.000.000):</span>
                    <strong :class="activeDetailBooking.paymentStatus === 'belum_dp' ? 'text-red' : 'text-green'">
                      {{ activeDetailBooking.paymentStatus === 'belum_dp' ? 'Belum Dibayar' : 'LUNAS (Rp 1.000.000)' }}
                    </strong>
                  </div>
                  <div v-if="activeDetailBooking.dpPayment?.method" class="sub-info-row">
                    <span>Metode: {{ activeDetailBooking.dpPayment.method }}</span>
                  </div>

                  <div class="breakdown-row">
                    <span>2. Pelunasan (Diatur Admin via WhatsApp):</span>
                    <strong :class="activeDetailBooking.paymentStatus === 'lunas' ? 'text-green' : 'text-amber'">
                      {{ activeDetailBooking.paymentStatus === 'lunas' ? `LUNAS (${formatRupiah(activeDetailBooking.settlementPayment?.amount || Math.max(0, getOrderTotalPayment(activeDetailBooking) - 1000000))})` : `Belum Lunas (Sisa ${formatRupiah(Math.max(0, getOrderTotalPayment(activeDetailBooking) - 1000000))})` }}
                    </strong>
                  </div>
                  <div v-if="activeDetailBooking.settlementPayment?.notes" class="sub-info-row">
                    <span>Catatan: {{ activeDetailBooking.settlementPayment.notes }}</span>
                  </div>
                </div>

                <!-- VERIFIKASI & PREVIEW BUKTI TRANSFER DP (PESANAN MASUK WEBSITE) -->
                <div
                  v-if="(activeDetailBooking.status === 'menunggu_verifikasi' && activeDetailBooking.pendingDpPayment?._id) || dpProofBlobUrl || loadingDpProof"
                  class="dp-verify-box"
                >
                  <div class="dp-verify-header">
                    <strong>
                      {{ activeDetailBooking.status === 'menunggu_verifikasi' ? '🧾 Bukti Transfer DP Menunggu Konfirmasi' : '🧾 Foto Bukti Transfer DP Client' }}
                    </strong>
                    <span>{{ formatRupiah(activeDetailBooking.pendingDpPayment?.amount || activeDetailBooking.dpPayment?.amount || 1000000) }}</span>
                  </div>
                  <div v-if="loadingDpProof" class="dp-proof-loading">
                    Memuat gambar bukti transfer dari client...
                  </div>
                  <div v-else-if="dpProofBlobUrl" class="dp-proof-preview-large">
                    <a :href="dpProofBlobUrl" target="_blank" rel="noopener noreferrer" title="Klik untuk buka ukuran penuh">
                      <img :src="dpProofBlobUrl" alt="Bukti Transfer DP Client" class="dp-proof-img-full" />
                    </a>
                    <a
                      :href="dpProofBlobUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="dp-proof-link"
                    >
                      🔍 Buka Gambar Bukti Transfer (Ukuran Penuh)
                    </a>
                  </div>
                  <div v-else class="dp-proof-loading">
                    Belum ada foto bukti transfer yang diunggah.
                  </div>
                  <div
                    v-if="activeDetailBooking.status === 'menunggu_verifikasi' && activeDetailBooking.pendingDpPayment?._id"
                    class="dp-verify-actions"
                  >
                    <button
                      type="button"
                      class="btn-confirm-dp"
                      :disabled="confirmingPaymentId === activeDetailBooking.pendingDpPayment._id"
                      @click="confirmDpPayment(activeDetailBooking)"
                    >
                      ✓ {{ confirmingPaymentId === activeDetailBooking.pendingDpPayment._id ? 'Memproses...' : 'Konfirmasi DP Masuk' }}
                    </button>
                    <button
                      type="button"
                      class="btn-action danger"
                      :disabled="confirmingPaymentId === activeDetailBooking.pendingDpPayment._id"
                      @click="rejectDpPayment(activeDetailBooking)"
                    >
                      ✕ Tolak Bukti
                    </button>
                  </div>
                </div>

                <!-- TOMBOL CEPAT CATAT PELUNASAN (JIKA BELUM LUNAS) -->
                <div v-if="activeDetailBooking.paymentStatus !== 'lunas' && activeDetailBooking.status !== 'dibatalkan'" class="settle-box-action">
                  <button class="btn-primary w-full" @click="openSettlementModal(activeDetailBooking)">
                    📝 Catat Pelunasan Manual Sekarang
                  </button>
                </div>

                <!-- BANNER CETAK & UNDUH INVOICE (TERSEDIA UNTUK SEMUA STATUS: BELUM DP, DP, MAUPUN LUNAS) -->
                <div class="invoice-settled-banner" :class="activeDetailBooking.paymentStatus">
                  <div class="settled-banner-content">
                    <div class="settled-badge-pill" :class="activeDetailBooking.paymentStatus">
                      <span class="check-icon">{{ activeDetailBooking.paymentStatus === 'lunas' ? '✓' : activeDetailBooking.paymentStatus === 'dp_dibayar' ? '★' : '📋' }}</span>
                      <span v-if="activeDetailBooking.paymentStatus === 'lunas'">PELUNASAN TERKONFIRMASI (LUNAS 100%)</span>
                      <span v-else-if="activeDetailBooking.paymentStatus === 'dp_dibayar'">DP TERVERIFIKASI (SLOT BOOKING TERKUNCI)</span>
                      <span v-else>RESERVASI BOOKING (MENUNGGU PEMBAYARAN DP)</span>
                    </div>
                    <p class="settled-banner-text">
                      {{ activeDetailBooking.paymentStatus === 'lunas'
                        ? 'Pesanan ini telah lunas dan diverifikasi oleh sistem keuangan Kalila. Invoice pelunasan resmi siap dicetak atau diunduh sebagai dokumen PDF.'
                        : activeDetailBooking.paymentStatus === 'dp_dibayar'
                        ? 'DP Rp 1.000.000 sudah terverifikasi dan tanggal acara terkunci. Anda dapat mengunduh Invoice Booking & Tanda Terima DP untuk klien.'
                        : 'Reservasi acara telah dicatat di sistem. Anda dapat mengunduh Invoice Tagihan Booking & DP resmi untuk dikirimkan kepada klien.'
                      }}
                    </p>
                  </div>
                  <button type="button" class="btn-invoice-print-hero" :class="activeDetailBooking.paymentStatus" @click="openInvoiceModal(activeDetailBooking)">
                    <span class="btn-icon">🖨️</span>
                    <span>{{ activeDetailBooking.paymentStatus === 'lunas' ? 'Cetak Invoice Pelunasan' : 'Cetak Invoice Booking (PDF)' }}</span>
                  </button>
                </div>
              </div>

              <!-- FOTO / GAMBAR DEKORASI TERPILIH (UPLOAD / GANTI OLEH ADMIN ATAU DARI SELF DESIGN) -->
              <div v-if="activeDetailBooking.category === 'dekor'" class="detail-section-box">
                <div class="flex-between" style="margin-bottom: 10px;">
                  <h4 class="section-box-title">🖼️ Desain / Foto Acuan Dekorasi</h4>
                  <span class="badge-gold">
                    {{ activeDetailBooking.formData?.decorImage ? 'Terpasang' : 'Belum Ada Foto' }}
                  </span>
                </div>

                <input
                  ref="detailDecorFileInput"
                  type="file"
                  accept="image/*"
                  style="display: none;"
                  @change="handleDetailDecorFileChange"
                />

                <div
                  v-if="activeDetailBooking.formData?.decorImage"
                  class="detail-decor-thumb-wrap"
                  title="Klik untuk memperbesar gambar"
                  @click="previewFullImage(activeDetailBooking.formData.decorImage)"
                >
                  <img :src="activeDetailBooking.formData.decorImage" alt="Desain Dekorasi" class="detail-decor-img" />
                  <div class="decor-thumb-hover">
                    <span>🔍 Klik untuk Perbesar</span>
                  </div>
                </div>
                <div v-else class="design-locked-box" style="margin-bottom: 10px;">
                  <span class="lock-icon">📷</span>
                  <p>Belum ada gambar dekorasi untuk pesanan ini. Unggah foto acuan dekorasi agar terlihat juga di halaman Progress Client.</p>
                </div>

                <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; align-items: center;">
                  <button
                    type="button"
                    class="btn-action edit"
                    :disabled="isUpdatingDetailDecor"
                    @click="detailDecorFileInput?.click()"
                  >
                    {{ isUpdatingDetailDecor ? 'Menyimpan...' : activeDetailBooking.formData?.decorImage ? '🔄 Ganti Gambar Dekorasi' : '📤 Upload Gambar Dekorasi' }}
                  </button>
                  <button
                    type="button"
                    class="btn-action edit"
                    @click="openAdminSelfDesignCanvas(activeDetailBooking)"
                  >
                    🎨 Edit di Canvas
                  </button>
                  <button
                    v-if="activeDetailBooking.formData?.decorImage"
                    type="button"
                    class="btn-action danger"
                    :disabled="isUpdatingDetailDecor"
                    @click="saveDetailDecorImage('')"
                  >
                    🗑️ Hapus Gambar
                  </button>
                </div>

                <div class="url-input-wrap" style="margin-top: 8px; display: flex; gap: 8px;">
                  <input
                    v-model="detailDecorUrlInput"
                    type="url"
                    class="form-control"
                    placeholder="Atau tempel URL gambar dekorasi (https://...)"
                    style="flex: 1;"
                  />
                  <button
                    type="button"
                    class="btn-apply-url"
                    :disabled="isUpdatingDetailDecor"
                    @click="applyDetailDecorUrl"
                  >
                    Pasang URL
                  </button>
                </div>
              </div>

              <!-- FITUR SELF DESIGN (KHUSUS DEKOR) -->
              <div v-if="activeDetailBooking.category === 'dekor'" class="detail-section-box">
                <div class="flex-between">
                  <h4 class="section-box-title">🎨 Hasil Self Design Pelanggan</h4>
                  <span class="badge-gold">Khusus Dekor</span>
                </div>

                <div v-if="activeDetailBooking.design?.status === 'tersimpan' && activeDetailBooking.design?.pngUrl" class="design-preview-container">
                  <img :src="activeDetailBooking.design.pngUrl" alt="Self Design Preview" class="design-png-img" />
                  <div class="design-actions-bar">
                    <span>Status: Tersimpan (Batas kanvas: {{ activeDetailBooking.package.decorWidthMeter || 6 }}m)</span>
                    <a :href="activeDetailBooking.design.pngUrl" target="_blank" download="desain-pelanggan.png" class="btn-download-design">
                      ⬇ Unduh Desain PNG
                    </a>
                  </div>
                </div>
                <div v-else-if="activeDetailBooking.status === 'menunggu_dp'" class="design-locked-box">
                  <span class="lock-icon">🔒</span>
                  <p>Fitur Self Design baru akan aktif untuk pelanggan setelah DP Rp 1.000.000 terverifikasi (Status Terkonfirmasi).</p>
                </div>
                <div v-else class="design-locked-box">
                  <span class="lock-icon">✏️</span>
                  <p>Pelanggan belum menyimpan desain 2D kanvas di halaman editor Self Design.</p>
                </div>
              </div>

              <!-- STATUS HISTORI / TIMELINE -->
              <div class="detail-section-box">
                <h4 class="section-box-title">📜 Riwayat Status</h4>
                <div class="timeline-list">
                  <div v-for="(h, idx) in activeDetailBooking.statusHistory" :key="idx" class="timeline-item">
                    <div class="timeline-dot"></div>
                    <div class="timeline-content">
                      <div class="timeline-header">
                        <strong class="timeline-status">{{ statusLabel(h.status) }}</strong>
                        <span class="timeline-time">{{ h.time }}</span>
                      </div>
                      <p class="timeline-note">{{ h.note }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <!-- UBAH STATUS DROPDOWN -->
          <div class="footer-status-change">
            <span class="label-change">Ubah Status:</span>
            <select
              :value="activeDetailBooking.status"
              class="select-dropdown"
              @change="updateStatusDirectly(activeDetailBooking, $event.target.value)"
            >
              <option value="menunggu_dp">Menunggu DP</option>
              <option value="terkonfirmasi">Terkonfirmasi</option>
              <option value="berlangsung">Berlangsung</option>
              <option value="selesai" :disabled="!isPastEvent(activeDetailBooking.eventDate)">Selesai</option>
            </select>
          </div>

          <div class="footer-buttons">
            <button
              type="button"
              class="btn-edit-detail"
              title="Ubah Detail Pesanan (Nama, Tanggal, Lokasi, Paket, Harga, dll.)"
              @click="openEditOrderModal(activeDetailBooking)"
            >
              ✏️ Edit Pesanan
            </button>
            <button
              v-if="activeDetailBooking.status !== 'selesai' && activeDetailBooking.status !== 'dibatalkan'"
              type="button"
              class="btn-complete-detail"
              :disabled="!isPastEvent(activeDetailBooking.eventDate) || completingOrderId === (activeDetailBooking._id || activeDetailBooking.id)"
              :title="isPastEvent(activeDetailBooking.eventDate) ? 'Tandai Pesanan Sudah Selesai' : 'Baru dapat diklik setelah tanggal acara terlewatkan'"
              @click="markOrderCompleted(activeDetailBooking)"
            >
              ✓ {{ completingOrderId === (activeDetailBooking._id || activeDetailBooking.id) ? 'Memproses...' : 'Tandai Selesai' }}
            </button>
            <button
              type="button"
              class="btn-invoice-quick"
              :class="activeDetailBooking.paymentStatus"
              :title="activeDetailBooking.paymentStatus === 'lunas' ? 'Cetak & Unduh Invoice Pelunasan PDF' : 'Cetak & Unduh Invoice Booking Klien PDF'"
              @click="openInvoiceModal(activeDetailBooking)"
            >
              🖨️ {{ activeDetailBooking.paymentStatus === 'lunas' ? 'Cetak Invoice Pelunasan (PDF)' : 'Cetak Invoice Booking (PDF)' }}
            </button>
            <button
              v-if="activeDetailBooking.status !== 'dibatalkan' && activeDetailBooking.status !== 'selesai'"
              class="btn-danger"
              @click="openCancelModal(activeDetailBooking)"
            >
              Batalkan Pesanan
            </button>
            <button
              type="button"
              class="btn-danger"
              :disabled="deletingOrderId === (activeDetailBooking._id || activeDetailBooking.id)"
              @click="deleteOrderPermanently(activeDetailBooking)"
            >
              {{ deletingOrderId === (activeDetailBooking._id || activeDetailBooking.id) ? 'Menghapus...' : '🗑️ Hapus Pesanan' }}
            </button>
            <button class="btn-secondary" @click="isDetailModalOpen = false">
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL KONFIRMASI BATALKAN PESANAN ==================== -->
    <div v-if="isCancelModalOpen && activeDetailBooking" class="modal-backdrop" style="z-index: 1200;" @click.self="isCancelModalOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow text-red">PEMBATALAN PESANAN</span>
            <h3 class="modal-title">Batalkan Pesanan Ini?</h3>
            <small class="text-muted">{{ activeDetailBooking.id }} - {{ activeDetailBooking.customer?.name }}</small>
          </div>
          <button class="modal-close" @click="isCancelModalOpen = false">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="confirmCancelBooking">
          <p class="text-muted" style="font-size: 13px; margin-bottom: 12px;">
            Pesanan yang dibatalkan tidak akan mengunci jadwal kalender dan statusnya akan berubah menjadi <strong>Dibatalkan</strong>.
          </p>
          <div class="form-group">
            <label class="form-label">Alasan Pembatalan <span class="req">*</span></label>
            <textarea
              v-model="cancelForm.reason"
              rows="3"
              class="form-control"
              placeholder="Tuliskan alasan pembatalan pesanan..."
              required
            ></textarea>
          </div>
          <div class="modal-footer" style="padding: 12px 0 0; border-top: none;">
            <button type="button" class="btn-secondary" @click="isCancelModalOpen = false" :disabled="isCancelling">
              Kembali
            </button>
            <button type="submit" class="btn-danger" :disabled="isCancelling">
              {{ isCancelling ? 'Membatalkan...' : 'Ya, Batalkan Pesanan' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL CATAT PELUNASAN (PRD 5.3) ==================== -->
    <div v-if="isSettlementModalOpen && activeDetailBooking" class="modal-backdrop" @click.self="isSettlementModalOpen = false">
      <div class="modal-box modal-md">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">ADMINISTRASI KEUANGAN</span>
            <h3 class="modal-title">Catat Pelunasan Pesanan</h3>
            <small class="text-muted">{{ activeDetailBooking.id }} - {{ activeDetailBooking.customer.name }}</small>
          </div>
          <button class="modal-close" @click="isSettlementModalOpen = false">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="saveSettlement">
          <div class="info-alert-box">
            <span>ℹ️</span>
            <p>
              Sesuai PRD Poin 4.6 & 5.3: Pelunasan diatur admin melalui komunikasi WhatsApp dan dicatat manual di dashboard ini.
              Menyimpan pelunasan akan mengubah status pembayaran menjadi <strong>LUNAS</strong>.
            </p>
          </div>

          <div class="form-group">
            <label class="form-label">Nominal Pelunasan (Rp) <span class="req">*</span></label>
            <div class="input-prefix-wrap">
              <span class="input-prefix">Rp</span>
              <input
                v-model="settlementForm.amount"
                type="number"
                min="0"
                class="form-control with-prefix"
                required
              />
            </div>
            <small class="helper-text">Sisa tagihan otomatis (Harga paket - DP Rp 1.000.000): {{ formatRupiah(settlementForm.amount) }}</small>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Tanggal Pelunasan <span class="req">*</span></label>
              <input
                v-model="settlementForm.date"
                type="date"
                class="form-control"
                required
              />
            </div>

            <div class="form-group">
              <label class="form-label">Metode Pembayaran <span class="req">*</span></label>
              <select v-model="settlementForm.method" class="form-control">
                <option value="Transfer Bank BCA">Transfer Bank BCA</option>
                <option value="Transfer Bank Mandiri">Transfer Bank Mandiri</option>
                <option value="Transfer Bank BRI">Transfer Bank BRI</option>
                <option value="Tunai / Cash Langsung">Tunai / Cash Langsung</option>
                <option value="QRIS / Lainnya">QRIS / Lainnya</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Catatan Admin</label>
            <textarea
              v-model="settlementForm.notes"
              rows="2"
              class="form-control"
              placeholder="Catatan bukti transfer atau nama pengirim rekening..."
            ></textarea>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-cancel" @click="isSettlementModalOpen = false">
              Batal
            </button>
            <button type="submit" class="btn-primary">
              ✓ Simpan Pelunasan (Lunas)
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL BUAT / EDIT PESANAN (DEKORASI, CATERING, WEDDING) ==================== -->
    <div v-if="isManualModalOpen" class="modal-backdrop" @click.self="isManualModalOpen = false">
      <div class="modal-box modal-lg">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">{{ isEditingOrder ? 'EDIT DETAIL PESANAN' : 'BUAT PESANAN MANUAL' }}</span>
            <h3 class="modal-title">
              {{ isEditingOrder ? `Ubah Detail Pesanan ${editingBookingNumber}` : 'Input Pesanan & Jadwalkan Acara' }}
            </h3>
          </div>
          <button class="modal-close" @click="isManualModalOpen = false">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="saveManualBooking">
          <!-- PILIHAN KATEGORI (DEKORASI / CATERING / WEDDING) -->
          <div class="form-group">
            <label class="form-label">Kategori Layanan <span class="req">*</span></label>
            <div class="category-toggle-pills">
              <button
                type="button"
                class="cat-pill-opt"
                :class="{ active: manualForm.category === 'dekor' }"
                @click="manualForm.category = 'dekor'"
              >
                🌸 Dekorasi Pernikahan / Acara
              </button>
              <button
                type="button"
                class="cat-pill-opt"
                :class="{ active: manualForm.category === 'catering' }"
                @click="manualForm.category = 'catering'; if (!manualForm.guestCount) manualForm.guestCount = 500; if (!manualForm.servingTime) manualForm.servingTime = '11:30';"
              >
                🍽️ Catering Prasmanan / Nasi Box
              </button>
              <button
                v-if="isEditingOrder || manualForm.category === 'wedding'"
                type="button"
                class="cat-pill-opt"
                :class="{ active: manualForm.category === 'wedding' }"
                @click="manualForm.category = 'wedding'; if (!manualForm.guestCount) manualForm.guestCount = 500;"
              >
                💍 Paket Wedding Lengkap
              </button>
            </div>
          </div>

          <!-- DATA UMUM ACARA (PRD 4.5) -->
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Tanggal Acara <span class="req">*</span></label>
              <input v-model="manualForm.eventDate" type="date" :min="isEditingOrder ? undefined : todayDateStr" class="form-control" required />
              <small class="field-hint">{{ isEditingOrder ? 'Ubah tanggal acara jika diperlukan.' : 'Pilih tanggal hari ini atau tanggal yang akan datang.' }}</small>
            </div>

            <div class="form-group">
              <label class="form-label">Nama Acara / Hajatan <span class="req">*</span></label>
              <input
                v-model="manualForm.eventName"
                type="text"
                class="form-control"
                placeholder="Contoh: Resepsi Pernikahan Rian & Sinta"
                required
              />
              <small class="field-hint">Minimal 3 karakter.</small>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Lokasi / Gedung Acara <span class="req">*</span></label>
            <input
              v-model="manualForm.location"
              type="text"
              class="form-control"
              placeholder="Contoh: Gedung Wanitatama, Jl. Laksda Adisucipto No. 88 / Kediaman Mempelai"
              required
            />
            <small class="field-hint">Alamat atau venue acara, minimal 3 karakter.</small>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Nama Pemesan / Klien <span class="req">*</span></label>
              <input
                v-model="manualForm.customerName"
                type="text"
                class="form-control"
                placeholder="Contoh: Ibu Rina / Bpk. Sugiarto"
                required
              />
              <small class="field-hint">Minimal 2 karakter.</small>
            </div>

            <div class="form-group">
              <label class="form-label">Nomor WhatsApp Pemesan <span class="req">*</span></label>
              <input
                v-model="manualForm.customerPhone"
                type="tel"
                class="form-control"
                placeholder="Contoh: 081234567890"
                required
              />
              <small class="field-hint">Format Indonesia aktif (contoh: 081234567890, min. 10 digit).</small>
            </div>
          </div>

          <!-- PILIH PAKET TERSEDIA ATAU KETIK CUSTOM (DEKOR / WEDDING) -->
          <div v-if="manualForm.category !== 'catering'" class="form-row-2">
            <div class="form-group">
              <div class="flex-between">
                <label class="form-label">Nama Paket yang Diambil <span class="req">*</span></label>
                <select
                  v-if="availablePackages.filter((p) => p.category === manualForm.category).length"
                  v-model="manualForm.packageId"
                  class="select-inline-preset"
                  @change="onPackageSelect"
                >
                  <option value="">-- Pilih dari Master Paket --</option>
                  <option
                    v-for="pkg in availablePackages.filter((p) => p.category === manualForm.category)"
                    :key="pkg.id"
                    :value="pkg.id"
                  >
                    {{ pkg.name }} ({{ formatRupiah(pkg.price) }})
                  </option>
                </select>
              </div>
              <input
                v-model="manualForm.packageName"
                type="text"
                class="form-control"
                :placeholder="manualForm.category === 'dekor' ? 'Contoh: Paket Dekorasi Rustic Luxury' : 'Contoh: Grand Diamond Wedding'"
                required
              />
            </div>

            <div class="form-group">
              <label class="form-label">Total Harga Paket / Pembayaran (Rp)</label>
              <div class="price-input-wrapper">
                <span class="input-prefix">Rp</span>
                <input
                  v-model.number="manualForm.price"
                  type="number"
                  class="form-control price-control"
                  placeholder="Contoh: 15000000"
                  min="0"
                />
              </div>
              <small v-if="manualForm.price" class="field-hint-price">{{ formatRupiah(manualForm.price) }}</small>
            </div>
          </div>

          <!-- ==================== KOLOM TAMBAHAN SPESIFIK SESUAI FORM CLIENT PRD 4.5 ==================== -->
          <!-- 1. KHUSUS DEKORASI: UKURAN / AREA DEKOR & INPUT GAMBAR DEKORASI -->
          <div v-if="manualForm.category === 'dekor'" class="category-specific-box dekor-box">
            <div class="specific-box-header">
              <span class="specific-icon">🌸</span>
              <div>
                <strong>Pertanyaan Khusus Layanan Dekorasi (Form Client PRD 4.5)</strong>
                <small>Informasi dimensi area panggung serta unggah manual gambar/foto dekorasi yang dipilih.</small>
              </div>
            </div>

            <div class="form-group mt-3">
              <label class="form-label">Ukuran / Area Dekor (Jika Diperlukan)</label>
              <input
                v-model="manualForm.decorArea"
                type="text"
                class="form-control"
                placeholder="Contoh: Panggung pelaminan lebar 8-10 meter, tinggi 3.5 meter, area ballroom indoor / halaman outdoor"
              />
              <small class="field-hint">Catatan spesifikasi lebar panggung pelaminan atau area venue dari klien.</small>
            </div>

            <!-- INPUT GAMBAR DEKORASI YANG DIPILIH -->
            <div class="form-group mt-3">
              <label class="form-label">Gambar / Foto Dekorasi yang Dipilih (Manual Input)</label>

              <!-- Mode Switcher: Upload File / Input URL -->
              <div class="img-mode-selector">
                <button
                  type="button"
                  class="img-mode-tab"
                  :class="{ active: manualForm.decorImageMode === 'file' }"
                  @click="manualForm.decorImageMode = 'file'"
                >
                  📁 Unggah File Gambar
                </button>
                <button
                  type="button"
                  class="img-mode-tab"
                  :class="{ active: manualForm.decorImageMode === 'url' }"
                  @click="manualForm.decorImageMode = 'url'"
                >
                  🔗 Masukkan URL Gambar
                </button>
              </div>

              <!-- Input File Box (Bila mode file dan belum ada gambar) -->
              <div v-if="manualForm.decorImageMode === 'file' && !manualForm.decorImage" class="img-dropzone">
                <input
                  type="file"
                  id="manualDecorImgInput"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  class="file-input-hidden"
                  @change="handleDecorImageUpload"
                />
                <label for="manualDecorImgInput" class="dropzone-label">
                  <span class="dropzone-icon">📷</span>
                  <span class="dropzone-title">Pilih / Unggah Gambar Dekorasi</span>
                  <span class="dropzone-hint">Klik di sini untuk memilih foto dari komputer (JPG, PNG, WebP)</span>
                </label>
              </div>

              <!-- Input URL (Bila mode url dan belum ada gambar) -->
              <div v-if="manualForm.decorImageMode === 'url' && !manualForm.decorImage" class="url-input-wrap">
                <input
                  v-model="manualForm.decorImageUrlInput"
                  type="url"
                  class="form-control"
                  placeholder="https://example.com/foto-dekorasi.jpg"
                />
                <button type="button" class="btn-apply-url" @click="applyDecorImageUrl">
                  Pasang URL
                </button>
              </div>

              <!-- Pratinjau Gambar yang Dipilih -->
              <div v-if="manualForm.decorImage" class="decor-img-preview-card">
                <div class="preview-thumb-wrap" title="Klik untuk memperbesar" @click="previewFullImage(manualForm.decorImage)">
                  <img :src="manualForm.decorImage" alt="Preview Gambar Dekorasi" class="preview-img" />
                  <span class="preview-zoom-badge">🔍 Perbesar</span>
                </div>
                <div class="preview-meta">
                  <div class="preview-badge-status">✓ Foto Dekorasi Terpasang</div>
                  <p class="preview-subtext">Foto ini akan terhubung ke sistem kalender dan database pesanan.</p>
                  <div class="preview-action-row">
                    <button type="button" class="btn-remove-preview" @click="removeDecorImage">
                      🗑️ Hapus Gambar
                    </button>
                  </div>
                </div>
              </div>

              <small class="field-hint">Foto acuan model dekorasi yang dipilih klien agar mempermudah tim logistik & dekorasi Kalila.</small>
            </div>
          </div>

          <!-- 2. KHUSUS CATERING: PRASMANAN (OPSIONAL), STALL (OPSIONAL & MULTI-ITEM), TOTAL PEMBAYARAN & WAKTU PENYAJIAN -->
          <div v-if="manualForm.category === 'catering'" class="category-specific-box catering-box">
            <div class="specific-box-header">
              <span class="specific-icon">🍽️</span>
              <div>
                <strong>Rincian Pesanan Catering (Prasmanan &amp; Paket Stall)</strong>
                <small>Isi Paket Prasmanan, Paket Stall, atau keduanya (masing-masing bersifat opsional).</small>
              </div>
            </div>

            <!-- A. PILIHAN PAKET PRASMANAN / NASI BOX (OPSIONAL) -->
            <div class="catering-subpanel">
              <div class="subpanel-head">
                <strong>🍛 Paket Prasmanan / Nasi Box <span class="opt-pill">Opsional</span></strong>
                <span v-if="prasmananSubtotal > 0" class="subtotal-pill">
                  Subtotal: {{ formatRupiah(prasmananSubtotal) }}
                </span>
              </div>

              <div class="form-group mt-2">
                <div class="flex-between">
                  <label class="form-label">Pilih / Tulis Paket Prasmanan</label>
                  <select
                    v-model="manualForm.prasmananPackageId"
                    class="select-inline-preset"
                    @change="onPrasmananPackageSelect"
                  >
                    <option value="">
                      {{ prasmananPackages.length ? '-- Pilih Paket Prasmanan dari Kelola Paket --' : '-- Belum ada paket Prasmanan di Kelola Paket --' }}
                    </option>
                    <option v-for="pkg in prasmananPackages" :key="pkg.id" :value="pkg.id">
                      {{ resolveCateringSubType(pkg) === 'nasi_box' ? '[Nasi Box] ' : '' }}{{ pkg.name }} ({{ formatRupiah(pkg.price) }}/porsi)
                    </option>
                  </select>
                </div>
                <input
                  v-model="manualForm.prasmananPackageName"
                  type="text"
                  class="form-control"
                  placeholder="Kosongkan jika hanya pesan Stall, atau isi e.g. Prasmanan Gold"
                />
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label">Harga per Porsi (Rp)</label>
                  <div class="price-input-wrapper">
                    <span class="input-prefix">Rp</span>
                    <input
                      v-model.number="manualForm.prasmananPrice"
                      type="number"
                      class="form-control price-control"
                      placeholder="Contoh: 27000"
                      min="0"
                      @input="syncCateringTotalPrice"
                    />
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">Jumlah Porsi Prasmanan</label>
                  <input
                    v-model.number="manualForm.prasmananPortions"
                    type="number"
                    class="form-control"
                    placeholder="Contoh: 500"
                    min="0"
                    @input="syncCateringTotalPrice"
                  />
                </div>
              </div>
            </div>

            <!-- B. PILIHAN PAKET STALL (OPSIONAL - TERHUBUNG DENGAN KELOLA PAKET STALL) -->
            <div class="catering-subpanel">
              <div class="subpanel-head">
                <strong>🍜 Paket Stall / Pondok <span class="opt-pill">Opsional</span></strong>
                <button type="button" class="btn-add-stall" @click="addStallRow">
                  + Tambah Stall
                </button>
              </div>

              <div
                v-for="(stall, sIdx) in manualForm.stallItems"
                :key="'stall-row-' + sIdx"
                class="stall-row-card"
              >
                <div class="stall-row-top">
                  <select
                    v-model="stall.packageId"
                    class="form-control stall-select"
                    @change="onStallPackageSelect(sIdx)"
                  >
                    <option value="">
                      {{ stallPackages.length ? '-- Pilih Paket Stall dari Kelola Paket --' : '-- Belum ada paket bertipe Stall di Kelola Paket --' }}
                    </option>
                    <option v-for="sp in stallPackages" :key="sp.id" :value="sp.id">
                      {{ sp.name }} ({{ formatRupiah(sp.price) }}/porsi)
                    </option>
                  </select>
                  <button
                    type="button"
                    class="btn-remove-stall"
                    title="Hapus / Bersihkan baris stall"
                    @click="removeStallRow(sIdx)"
                  >
                    ✕
                  </button>
                </div>

                <div class="stall-row-fields">
                  <div class="form-group">
                    <label class="form-label-xs">Nama Paket Stall</label>
                    <input
                      v-model="stall.packageName"
                      type="text"
                      class="form-control"
                      placeholder="Contoh: Siomay Bandung / Bakso"
                    />
                  </div>
                  <div class="form-group">
                    <label class="form-label-xs">Harga/Porsi (Rp)</label>
                    <input
                      v-model.number="stall.pricePerPortion"
                      type="number"
                      class="form-control"
                      placeholder="15000"
                      min="0"
                      @input="syncCateringTotalPrice"
                    />
                  </div>
                  <div class="form-group">
                    <label class="form-label-xs">Jumlah Porsi</label>
                    <input
                      v-model.number="stall.portions"
                      type="number"
                      class="form-control"
                      placeholder="200"
                      min="0"
                      @input="syncCateringTotalPrice"
                    />
                  </div>
                </div>
                <div v-if="(Number(stall.pricePerPortion) || 0) * (Number(stall.portions) || 0) > 0" class="stall-row-subtotal">
                  Subtotal Stall #{{ sIdx + 1 }}:
                  <strong>{{ formatRupiah((Number(stall.pricePerPortion) || 0) * (Number(stall.portions) || 0)) }}</strong>
                </div>
              </div>
            </div>

            <!-- C. TOTAL PEMBAYARAN & WAKTU PENYAJIAN -->
            <div class="form-row-2 mt-3">
              <div class="form-group">
                <label class="form-label">Total Pembayaran Catering (Rp)</label>
                <div class="price-input-wrapper">
                  <span class="input-prefix">Rp</span>
                  <input
                    v-model.number="manualForm.price"
                    type="number"
                    class="form-control price-control"
                    placeholder="Otomatis dari Prasmanan + Stall"
                    min="0"
                  />
                </div>
                <small class="field-hint-price">
                  {{ formatRupiah(manualForm.price || cateringAutoTotal) }}
                  <span v-if="cateringAutoTotal > 0" style="color: #64748b; font-weight: 500;">
                    (Hitung otomatis: {{ formatRupiah(cateringAutoTotal) }})
                  </span>
                </small>
              </div>

              <div class="form-group">
                <label class="form-label">Waktu Penyajian Makanan <span v-if="!isEditingOrder" class="req">*</span></label>
                <input
                  v-model="manualForm.servingTime"
                  type="time"
                  class="form-control"
                  :required="!isEditingOrder"
                />
                <small class="field-hint">Jam makanan siap dihidangkan (contoh: 11:30 atau 18:30 WIB).</small>
              </div>
            </div>
          </div>

          <!-- 3. KHUSUS WEDDING: JUMLAH TAMU & KEBUTUHAN TAMBAHAN -->
          <div v-if="manualForm.category === 'wedding'" class="category-specific-box">
            <div class="specific-box-header">
              <span class="specific-icon">💍</span>
              <div>
                <strong>Detail Tambahan Paket Wedding</strong>
                <small>Estimasi tamu undangan dan kebutuhan tambahan acara pernikahan.</small>
              </div>
            </div>

            <div class="form-row-2 mt-3">
              <div class="form-group">
                <label class="form-label">Jumlah Tamu (Pax)</label>
                <input
                  v-model.number="manualForm.guestCount"
                  type="number"
                  class="form-control"
                  placeholder="Contoh: 500"
                  min="1"
                />
              </div>

              <div class="form-group">
                <label class="form-label">Kebutuhan Tambahan</label>
                <input
                  v-model="manualForm.additionalNeeds"
                  type="text"
                  class="form-control"
                  placeholder="Contoh: MC, Music Acoustic, Photo Booth..."
                />
              </div>
            </div>
          </div>

          <!-- DESKRIPSI ISI PAKET (MANUAL) -->
          <div class="form-group">
            <label class="form-label">
              Deskripsi Isi Paket / Menu (Opsional untuk Catering)
              <span v-if="!isEditingOrder && manualForm.category !== 'catering'" class="req">*</span>
            </label>
            <textarea
              v-model="manualForm.description"
              rows="3"
              class="form-control"
              :placeholder="manualForm.category === 'dekor'
                ? 'Tuliskan rincian item dekorasi secara manual. Contoh:\n- Pelaminan 8 meter tema Rustic Minimalis\n- Tenda VIP 2 plong + lighting spotlight warm\n- Mini gallery photo booth 3 frame + janur kuning 2 pasang\n- Standing flower jalan 6 buah'
                : 'Tuliskan rincian menu/layanan paket secara manual (bila dikosongkan pada catering, ringkasan prasmanan & stall diisi otomatis).'"
              :required="!isEditingOrder && manualForm.category !== 'catering'"
            ></textarea>
          </div>

          <!-- DATA PELENGKAP: EMAIL & CATATAN KHUSUS (PRD 4.5) -->
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Email Pemesan (Opsional)</label>
              <input
                v-model="manualForm.customerEmail"
                type="email"
                class="form-control"
                placeholder="email@example.com"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Catatan Khusus (Opsional - PRD 4.5)</label>
              <input
                v-model="manualForm.notes"
                type="text"
                class="form-control"
                placeholder="Permintaan khusus dari klien / catatan teknis..."
              />
            </div>
          </div>

          <!-- ALASAN / CATATAN EDIT SAAT MODE UBAH DETAIL -->
          <div v-if="isEditingOrder" class="form-group">
            <label class="form-label">Catatan Perubahan (Opsional)</label>
            <input
              v-model="manualForm.editReason"
              type="text"
              class="form-control"
              placeholder="Contoh: Penyesuaian harga dan nama pengantin sesuai konfirmasi WA"
            />
          </div>

          <!-- METODE PEMBAYARAN DP & OPSIONAL KONFIRMASI LANGSUNG (HANYA SAAT BUAT BARU) -->
          <template v-if="!isEditingOrder">
            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">Metode Pembayaran DP</label>
                <select v-model="manualForm.dpMethod" class="form-control">
                  <option value="tunai">Tunai / Cash</option>
                  <option value="transfer">Transfer Bank</option>
                  <option value="qris">QRIS</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>
            </div>

            <div class="checkbox-group-card">
              <label class="styled-checkbox-label">
                <input v-model="manualForm.markDpPaid" type="checkbox" class="styled-checkbox" />
                <span>
                  <strong>Tandai DP sudah dibayar (Terkonfirmasi)</strong>
                  <small>Slot tanggal langsung dikunci dan status pesanan otomatis "Terkonfirmasi".</small>
                </span>
              </label>
            </div>
          </template>

          <div class="modal-footer">
            <button type="button" class="btn-cancel" @click="isManualModalOpen = false">Batal</button>
            <button type="submit" class="btn-primary" :disabled="manualSubmitting">
              {{ manualSubmitting ? 'Menyimpan...' : (isEditingOrder ? '✓ Simpan Perubahan' : '✓ Simpan & Buat Pesanan') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL CETAK & PREVIEW INVOICE RESMI (PDF READY) ==================== -->
    <div v-if="isInvoiceModalOpen && activeInvoiceBooking" class="modal-backdrop invoice-modal-backdrop" @click.self="isInvoiceModalOpen = false">
      <div class="modal-box invoice-modal-box">
        <!-- MODAL TOP BAR (TIDAK TERCETAK SAAT PRINT) -->
        <div class="invoice-modal-topbar no-print">
          <div class="topbar-left-meta">
            <div class="meta-badge-row">
              <span class="meta-tag-official">✓ OFFICIAL INVOICE</span>
              <span v-if="isEditingInvoice" class="badge-editing-active">✏️ Sedang Mengedit</span>
            </div>
            <h3>Pratinjau & Penyesuaian Invoice Kalila</h3>
            <p>Sesuaikan nomor invoice, tanggal, ID, metode pelunasan, atau nama penandatangan sebelum diunduh/dicetak.</p>
          </div>
          <div class="topbar-actions">
            <!-- TOMBOL TOGGLE EDIT -->
            <button
              type="button"
              class="btn-toggle-invoice-edit"
              :class="{ 'btn-edit-active': isEditingInvoice }"
              @click="isEditingInvoice = !isEditingInvoice"
              :title="isEditingInvoice ? 'Simpan tampilan dan keluar dari mode edit' : 'Buka mode edit data invoice'"
            >
              <span>{{ isEditingInvoice ? '✓ Selesai Edit' : '✏️ Edit Data Invoice' }}</span>
            </button>
            <button
              v-if="isEditingInvoice"
              type="button"
              class="btn-reset-invoice-data"
              title="Kembalikan data ke nilai asli pesanan"
              @click="resetInvoiceForm"
            >
              <span>🔄 Reset</span>
            </button>
            <!-- TOMBOL CETAK / DOWNLOAD PDF -->
            <button type="button" class="btn-print-now" @click="printInvoice">
              <span>🖨️ Unduh PDF / Cetak</span>
            </button>
            <button type="button" class="btn-close-invoice" @click="isInvoiceModalOpen = false">
              ✕ Tutup
            </button>
          </div>
        </div>

        <!-- DRAWER QUICK EDIT BAR (TAMPIL KETIKA MODE EDIT DIAKTIFKAN - NO PRINT) -->
        <div v-if="isEditingInvoice" class="invoice-edit-drawer-panel no-print">
          <div class="edit-drawer-title-row">
            <span class="drawer-title-icon">✏️</span>
            <div>
              <strong>Formulir Penyesuaian Invoice Sebelum Diunduh</strong>
              <small>Edit langsung pada isian di bawah atau ketik langsung pada lembar invoice.</small>
            </div>
          </div>

          <div class="edit-inputs-grid">
            <div class="input-edit-group">
              <label>No. Invoice <span class="req">*</span></label>
              <input v-model="invoiceForm.invoiceNumber" type="text" class="input-edit-control font-mono" placeholder="Contoh: #INV/KLA/2026/..." />
            </div>

            <div class="input-edit-group">
              <label>Tanggal Terbit <span class="req">*</span></label>
              <input v-model="invoiceForm.issueDate" type="text" class="input-edit-control" placeholder="Contoh: 15 Januari 2027" />
            </div>

            <div class="input-edit-group">
              <label>ID Booking <span class="req">*</span></label>
              <input v-model="invoiceForm.bookingId" type="text" class="input-edit-control font-mono" placeholder="Contoh: KLA-20270103-M100" />
            </div>

            <div class="input-edit-group">
              <label>Metode Pembayaran <span class="req">*</span></label>
              <input v-model="invoiceForm.paymentMethod" type="text" class="input-edit-control" placeholder="Contoh: Transfer Bank BCA / Tunai" />
            </div>

            <div class="input-edit-group">
              <label>Judul Dokumen Invoice</label>
              <input v-model="invoiceForm.invoiceTitle" type="text" class="input-edit-control" placeholder="Contoh: INVOICE BOOKING & TANDA TERIMA DP" />
            </div>

            <div class="input-edit-group">
              <label>Teks Stempel Status</label>
              <input v-model="invoiceForm.statusStampText" type="text" class="input-edit-control" placeholder="Contoh: DP TERVERIFIKASI" />
            </div>

            <div class="input-edit-group full-width">
              <label>Nama TTD Manajemen Keuangan <span class="req">*</span></label>
              <input v-model="invoiceForm.signerName" type="text" class="input-edit-control font-semibold" placeholder="Contoh: Bima Dwi Kurnianto, S.E." />
            </div>
          </div>
        </div>

        <!-- ==================== LEMBAR DOKUMEN INVOICE (SIAP CETAK / EXPORT PDF) ==================== -->
        <div id="printable-invoice-content" class="invoice-paper-sheet" :class="invoiceForm.paymentType">
          <!-- 1. HEADER PERUSAHAAN & LOGO KALILA -->
          <header class="invoice-header-row">
            <div class="brand-left">
              <div class="logo-wrap">
                <img :src="logoImg" alt="Logo Kalila Wedding" class="invoice-brand-logo" />
              </div>
              <div class="brand-info">
                <h1 class="brand-name">KALILA WEDDING ORGANIZER</h1>
                <p class="brand-sub">Professional Wedding, Decoration & Catering Services</p>
                <div class="brand-contacts">
                  <span>Jl. Wonosari KM 8, Gandu, Sendangtirto, Berbah, Sleman, D.I. Yogyakarta 55573</span>
                  <span>WhatsApp: <strong>+62 812-3456-7890</strong> | Email: <strong>kalilawedding@gmail.com</strong></span>
                  <span>Website: <strong>www.kalilawedding.com</strong></span>
                </div>
              </div>
            </div>

            <div class="invoice-meta-right">
              <div class="invoice-title-block">
                <h2 class="invoice-heading">{{ invoiceForm.invoiceTitle }}</h2>
                <div class="invoice-status-stamp" :class="invoiceForm.paymentType">
                  <span class="stamp-icon">{{ invoiceForm.paymentType === 'lunas' ? '✓' : invoiceForm.paymentType === 'dp' ? '★' : '📋' }}</span>
                  <span>{{ invoiceForm.statusStampText }}</span>
                </div>
              </div>
              <table class="meta-data-table">
                <tbody>
                  <!-- 1. NO. INVOICE -->
                  <tr>
                    <td class="meta-lbl">No. Invoice</td>
                    <td class="meta-sep">:</td>
                    <td class="meta-val font-mono">
                      <input
                        v-if="isEditingInvoice"
                        v-model="invoiceForm.invoiceNumber"
                        type="text"
                        class="inline-edit-input font-mono font-bold"
                        title="Klik untuk mengubah nomor invoice"
                      />
                      <strong v-else class="font-mono">{{ invoiceForm.invoiceNumber }}</strong>
                    </td>
                  </tr>

                  <!-- 2. TANGGAL TERBIT -->
                  <tr>
                    <td class="meta-lbl">Tanggal Terbit</td>
                    <td class="meta-sep">:</td>
                    <td class="meta-val">
                      <input
                        v-if="isEditingInvoice"
                        v-model="invoiceForm.issueDate"
                        type="text"
                        class="inline-edit-input"
                        title="Klik untuk mengubah tanggal terbit invoice"
                      />
                      <span v-else>{{ invoiceForm.issueDate }}</span>
                    </td>
                  </tr>

                  <!-- 3. ID BOOKING -->
                  <tr>
                    <td class="meta-lbl">ID Booking</td>
                    <td class="meta-sep">:</td>
                    <td class="meta-val">
                      <input
                        v-if="isEditingInvoice"
                        v-model="invoiceForm.bookingId"
                        type="text"
                        class="inline-edit-input font-mono"
                        title="Klik untuk mengubah ID booking"
                      />
                      <span v-else class="font-mono">{{ invoiceForm.bookingId }}</span>
                    </td>
                  </tr>

                  <!-- 4. METODE PEMBAYARAN -->
                  <tr>
                    <td class="meta-lbl">{{ invoiceForm.paymentType === 'lunas' ? 'Metode Pelunasan' : 'Metode Pembayaran' }}</td>
                    <td class="meta-sep">:</td>
                    <td class="meta-val">
                      <input
                        v-if="isEditingInvoice"
                        v-model="invoiceForm.paymentMethod"
                        type="text"
                        class="inline-edit-input"
                        title="Klik untuk mengubah metode pembayaran/pelunasan"
                      />
                      <span v-else>{{ invoiceForm.paymentMethod }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </header>

          <div class="invoice-divider-gold"></div>

          <!-- 2. INFORMASI PELANGGAN & ACARA (2 KOLOM) -->
          <section class="invoice-parties-grid">
            <!-- DITAGIHKAN KEPADA (KLIEN) -->
            <div class="parties-card client-card">
              <span class="card-eyebrow">DITAGIHKAN KEPADA (PEMESAN)</span>
              <h3 class="client-name">{{ activeInvoiceBooking.customer.name }}</h3>
              <div class="client-details">
                <div class="row-data">
                  <span class="lbl">WhatsApp/Telp</span>
                  <span class="val"><strong>{{ activeInvoiceBooking.customer.phone }}</strong></span>
                </div>
                <div class="row-data">
                  <span class="lbl">Alamat Email</span>
                  <span class="val">{{ activeInvoiceBooking.customer.email || '-' }}</span>
                </div>
                <div class="row-data">
                  <span class="lbl">Sumber Reservasi</span>
                  <span class="val">{{ activeInvoiceBooking.source === 'manual' ? 'Reservasi Manual via WhatsApp' : 'Online Booking Website Kalila' }}</span>
                </div>
              </div>
            </div>

            <!-- DETAIL JADWAL & VENUE ACARA -->
            <div class="parties-card event-card">
              <span class="card-eyebrow">INFORMASI PELAKSANAAN ACARA</span>
              <h3 class="event-name">{{ activeInvoiceBooking.eventName }}</h3>
              <div class="client-details">
                <div class="row-data">
                  <span class="lbl">Tanggal Acara</span>
                  <span class="val highlight-date">📅 <strong>{{ formatDateIndo(activeInvoiceBooking.eventDate) }}</strong></span>
                </div>
                <div class="row-data">
                  <span class="lbl">Gedung / Lokasi</span>
                  <span class="val">📍 {{ activeInvoiceBooking.location }}</span>
                </div>
                <div class="row-data">
                  <span class="lbl">Kategori Layanan</span>
                  <span class="val">
                    <strong>{{ activeInvoiceBooking.category === 'dekor' ? '🌸 Dekorasi Pernikahan' : activeInvoiceBooking.category === 'catering' ? '🍽️ Layanan Catering' : '💍 Paket Wedding All-in' }}</strong>
                  </span>
                </div>
                <div v-if="activeInvoiceBooking.guestCount" class="row-data">
                  <span class="lbl">Kuantitas Porsi</span>
                  <span class="val">{{ activeInvoiceBooking.guestCount }} Porsi / Tamu</span>
                </div>
                <div v-if="activeInvoiceBooking.formData?.decorArea" class="row-data">
                  <span class="lbl">Area Dekorasi</span>
                  <span class="val">{{ activeInvoiceBooking.formData.decorArea }}</span>
                </div>
                <div v-if="activeInvoiceBooking.formData?.servingTime" class="row-data">
                  <span class="lbl">Waktu Penyajian</span>
                  <span class="val">{{ activeInvoiceBooking.formData.servingTime }} WIB</span>
                </div>
              </div>
            </div>
          </section>

          <!-- 3. TABEL RINCIAN ITEM LAYANAN & BIAYA (TERPISAH PER ITEM: PRASMANAN, STALL, DLL.) -->
          <section class="invoice-table-section">
            <table class="invoice-items-table">
              <thead>
                <tr>
                  <th style="width: 45px; text-align: center;">No.</th>
                  <th>Deskripsi Layanan & Rincian Paket</th>
                  <th style="width: 120px; text-align: center;">Kategori</th>
                  <th style="width: 95px; text-align: center;">Qty</th>
                  <th style="width: 125px; text-align: right;">Harga Satuan</th>
                  <th style="width: 155px; text-align: right;">Total Harga (Rp)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, idx) in invoiceLineItems" :key="'inv-item-' + idx">
                  <td style="text-align: center; vertical-align: top; font-weight: 700;">{{ idx + 1 }}</td>
                  <td>
                    <strong class="item-title">{{ item.title }}</strong>
                    <div v-if="item.descriptionLines && item.descriptionLines.length" class="item-desc-multiline">
                      <p v-for="(line, lIdx) in item.descriptionLines" :key="lIdx" class="item-line">
                        {{ line }}
                      </p>
                    </div>
                  </td>
                  <td style="text-align: center; vertical-align: top;">
                    <span class="cat-tag-print" :class="item.categoryClass">
                      {{ item.categoryLabel }}
                    </span>
                  </td>
                  <td style="text-align: center; vertical-align: top; font-weight: 600;">{{ item.qtyText }}</td>
                  <td style="text-align: right; vertical-align: top;">{{ item.unitPriceText }}</td>
                  <td style="text-align: right; vertical-align: top; font-weight: 700;">
                    {{ formatRupiah(item.total) }}
                  </td>
                </tr>
              </tbody>
            </table>
            <div v-if="activeInvoiceBooking.notes && activeInvoiceBooking.notes !== activeInvoiceBooking.package.description" class="item-notes" style="margin-top: 8px; padding: 6px 10px; background: #f8fafc; border-radius: 6px;">
              <em>Catatan Pesanan: {{ activeInvoiceBooking.notes }}</em>
            </div>
          </section>

          <!-- 4. RINGKASAN PEMBAYARAN SESUAI STATUS (LUNAS, DP, ATAU BELUM DP) -->
          <section class="invoice-summary-grid">
            <div class="summary-left-notes">
              <div class="payment-terms-box" :class="invoiceForm.paymentType">
                <span class="terms-title">KETENTUAN & CATATAN INVOICE:</span>
                <ul v-if="invoiceForm.paymentType === 'lunas'" class="terms-list">
                  <li>Invoice ini adalah tanda bukti pembayaran dan pelunasan sah dari <strong>Kalila Wedding Organizer</strong>.</li>
                  <li>Kewajiban pembayaran atas seluruh rincian paket di atas telah diselesaikan <strong>100% LUNAS</strong>.</li>
                  <li>Tim operasional Kalila akan menghubungi klien untuk *technical meeting* dan gladi bersih H-7 sebelum hari acara.</li>
                  <li>Simpan dokumen invoice ini sebagai acuan resmi pelaksanaan di lokasi acara.</li>
                </ul>
                <ul v-else-if="invoiceForm.paymentType === 'dp'" class="terms-list">
                  <li>Invoice ini merupakan tanda terima resmi pembayaran Uang Muka (DP) sebesar <strong>Rp 1.000.000</strong>.</li>
                  <li>Slot tanggal acara <strong>📅 {{ formatDateIndo(activeInvoiceBooking.eventDate) }}</strong> telah resmi terkunci untuk pemesan.</li>
                  <li>Pelunasan sisa biaya acara diselesaikan paling lambat H-7 sebelum tanggal pelaksanaan acara.</li>
                  <li>Silakan hubungi admin via WhatsApp untuk koordinasi persiapan desain dan rincian teknis.</li>
                </ul>
                <ul v-else class="terms-list">
                  <li>Invoice ini adalah dokumen reservasi resmi pemesanan paket Kalila Wedding Organizer.</li>
                  <li>Segera lakukan pembayaran DP flat sebesar <strong>Rp 1.000.000</strong> dalam waktu 24 jam untuk mengunci slot tanggal acara.</li>
                  <li>Setelah pembayaran DP dikonfirmasi oleh admin, status pemesanan akan otomatis aktif (*Terkonfirmasi*).</li>
                </ul>
              </div>
            </div>

            <div class="summary-right-totals">
              <table class="totals-table">
                <tbody>
                  <tr>
                    <td class="tot-label">Total Pembayaran</td>
                    <td class="tot-val"><strong>{{ formatRupiah(getOrderTotalPayment(activeInvoiceBooking)) }}</strong></td>
                  </tr>

                  <!-- JIKA SUDAH LUNAS -->
                  <template v-if="invoiceForm.paymentType === 'lunas'">
                    <tr>
                      <td class="tot-label">1. Uang Muka / DP Flat (Terkonfirmasi)</td>
                      <td class="tot-val text-green">- Rp 1.000.000</td>
                    </tr>
                    <tr>
                      <td class="tot-label">2. Pembayaran Pelunasan ({{ invoiceForm.paymentMethod }})</td>
                      <td class="tot-val text-green">- {{ formatRupiah(activeInvoiceBooking.settlementPayment?.amount || Math.max(0, getOrderTotalPayment(activeInvoiceBooking) - 1000000)) }}</td>
                    </tr>
                    <tr class="balance-due-row">
                      <td class="tot-label">SISA TAGIHAN (BALANCE DUE)</td>
                      <td class="tot-val balance-zero">
                        <span>Rp 0</span>
                        <small class="pill-lunas-mini">✓ LUNAS</small>
                      </td>
                    </tr>
                  </template>

                  <!-- JIKA DP DIBAYAR (BELUM LUNAS) -->
                  <template v-else-if="invoiceForm.paymentType === 'dp'">
                    <tr>
                      <td class="tot-label">1. Uang Muka / DP Flat ({{ invoiceForm.paymentMethod }})</td>
                      <td class="tot-val text-green">- Rp 1.000.000</td>
                    </tr>
                    <tr>
                      <td class="tot-label">2. Sisa Pelunasan (Jatuh Tempo H-7 Acara)</td>
                      <td class="tot-val text-amber">{{ formatRupiah(Math.max(0, getOrderTotalPayment(activeInvoiceBooking) - 1000000)) }}</td>
                    </tr>
                    <tr class="balance-due-row balance-pending">
                      <td class="tot-label">SISA PELUNASAN H-7 ACARA</td>
                      <td class="tot-val balance-remain">
                        <span>{{ formatRupiah(Math.max(0, getOrderTotalPayment(activeInvoiceBooking) - 1000000)) }}</span>
                        <small class="pill-dp-mini">★ DP TERVERIFIKASI</small>
                      </td>
                    </tr>
                  </template>

                  <!-- JIKA BELUM DP (MENUNGGU DP) -->
                  <template v-else>
                    <tr>
                      <td class="tot-label">1. Tagihan DP Flat Booking</td>
                      <td class="tot-val text-red">Rp 1.000.000</td>
                    </tr>
                    <tr>
                      <td class="tot-label">2. Estimasi Pelunasan H-7</td>
                      <td class="tot-val text-muted">{{ formatRupiah(Math.max(0, getOrderTotalPayment(activeInvoiceBooking) - 1000000)) }}</td>
                    </tr>
                    <tr class="balance-due-row balance-unpaid">
                      <td class="tot-label">TOTAL TAGIHAN DP SEKARANG</td>
                      <td class="tot-val balance-unpaid-val">
                        <span>Rp 1.000.000</span>
                        <small class="pill-pending-mini">⏳ WAJIB DP</small>
                      </td>
                    </tr>
                  </template>
                </tbody>
              </table>
            </div>
          </section>

          <!-- 5. TANDA TANGAN ADMIN & STEMPEL RESMI TERKONFIRMASI -->
          <footer class="invoice-signature-footer">
            <div class="sig-left-stamp-box">
              <div class="official-security-badge">
                <span class="sec-icon">🔒</span>
                <div>
                  <strong>VERIFIKASI SISTEM ELEKTRONIK KALILA</strong>
                  <p>Dokumen ini diterbitkan secara sah dan tervalidasi oleh sistem database manajemen keuangan Kalila.</p>
                </div>
              </div>
            </div>

            <div class="sig-right-sign-box">
              <div class="sig-date-city">
                Sleman, Yogyakarta, {{ invoiceForm.issueDate }}
              </div>
              <div class="sig-title">Manajemen Operasional & Keuangan,</div>

              <!-- TANDA TANGAN & STEMPEL RESMI KALILA -->
              <div class="sig-stamp-container">
                <!-- STEMPEL RESMI KALILA (BULAT/OVAL DENGAN LOGO & STATUS VERIFIKASI) -->
                <div class="official-round-stamp" :class="invoiceForm.paymentType">
                  <div class="stamp-inner-ring">
                    <span class="stamp-top-text">KALILA WEDDING ORGANIZER</span>
                    <div class="stamp-center">
                      <span class="stamp-stars">★ ★ ★</span>
                      <strong class="stamp-main-word">{{ invoiceForm.stampCenterText }}</strong>
                      <span class="stamp-verified-text">{{ invoiceForm.stampSubText }}</span>
                    </div>
                    <span class="stamp-bottom-text">OPERATIONAL MANAGEMENT</span>
                  </div>
                </div>

                <!-- TANDA TANGAN ARTISTIK ELEGAN -->
                <div class="signature-draw">
                  <svg viewBox="0 0 220 80" class="signature-svg">
                    <path d="M 20 60 Q 50 10, 80 40 T 130 30 T 170 50 Q 190 20, 205 35" fill="none" stroke="#1e3a8a" stroke-width="2.6" stroke-linecap="round" />
                    <path d="M 40 45 Q 85 75, 160 55" fill="none" stroke="#1e3a8a" stroke-width="2.2" stroke-linecap="round" />
                    <path d="M 60 30 L 75 65" fill="none" stroke="#1e3a8a" stroke-width="2" stroke-linecap="round" />
                    <path d="M 110 25 L 125 58" fill="none" stroke="#1e3a8a" stroke-width="2" stroke-linecap="round" />
                  </svg>
                </div>
              </div>

              <!-- 5. NAMA TTD MANAJEMEN KEUANGAN (BISA DIEDIT) -->
              <div class="sig-signer-name">
                <input
                  v-if="isEditingInvoice"
                  v-model="invoiceForm.signerName"
                  type="text"
                  class="inline-edit-input text-center font-bold text-base"
                  title="Klik untuk mengubah nama penandatangan"
                  placeholder="Nama Penandatangan"
                />
                <strong v-else>{{ invoiceForm.signerName }}</strong>
              </div>
              <div class="sig-signer-role">
                <input
                  v-if="isEditingInvoice"
                  v-model="invoiceForm.signerRole"
                  type="text"
                  class="inline-edit-input text-center text-xs text-muted"
                  title="Klik untuk mengubah jabatan"
                  placeholder="Jabatan Manajemen"
                />
                <span v-else>{{ invoiceForm.signerRole }}</span>
                <small class="sig-nip">{{ invoiceForm.signerNip }}</small>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL SPK (SURAT PERINTAH KERJA) ==================== -->
    <div v-if="isSpkModalOpen && activeSpkBooking" class="modal-backdrop invoice-modal-backdrop" @click.self="isSpkModalOpen = false">
      <div class="modal-box invoice-modal-box spk-modal-box">
        <div class="invoice-modal-topbar no-print">
          <div class="topbar-left-meta">
            <div class="meta-badge-row">
              <span class="meta-tag-official">📋 SURAT PERINTAH KERJA (SPK)</span>
            </div>
            <h3>Pratinjau SPK — {{ activeSpkBooking.id }}</h3>
            <p>Instruksi kerja tim lapangan ({{ activeSpkBooking.category === 'dekor' ? 'Dekorasi' : activeSpkBooking.category === 'catering' ? 'Catering' : 'Wedding' }}).</p>
          </div>
          <div class="topbar-actions">
            <button type="button" class="btn-print-now" @click="printSpk">
              <span>🖨️ Unduh PDF / Cetak SPK</span>
            </button>
            <button type="button" class="btn-close-invoice" @click="isSpkModalOpen = false">
              ✕ Tutup
            </button>
          </div>
        </div>

        <div id="printable-spk-content" class="spk-paper-sheet">
          <header class="spk-header">
            <div class="spk-brand">
              <img :src="logoImg" alt="Logo Kalila" class="spk-logo" />
              <div>
                <h2 class="spk-company">Kalila Catering &amp; Dekorasi</h2>
                <p class="spk-subtitle">Dokumen Instruksi Kerja Tim Lapangan</p>
              </div>
            </div>
            <div class="spk-doc-meta">
              <span class="spk-doc-title">SURAT PERINTAH KERJA (SPK)</span>
              <span class="spk-code-pill">{{ activeSpkBooking.id }}</span>
              <span class="spk-cat-pill">
                {{ activeSpkBooking.category === 'dekor' ? 'DEKORASI' : activeSpkBooking.category === 'catering' ? 'CATERING' : 'WEDDING' }}
              </span>
            </div>
          </header>

          <section class="spk-info-grid">
            <div class="spk-info-item">
              <span class="spk-info-label">Nama Pengantin / Acara</span>
              <strong class="spk-info-val">{{ activeSpkBooking.eventName || activeSpkBooking.customer?.name || '-' }}</strong>
            </div>
            <div class="spk-info-item">
              <span class="spk-info-label">Tanggal Event</span>
              <strong class="spk-info-val">{{ activeSpkBooking.eventDate || '-' }}</strong>
            </div>
            <div class="spk-info-item">
              <span class="spk-info-label">Lokasi Acara</span>
              <strong class="spk-info-val">{{ activeSpkBooking.venue || '-' }}</strong>
            </div>
            <div class="spk-info-item">
              <span class="spk-info-label">Pemesan / Kontak</span>
              <strong class="spk-info-val">{{ activeSpkBooking.customer?.name || '-' }} ({{ activeSpkBooking.customer?.phone || '-' }})</strong>
            </div>
          </section>

          <!-- Gambar Dekorasi (Hanya untuk Dekorasi & Wedding; Catering tidak ada gambar apapun) -->
          <section v-if="activeSpkBooking.category !== 'catering'" class="spk-section">
            <h4 class="spk-section-title">🖼️ Gambar Dekorasi</h4>
            <div v-if="spkDecorImage" class="spk-decor-img-box">
              <img :src="spkDecorImage" alt="Gambar Dekorasi SPK" class="spk-decor-img" />
            </div>
            <div v-else class="spk-empty-box">
              Belum ada gambar dekorasi yang dilampirkan pada pesanan ini.
            </div>
          </section>

          <section class="spk-section">
            <h4 class="spk-section-title">📦 List Isi Paket</h4>
            <ul class="spk-items-list">
              <li v-for="(item, idx) in spkPackageItems" :key="idx">
                <span class="spk-item-num">{{ idx + 1 }}.</span>
                <span>{{ item }}</span>
              </li>
            </ul>
          </section>

          <section class="spk-section">
            <h4 class="spk-section-title">📝 Catatan</h4>
            <div class="spk-notes-box">
              {{ activeSpkBooking.notes || 'Tidak ada catatan tambahan.' }}
            </div>
          </section>

          <!-- LAMPIRAN GAMBAR TAMBAHAN (BISA LEBIH DARI 1) -->
          <section class="spk-section" :class="{ 'no-print': spkAttachments.length === 0 }">
            <div class="spk-attach-header">
              <h4 class="spk-section-title" style="margin: 0;">📎 Lampiran Gambar Tambahan ({{ spkAttachments.length }})</h4>
              <input
                ref="spkAttachmentFileInput"
                type="file"
                accept="image/*"
                multiple
                style="display: none;"
                @change="handleSpkAttachmentFilesChange"
              />
              <button
                type="button"
                class="btn-spk-upload no-print"
                :disabled="isUpdatingSpkAttachments"
                @click="spkAttachmentFileInput?.click()"
              >
                {{ isUpdatingSpkAttachments ? 'Mengunggah...' : '+ Tambah Gambar Lampiran' }}
              </button>
            </div>

            <div v-if="spkAttachments.length > 0" class="spk-attachments-grid">
              <div v-for="(att, idx) in spkAttachments" :key="idx" class="spk-attachment-card">
                <img
                  :src="att.url"
                  :alt="att.caption || `Lampiran ${idx + 1}`"
                  class="spk-attachment-img"
                  @click="previewFullImage(att.url)"
                />
                <div class="spk-attachment-meta">
                  <span>#{{ idx + 1 }} {{ att.caption || 'Lampiran Lapangan' }}</span>
                  <button
                    type="button"
                    class="btn-spk-del no-print"
                    title="Hapus Lampiran"
                    :disabled="isUpdatingSpkAttachments"
                    @click="removeSpkAttachment(idx)"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
            <div v-else class="spk-empty-box no-print">
              Belum ada gambar lampiran tambahan. Klik <strong>+ Tambah Gambar Lampiran</strong> untuk mengunggah 1 atau beberapa gambar sekaligus bagi karyawan lapangan.
            </div>
          </section>

          <footer class="spk-footer-sign">
            <div class="spk-sign-col">
              <span>Disiapkan Oleh (Admin)</span>
              <div class="spk-sign-line"></div>
              <strong>Manajemen Kalila</strong>
            </div>
            <div class="spk-sign-col">
              <span>Diterima Oleh (Tim Lapangan)</span>
              <div class="spk-sign-line"></div>
              <strong>Koordinator Lapangan</strong>
            </div>
          </footer>
        </div>
      </div>
    </div>

    <!-- MODAL PREVIEW FULL IMAGE (LIGHTBOX) -->
    <transition name="fade">
      <div v-if="fullImageUrl" class="image-lightbox-backdrop" @click="fullImageUrl = ''">
        <div class="lightbox-content" @click.stop>
          <button class="lightbox-close-btn" title="Tutup Preview" @click="fullImageUrl = ''">✕</button>
          <img :src="fullImageUrl" alt="Full Preview Desain Dekorasi" class="lightbox-img" />
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.kelola-pesanan-view {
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
  padding: 9px 14px;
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
  align-items: center;
  gap: 14px;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
  transition: all 0.2s;
}

.stat-pill:hover,
.stat-pill.active {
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
  font-size: 18px;
  color: #ffffff;
  flex-shrink: 0;
}

.pill-icon.gold { background: linear-gradient(135deg, #7f56d9, #9b72f2); box-shadow: 0 4px 12px rgba(127, 86, 217, 0.25); }
.pill-icon.red { background: linear-gradient(135deg, #ff6b8b, #ff8e53); box-shadow: 0 4px 12px rgba(255, 107, 139, 0.25); }
.pill-icon.green { background: linear-gradient(135deg, #10b981, #34d399); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25); }
.pill-icon.blue { background: linear-gradient(135deg, #00b4d8, #48cae4); box-shadow: 0 4px 12px rgba(0, 180, 216, 0.25); }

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
  line-height: 1.1;
  margin-top: 2px;
}

.text-red { color: #ef4444 !important; }
.text-green { color: #10b981 !important; }
.text-blue { color: #0284c7 !important; }
.text-amber { color: #d97706 !important; }
.highlight-gold { color: #6366f1 !important; }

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
  width: 220px;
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

.search-input-wrap input::placeholder {
  color: #94a3b8;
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

.view-toggle {
  display: flex;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 2px;
}

.view-btn {
  background: transparent;
  border: 0;
  color: #64748b;
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.view-btn.active {
  background: #ffffff;
  color: #6366f1;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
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

.order-id-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.order-id-cell strong {
  color: #6366f1;
  font-family: ui-monospace, monospace;
  font-size: 12px;
  font-weight: 700;
}

.source-tag {
  font-size: 9px;
  padding: 2px 6px;
  border-radius: 4px;
  width: fit-content;
  font-weight: 600;
}

.source-tag.manual {
  background: #fef3c7;
  color: #b45309;
}

.source-tag.website {
  background: #e0f2fe;
  color: #0369a1;
}

.customer-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.customer-name {
  color: #0f172a;
  font-weight: 600;
}

.btn-wa-link {
  background: transparent;
  border: 0;
  color: #10b981;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  text-align: left;
}

.btn-wa-link:hover {
  text-decoration: underline;
}

.pkg-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.pkg-sub {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cat-pill {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
}

.cat-pill.dekor { background: #fed7aa; color: #9a3412; }
.cat-pill.catering { background: #bbf7d0; color: #166534; }
.cat-pill.wedding { background: #e9d5ff; color: #6b21a8; }

.price-text {
  font-size: 11px;
  color: #0f172a;
  font-weight: 700;
}

.date-cell strong {
  display: block;
  color: #0f172a;
}

.date-cell small {
  font-size: 10px;
  color: #64748b;
}

/* BADGES STATUS */
.status-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 600;
}

.status-badge.menunggu_dp { background: #fef3c7; color: #b45309; }
.status-badge.menunggu_verifikasi { background: #dbeafe; color: #1d4ed8; }
.status-badge.terkonfirmasi { background: #dcfce7; color: #15803d; }

.incoming-orders-panel {
  background: #fffbeb;
  border: 1.5px solid #fcd34d;
  border-radius: 16px;
  padding: 18px 20px;
  margin-bottom: 18px;
}

.incoming-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.incoming-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #92400e;
  display: flex;
  align-items: center;
  gap: 8px;
}

.incoming-count-badge {
  background: #dc2626;
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 999px;
}

.incoming-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: #78350f;
}

.incoming-cards-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.incoming-order-card {
  background: #ffffff;
  border: 1px solid #fde68a;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.incoming-order-card.ready-confirm {
  border-left: 4px solid #2563eb;
}

.incoming-order-card:hover {
  border-color: #d97706;
  box-shadow: 0 4px 12px rgba(180, 83, 9, 0.08);
}

.incoming-card-main {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-width: 260px;
}

.incoming-card-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.incoming-card-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.incoming-pkg {
  font-size: 14px;
  color: #0f172a;
}

.incoming-meta {
  font-size: 12px;
  color: #475569;
}

.incoming-price {
  font-size: 12px;
  font-weight: 600;
  color: #8b1e2f;
}

.incoming-card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.btn-confirm-dp {
  background: #15803d;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease;
}
.btn-confirm-dp:hover:not(:disabled) {
  background: #166534;
}
.btn-confirm-dp:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-confirm-dp-sm {
  background: #15803d;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.btn-confirm-dp-sm:hover:not(:disabled) {
  background: #166534;
}

.waiting-proof-tag {
  font-size: 11px;
  color: #b45309;
  background: #fef3c7;
  padding: 4px 10px;
  border-radius: 999px;
  font-weight: 600;
}

.dp-verify-box {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dp-verify-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: #1e3a8a;
}

.dp-proof-preview-large {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dp-proof-img-full {
  width: 100%;
  max-height: 280px;
  object-fit: contain;
  border-radius: 10px;
  border: 1px solid #93c5fd;
  background: #ffffff;
  padding: 4px;
}

.dp-proof-loading {
  font-size: 12px;
  color: #475569;
  padding: 8px 0;
}

.dp-proof-link {
  font-size: 12px;
  font-weight: 600;
  color: #1d4ed8;
  text-decoration: underline;
}

.dp-verify-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-action.complete:disabled,
.btn-complete-detail:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  filter: grayscale(0.6);
}

.list-pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 16px;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 0 0 12px 12px;
}

.pagination-info {
  font-size: 12px;
  color: #64748b;
  font-weight: 500;
}

.pagination-arrows {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-page-arrow {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-size: 16px;
  font-weight: 700;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.15s ease;
}

.btn-page-arrow:hover:not(:disabled) {
  background: #8b1e2f;
  color: #ffffff;
  border-color: #8b1e2f;
}

.btn-page-arrow:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-indicator {
  font-size: 12px;
  font-weight: 700;
  color: #334155;
  min-width: 48px;
  text-align: center;
}
.status-badge.berlangsung { background: #e0f2fe; color: #0369a1; }
.status-badge.selesai { background: #f1f5f9; color: #475569; }
.status-badge.dibatalkan { background: #fee2e2; color: #b91c1c; }

.countdown-hint {
  font-size: 9px;
  color: #ef4444;
  margin-top: 2px;
}

.payment-badge {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 600;
}

.payment-badge.belum_dp { background: #fee2e2; color: #b91c1c; }
.payment-badge.dp_dibayar { background: #fef3c7; color: #b45309; }
.payment-badge.lunas { background: #dcfce7; color: #15803d; font-weight: 700; }

.payment-sub {
  font-size: 9px;
  color: #10b981;
  margin-top: 2px;
}

/* DESIGN CELL */
.design-badge {
  font-size: 10px;
  padding: 3px 8px;
  border-radius: 6px;
  display: inline-block;
  font-weight: 600;
}

.design-badge.ready {
  background: #e0e7ff;
  color: #4338ca;
  cursor: pointer;
  border: 1px solid #c7d2fe;
}

.design-badge.lock {
  color: #94a3b8;
  background: #f1f5f9;
}

.design-badge.waiting {
  color: #64748b;
  background: #f8fafc;
}

/* ACTION BUTTONS */
.action-btn-group {
  display: flex;
  gap: 6px;
  justify-content: flex-end;
}

.btn-action {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-action:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
  color: #0f172a;
}

.btn-action.success:hover {
  background: #dcfce7;
  color: #15803d;
  border-color: #86efac;
}

.btn-action.danger:hover {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #fca5a5;
}

/* GRID CARDS VIEW */
.orders-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.order-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
  transition: all 0.2s;
}

.order-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px rgba(24, 23, 43, 0.06);
}

.order-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #f1f5f9;
  padding-bottom: 10px;
}

.order-card-id {
  font-family: ui-monospace, monospace;
  color: #6366f1;
  font-weight: 700;
  font-size: 13px;
  margin-right: 8px;
}

.card-event-name {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px;
}

.card-customer {
  font-size: 12px;
  color: #64748b;
  margin: 0 0 10px;
}

.card-detail-item {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  margin-bottom: 5px;
}

.card-detail-item span {
  color: #64748b;
}

.card-payment-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
  margin-top: 8px;
  font-size: 11px;
}

.pay-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pay-row.sub {
  margin-top: 4px;
  font-size: 10px;
  color: #64748b;
}

.order-card-footer {
  display: flex;
  gap: 8px;
  margin-top: auto;
  border-top: 1px solid #f1f5f9;
  padding-top: 12px;
}

.order-card-footer button {
  flex: 1;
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

.modal-xl { max-width: 880px; }
.modal-lg { max-width: 680px; }
.modal-md { max-width: 520px; }
.modal-sm { max-width: 400px; padding: 24px; text-align: center; }

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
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
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.footer-buttons {
  display: flex;
  gap: 10px;
}

.modal-footer-centered {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
}

.delete-icon-box {
  font-size: 42px;
  margin-bottom: 8px;
}

/* DETAIL MODAL SPECIFICS */
.modal-top-tags {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.order-code-badge {
  font-family: ui-monospace, monospace;
  background: #eef2ff;
  border: 1px solid #c7d2fe;
  color: #4338ca;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.detail-two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.detail-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.detail-section-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
}

.section-box-title {
  font-size: 12px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 10px;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 8px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  font-size: 12px;
  margin-bottom: 8px;
}

.info-label {
  color: #64748b;
  width: 40%;
}

.info-val {
  color: #0f172a;
  width: 60%;
  text-align: right;
  font-weight: 500;
}

.wa-direct-btn {
  color: #10b981;
  text-decoration: none;
  font-weight: 600;
}

.notes-box {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  padding: 8px 10px;
  border-radius: 6px;
  text-align: left;
  font-size: 11px;
  color: #475569;
}

.price-breakdown {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12px;
}

.breakdown-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.breakdown-row.total {
  font-size: 14px;
  font-weight: 800;
  border-bottom: 1px dashed #cbd5e1;
  padding-bottom: 8px;
  color: #0f172a;
}

.sub-info-row {
  font-size: 11px;
  color: #64748b;
  padding-left: 10px;
}

.settle-box-action {
  margin-top: 12px;
  border-top: 1px solid #e2e8f0;
  padding-top: 10px;
}

.w-full { width: 100%; justify-content: center; }

/* DESIGN PREVIEW IN DETAIL */
.design-preview-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.design-png-img {
  width: 100%;
  max-height: 160px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.design-actions-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11px;
  color: #64748b;
}

.btn-download-design {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  padding: 4px 10px;
  border-radius: 6px;
  text-decoration: none;
  font-size: 11px;
  font-weight: 600;
}

.design-locked-box {
  text-align: center;
  padding: 20px 10px;
  background: #f8fafc;
  border-radius: 8px;
  color: #94a3b8;
  font-size: 11px;
}

.lock-icon {
  font-size: 24px;
  display: block;
  margin-bottom: 4px;
}

/* TIMELINE */
.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  position: relative;
  margin-left: 10px;
  border-left: 2px solid #e2e8f0;
  padding-left: 14px;
}

.timeline-item {
  position: relative;
}

.timeline-dot {
  position: absolute;
  left: -19px;
  top: 3px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #6366f1;
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
}

.timeline-status {
  color: #0f172a;
  font-weight: 600;
}

.timeline-time {
  color: #94a3b8;
}

.timeline-note {
  font-size: 11px;
  color: #64748b;
  margin: 2px 0 0;
}

/* FORM STYLES */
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

.input-prefix-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-prefix {
  position: absolute;
  left: 12px;
  color: #64748b;
  font-size: 12px;
  font-weight: 700;
}

.form-control.with-prefix {
  padding-left: 36px;
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.category-radio-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.category-radio-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.category-radio-card.selected {
  border-color: #6366f1;
  background: #eef2ff;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.15);
}

.radio-icon { font-size: 20px; }

.radio-desc strong {
  display: block;
  font-size: 12px;
  color: #0f172a;
}

.radio-desc small {
  font-size: 10px;
  color: #64748b;
}

.dp-option-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12px;
  color: #334155;
  font-weight: 500;
  cursor: pointer;
}

.helper-text {
  font-size: 11px;
  color: #64748b;
  margin: 4px 0 0;
}

.ml-6 { margin-left: 24px; }

.badge-gold {
  background: #e0e7ff;
  color: #4338ca;
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
}

.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .stats-overview { grid-template-columns: repeat(2, 1fr); }
  .detail-two-col { grid-template-columns: 1fr; }
  .form-grid-3 { grid-template-columns: 1fr; }
  .form-grid-2 { grid-template-columns: 1fr; }
}

@media (max-width: 600px) {
  .view-header { flex-direction: column; align-items: flex-start; }
  .stats-overview { grid-template-columns: 1fr; }
  .toolbar-panel { flex-direction: column; align-items: stretch; }
  .category-radio-group { grid-template-columns: 1fr; }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ==================== SYNCED DRAFT TABLE STYLING ==================== */
.orders-table-synced {
  width: 100%;
  border-collapse: collapse;
}

.clickable-row {
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.clickable-row:hover {
  background-color: #f8faff;
}

.draft-date-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 4px 8px;
  font-size: 13px;
  color: #0f172a;
}

.order-sub-id {
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.order-sub-id small {
  font-size: 11px;
  color: #64748b;
  font-weight: 600;
}

.source-micro-tag {
  font-size: 9px;
  font-weight: 700;
  padding: 1px 4px;
  border-radius: 3px;
  text-transform: uppercase;
}

.source-micro-tag.manual {
  background: #fef3c7;
  color: #92400e;
}

.source-micro-tag.website {
  background: #e0f2fe;
  color: #0369a1;
}

.draft-customer-cell strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.btn-wa-link-small {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: none;
  border: none;
  color: #059669;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  padding: 2px 0;
  text-decoration: none;
}

.btn-wa-link-small:hover {
  text-decoration: underline;
}

.draft-event-name strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.cat-micro-pill {
  display: inline-block;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  margin-top: 2px;
}

.cat-micro-pill.dekor {
  background: #f3e8ff;
  color: #7e22ce;
}

.cat-micro-pill.catering {
  background: #dcfce7;
  color: #15803d;
}

.cat-micro-pill.wedding {
  background: #e0e7ff;
  color: #4338ca;
}

.draft-venue-cell {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 12px;
  color: #475569;
  line-height: 1.4;
}

.venue-text {
  max-width: 170px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.draft-price-text {
  font-size: 13px;
  color: #0f172a;
  font-weight: 700;
}

.draft-desc-cell .pkg-name-highlight {
  display: block;
  font-size: 13px;
  color: #4338ca;
}

.draft-desc-cell .pkg-desc-snippet {
  font-size: 11px;
  color: #64748b;
  margin: 2px 0 0;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-stack {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* CATEGORY TOGGLE PILLS */
.category-toggle-pills {
  display: flex;
  gap: 10px;
  margin-top: 6px;
}

.cat-pill-opt {
  flex: 1;
  padding: 10px 14px;
  border-radius: 8px;
  border: 1.5px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.cat-pill-opt.active {
  background: #f5f3ff;
  border-color: #7c3aed;
  color: #6d28d9;
  box-shadow: 0 2px 8px rgba(124, 58, 237, 0.12);
}

.select-inline-preset {
  font-size: 11px;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  padding: 2px 6px;
  color: #4338ca;
  background: #f8fafc;
  cursor: pointer;
}

/* CATEGORY SPECIFIC BOX */
.category-specific-box {
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 14px;
}

.category-specific-box.dekor-box {
  background: #fdf4ff;
  border: 1.5px solid #f0abfc;
}

.category-specific-box.catering-box {
  background: #f0fdf4;
  border: 1.5px solid #86efac;
}

.specific-box-header {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.specific-icon {
  font-size: 18px;
}

.specific-box-header strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.specific-box-header small {
  display: block;
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

/* IMAGE UPLOAD & DROPZONE */
.img-mode-selector {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
}

.img-mode-tab {
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #475569;
  cursor: pointer;
  transition: all 0.15s ease;
}

.img-mode-tab.active {
  background: #6366f1;
  border-color: #6366f1;
  color: #ffffff;
}

.img-dropzone {
  position: relative;
  border: 2px dashed #cbd5e1;
  border-radius: 8px;
  background: #ffffff;
  padding: 20px;
  text-align: center;
  transition: border-color 0.2s ease;
}

.img-dropzone:hover {
  border-color: #6366f1;
}

.file-input-hidden {
  display: none;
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
}

.dropzone-title {
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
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
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 0 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.decor-img-preview-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px;
}

.preview-thumb-wrap {
  position: relative;
  width: 90px;
  height: 70px;
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  flex-shrink: 0;
  background: #f1f5f9;
}

.preview-thumb-wrap .preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-zoom-badge {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(15, 23, 42, 0.7);
  color: #ffffff;
  font-size: 9px;
  text-align: center;
  padding: 2px 0;
}

.preview-meta {
  flex: 1;
}

.preview-badge-status {
  font-size: 11px;
  font-weight: 700;
  color: #15803d;
}

.preview-subtext {
  font-size: 11px;
  color: #64748b;
  margin: 2px 0 6px;
}

.btn-remove-preview {
  background: none;
  border: 1px solid #fca5a5;
  color: #dc2626;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.btn-remove-preview:hover {
  background: #fef2f2;
}

/* DETAIL MODAL DECOR THUMB */
.detail-decor-thumb-wrap {
  position: relative;
  margin-top: 8px;
  border-radius: 8px;
  overflow: hidden;
  max-width: 320px;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  background: #0f172a;
}

.detail-decor-img {
  width: 100%;
  max-height: 200px;
  object-fit: cover;
  display: block;
}

.decor-thumb-hover {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.detail-decor-thumb-wrap:hover .decor-thumb-hover {
  opacity: 1;
}

/* LIGHTBOX MODAL */
.image-lightbox-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  padding: 24px;
}

.lightbox-content {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.lightbox-close-btn {
  position: absolute;
  top: -40px;
  right: 0;
  background: none;
  border: none;
  color: #ffffff;
  font-size: 28px;
  cursor: pointer;
}

.lightbox-img {
  max-width: 100%;
  max-height: 85vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}

.checkbox-group-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 14px;
  margin-bottom: 14px;
}

.styled-checkbox-label {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  cursor: pointer;
}

.styled-checkbox {
  margin-top: 2px;
  width: 16px;
  height: 16px;
  accent-color: #6366f1;
}

.styled-checkbox-label strong {
  display: block;
  font-size: 13px;
  color: #1e293b;
}

.styled-checkbox-label small {
  display: block;
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.price-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.price-input-wrapper .input-prefix {
  position: absolute;
  left: 10px;
  font-size: 12px;
  font-weight: 600;
  color: #64748b;
}

.price-input-wrapper .price-control {
  padding-left: 36px;
}

.field-hint-price {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: #059669;
  margin-top: 4px;
}


/* ==================== INVOICE MODAL & PRINT STYLING ==================== */
.invoice-settled-banner {
  background: linear-gradient(135deg, #f0fdf4 0%, #e8fbf0 100%);
  border: 1.5px solid #86efac;
  border-radius: 10px;
  padding: 16px;
  margin-top: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.settled-banner-content {
  flex: 1;
}

.settled-badge-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #dcfce7;
  color: #15803d;
  font-size: 11px;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 20px;
  letter-spacing: 0.5px;
}

.settled-banner-text {
  font-size: 12px;
  color: #1e293b;
  margin: 6px 0 0;
  line-height: 1.4;
}

.btn-invoice-print-hero {
  background: linear-gradient(135deg, #059669 0%, #047857 100%);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 12px rgba(5, 150, 105, 0.25);
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-invoice-print-hero:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(5, 150, 105, 0.35);
}

.btn-invoice-quick {
  background: #059669;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-invoice-quick:hover {
  background: #047857;
}

/* MODAL PREVIEW INVOICE */
.invoice-modal-backdrop {
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(4px);
  z-index: 100000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.invoice-modal-box {
  width: 950px;
  max-width: 98vw;
  max-height: 94vh;
  background: #f8fafc;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
}

.invoice-modal-topbar {
  background: #0f172a;
  color: #ffffff;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #334155;
}

.meta-tag-official {
  background: #059669;
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 4px;
  letter-spacing: 0.5px;
}

.topbar-left-meta h3 {
  font-size: 16px;
  font-weight: 700;
  margin: 4px 0 2px;
  color: #ffffff;
}

.topbar-left-meta p {
  font-size: 12px;
  color: #94a3b8;
  margin: 0;
}

.topbar-actions {
  display: flex;
  gap: 10px;
}

.btn-print-now {
  background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 8px 18px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.35);
  transition: all 0.2s ease;
}

.btn-print-now:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.45);
}

.btn-close-invoice {
  background: #334155;
  color: #e2e8f0;
  border: none;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.btn-close-invoice:hover {
  background: #475569;
}

/* ==================== A4 INVOICE PAPER SHEET ==================== */
.invoice-paper-sheet {
  background: #ffffff;
  color: #0f172a;
  padding: 36px 42px;
  overflow-y: auto;
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  line-height: 1.5;
}

.invoice-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
}

.brand-left {
  display: flex;
  gap: 18px;
  max-width: 55%;
}

.invoice-brand-logo {
  height: 60px;
  width: auto;
  object-fit: contain;
}

.brand-name {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: #1e1b4b;
  margin: 0;
}

.brand-sub {
  font-size: 11px;
  font-weight: 600;
  color: #4338ca;
  margin: 2px 0 6px;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.brand-contacts {
  font-size: 11px;
  color: #64748b;
  line-height: 1.45;
  display: flex;
  flex-direction: column;
}

.invoice-meta-right {
  text-align: right;
  min-width: 280px;
}

.invoice-heading {
  font-size: 22px;
  font-weight: 900;
  color: #0f172a;
  margin: 0 0 6px;
  letter-spacing: 0.5px;
}

.invoice-status-stamp {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #dcfce7;
  color: #15803d;
  border: 1.5px solid #86efac;
  font-size: 12px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 6px;
  margin-bottom: 10px;
  letter-spacing: 0.5px;
}

.meta-data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
  margin-top: 4px;
}

.meta-data-table td {
  padding: 2px 0;
}

.meta-lbl {
  color: #64748b;
  width: 110px;
  text-align: left;
}

.meta-sep {
  width: 12px;
  text-align: center;
  color: #94a3b8;
}

.meta-val {
  color: #0f172a;
  text-align: right;
}

.font-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.invoice-divider-gold {
  height: 3px;
  background: linear-gradient(90deg, #6366f1 0%, #a855f7 50%, #eab308 100%);
  margin: 20px 0 24px;
  border-radius: 2px;
}

/* PARTIES GRID */
.invoice-parties-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 24px;
}

.parties-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 14px 18px;
}

.card-eyebrow {
  font-size: 10px;
  font-weight: 800;
  color: #6366f1;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  display: block;
  margin-bottom: 4px;
}

.client-name, .event-name {
  font-size: 15px;
  font-weight: 800;
  color: #0f172a;
  margin: 0 0 10px;
}

.client-details {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 11.5px;
}

.row-data {
  display: flex;
  justify-content: space-between;
  line-height: 1.4;
}

.row-data .lbl {
  color: #64748b;
  width: 110px;
  flex-shrink: 0;
}

.row-data .val {
  color: #1e293b;
  text-align: right;
  flex: 1;
}

.highlight-date {
  color: #b45309;
}

/* ITEMS TABLE */
.invoice-table-section {
  margin-bottom: 20px;
}

.invoice-items-table {
  width: 100%;
  border-collapse: collapse;
}

.invoice-items-table thead th {
  background: #f1f5f9;
  color: #334155;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 10px 12px;
  border-top: 1px solid #cbd5e1;
  border-bottom: 2px solid #94a3b8;
}

.invoice-items-table tbody td {
  padding: 12px;
  border-bottom: 1px solid #e2e8f0;
  font-size: 12px;
  color: #1e293b;
}

.item-title {
  font-size: 13.5px;
  color: #0f172a;
  display: block;
  margin-bottom: 4px;
}

.item-desc-multiline {
  font-size: 11px;
  color: #475569;
  line-height: 1.4;
  white-space: pre-line;
}

.item-notes {
  font-size: 11px;
  color: #64748b;
  margin-top: 4px;
}

.cat-tag-print {
  display: inline-block;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
}

.cat-tag-print.dekor {
  background: #f3e8ff;
  color: #7e22ce;
}

.cat-tag-print.catering {
  background: #dcfce7;
  color: #15803d;
}

/* SUMMARY GRID */
.invoice-summary-grid {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 24px;
  margin-bottom: 28px;
}

.payment-terms-box {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  padding: 12px 16px;
}

.terms-title {
  font-size: 10.5px;
  font-weight: 800;
  color: #475569;
  letter-spacing: 0.5px;
  display: block;
  margin-bottom: 6px;
}

.terms-list {
  padding-left: 16px;
  margin: 0;
  font-size: 10.5px;
  color: #64748b;
  line-height: 1.5;
}

.totals-table {
  width: 100%;
  border-collapse: collapse;
}

.totals-table td {
  padding: 6px 0;
  font-size: 12px;
}

.tot-label {
  color: #475569;
}

.tot-val {
  text-align: right;
  color: #0f172a;
}

.balance-due-row td {
  border-top: 2px solid #0f172a;
  padding-top: 10px;
  font-size: 13px;
  font-weight: 800;
}

.balance-zero {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 16px;
  color: #15803d;
}

.pill-lunas-mini {
  background: #15803d;
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 4px;
}

/* SIGNATURE FOOTER */
.invoice-signature-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding-top: 16px;
  border-top: 1px solid #e2e8f0;
}

.official-security-badge {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 14px;
  max-width: 380px;
}

.sec-icon {
  font-size: 20px;
}

.official-security-badge strong {
  display: block;
  font-size: 10px;
  font-weight: 800;
  color: #334155;
  letter-spacing: 0.5px;
}

.official-security-badge p {
  font-size: 10px;
  color: #64748b;
  margin: 2px 0 0;
  line-height: 1.35;
}

.sig-right-sign-box {
  text-align: center;
  min-width: 250px;
}

.sig-date-city {
  font-size: 11.5px;
  color: #334155;
  margin-bottom: 2px;
}

.sig-title {
  font-size: 11.5px;
  font-weight: 600;
  color: #0f172a;
}

.sig-stamp-container {
  position: relative;
  height: 95px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 6px 0;
}

/* OFFICIAL ROUND STAMP */
.official-round-stamp {
  position: absolute;
  width: 95px;
  height: 95px;
  border-radius: 50%;
  border: 2px dashed #059669;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: rotate(-12deg);
  opacity: 0.88;
  pointer-events: none;
  background: rgba(220, 252, 231, 0.25);
  box-shadow: 0 0 0 2px rgba(5, 150, 105, 0.2);
}

.stamp-inner-ring {
  width: 82px;
  height: 82px;
  border-radius: 50%;
  border: 1px solid #059669;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 4px 2px;
  text-align: center;
}

.stamp-top-text, .stamp-bottom-text {
  font-size: 6px;
  font-weight: 800;
  color: #047857;
  letter-spacing: 0.6px;
}

.stamp-center {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stamp-stars {
  font-size: 6px;
  color: #047857;
}

.stamp-main-word {
  font-size: 13px;
  font-weight: 900;
  color: #059669;
  letter-spacing: 1.5px;
  border-top: 1px solid #059669;
  border-bottom: 1px solid #059669;
  padding: 1px 4px;
}

.stamp-verified-text {
  font-size: 6px;
  font-weight: 800;
  color: #047857;
  letter-spacing: 0.5px;
}

/* SIGNATURE VECTOR */
.signature-draw {
  position: relative;
  z-index: 2;
  width: 170px;
  height: 60px;
}

.signature-svg {
  width: 100%;
  height: 100%;
}

.sig-signer-name strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.sig-signer-role {
  font-size: 10.5px;
  color: #64748b;
  margin-top: 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.sig-nip {
  font-size: 9.5px;
  color: #94a3b8;
  font-family: ui-monospace, SFMono-Regular, monospace;
}

/* ==================== @MEDIA PRINT (PRINT & EXPORT PDF) ==================== */
@media print {
  /* Sembunyikan elemen dashboard lainnya saat mencetak */
  body * {
    visibility: hidden;
  }

  .no-print {
    display: none !important;
  }

  /* Tampilkan hanya lembar invoice atau SPK */
  #printable-invoice-content,
  #printable-invoice-content *,
  #printable-spk-content,
  #printable-spk-content * {
    visibility: visible;
  }

  #printable-invoice-content,
  #printable-spk-content {
    position: fixed;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 24px 30px !important;
    background: #ffffff !important;
    box-shadow: none !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }

  .invoice-modal-backdrop {
    position: static;
    background: none !important;
    padding: 0 !important;
  }

  .invoice-modal-box {
    box-shadow: none !important;
    width: 100% !important;
    max-width: 100% !important;
    max-height: 100% !important;
    background: #ffffff !important;
  }

  @page {
    size: A4 portrait;
    margin: 10mm;
  }
}

/* ==================== SPK (SURAT PERINTAH KERJA) STYLING ==================== */
.btn-action.spk {
  background: #fef3c7;
  color: #92400e;
  border-color: #fde68a;
}
.btn-action.spk:hover {
  background: #fde68a;
  color: #78350f;
}
.spk-modal-box {
  max-width: 820px;
}
.spk-paper-sheet {
  background: #ffffff;
  color: #1e293b;
  padding: 32px 36px;
  font-family: 'Inter', system-ui, sans-serif;
  overflow-y: auto;
  flex: 1;
}
.spk-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding-bottom: 18px;
  border-bottom: 2px solid #0f172a;
  margin-bottom: 20px;
}
.spk-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.spk-logo {
  width: 52px;
  height: 52px;
  object-fit: contain;
}
.spk-company {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: #0f172a;
}
.spk-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: #64748b;
}
.spk-doc-meta {
  text-align: right;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}
.spk-doc-title {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.5px;
  color: #700b11;
}
.spk-code-pill {
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: 12px;
  font-weight: 700;
  background: #f1f5f9;
  color: #0f172a;
  padding: 2px 8px;
  border-radius: 4px;
}
.spk-cat-pill {
  font-size: 10px;
  font-weight: 800;
  background: #fef3c7;
  color: #92400e;
  padding: 2px 8px;
  border-radius: 999px;
}
.spk-info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 20px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px 18px;
  margin-bottom: 20px;
}
.spk-info-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.spk-info-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  color: #64748b;
}
.spk-info-val {
  font-size: 13.5px;
  color: #0f172a;
}
.spk-section {
  margin-bottom: 18px;
}
.spk-section-title {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
  text-transform: uppercase;
  letter-spacing: 0.4px;
}
.spk-decor-img-box {
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #0f172a;
  padding: 10px;
  display: flex;
  justify-content: center;
  align-items: center;
}
.spk-decor-img {
  max-width: 100%;
  max-height: 300px;
  object-fit: contain;
  border-radius: 6px;
}
.spk-empty-box {
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  padding: 16px;
  text-align: center;
  font-size: 12.5px;
  color: #64748b;
  background: #f8fafc;
}
.spk-items-list {
  margin: 0;
  padding: 12px 16px;
  list-style: none;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.spk-items-list li {
  display: flex;
  gap: 8px;
  font-size: 13px;
  line-height: 1.5;
  color: #1e293b;
}
.spk-item-num {
  font-weight: 700;
  color: #700b11;
  min-width: 20px;
}
.spk-notes-box {
  border: 1px solid #e2e8f0;
  background: #fffbeb;
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 13px;
  line-height: 1.55;
  color: #334155;
  white-space: pre-wrap;
}
.spk-footer-sign {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px dashed #cbd5e1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 32px;
  text-align: center;
  font-size: 12px;
  color: #475569;
}
.spk-sign-line {
  height: 54px;
  border-bottom: 1px solid #94a3b8;
  margin: 6px 24px;
}
.spk-attach-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.btn-spk-upload {
  border: 1px solid #0f172a;
  background: #0f172a;
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
}
.btn-spk-upload:hover:not(:disabled) {
  background: #1e293b;
}
.btn-spk-upload:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.spk-attachments-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.spk-attachment-card {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
}
.spk-attachment-img {
  width: 100%;
  height: 190px;
  object-fit: contain;
  background: #0f172a;
  cursor: pointer;
}
.spk-attachment-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  font-size: 11.5px;
  font-weight: 600;
  color: #334155;
  border-top: 1px solid #e2e8f0;
}
.btn-spk-del {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  padding: 2px 4px;
}
.btn-spk-del:hover {
  transform: scale(1.1);
}


/* ==================== INVOICE EDITING CONTROLS STYLING ==================== */
.meta-badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.badge-editing-active {
  background: #f59e0b;
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 4px;
  letter-spacing: 0.5px;
  animation: pulse-edit 1.8s infinite;
}

@keyframes pulse-edit {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.75; }
}

.btn-toggle-invoice-edit {
  background: #1e293b;
  color: #e2e8f0;
  border: 1.5px solid #475569;
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;
}

.btn-toggle-invoice-edit:hover {
  background: #334155;
  color: #ffffff;
  border-color: #64748b;
}

.btn-toggle-invoice-edit.btn-edit-active {
  background: #4338ca;
  color: #ffffff;
  border-color: #6366f1;
  box-shadow: 0 0 12px rgba(99, 102, 241, 0.4);
}

.btn-reset-invoice-data {
  background: #334155;
  color: #cbd5e1;
  border: 1px solid #475569;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-reset-invoice-data:hover {
  background: #475569;
  color: #ffffff;
}

/* QUICK EDIT DRAWER PANEL (NO-PRINT) */
.invoice-edit-drawer-panel {
  background: #f1f5f9;
  border-bottom: 2px solid #cbd5e1;
  padding: 14px 24px;
}

.edit-drawer-title-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
}

.drawer-title-icon {
  font-size: 16px;
}

.edit-drawer-title-row strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.edit-drawer-title-row small {
  display: block;
  font-size: 11px;
  color: #64748b;
}

.edit-inputs-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.input-edit-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.input-edit-group.full-width {
  grid-column: span 4;
}

.input-edit-group label {
  font-size: 11px;
  font-weight: 700;
  color: #334155;
}

.input-edit-control {
  background: #ffffff;
  border: 1.5px solid #cbd5e1;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 12px;
  color: #0f172a;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.input-edit-control:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
}

/* INLINE EDIT INPUT INSIDE PAPER SHEET */
.inline-edit-input {
  background: #fefce8;
  border: 1.5px dashed #ca8a04;
  border-radius: 4px;
  padding: 2px 6px;
  font-size: inherit;
  font-family: inherit;
  color: inherit;
  outline: none;
  width: 100%;
  box-sizing: border-box;
}

.inline-edit-input:focus {
  background: #ffffff;
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
}

.text-center {
  text-align: center;
}

.font-bold {
  font-weight: 800;
}

.font-semibold {
  font-weight: 600;
}

.text-xs {
  font-size: 11px;
}

.text-muted {
  color: #64748b;
}

/* RESPONSIVE FOR EDIT DRAWER */
@media (max-width: 800px) {
  .edit-inputs-grid {
    grid-template-columns: 1fr 1fr;
  }
  .input-edit-group.full-width {
    grid-column: span 2;
  }
}

@media (max-width: 500px) {
  .edit-inputs-grid {
    grid-template-columns: 1fr;
  }
  .input-edit-group.full-width {
    grid-column: span 1;
  }
}


/* ==================== THEMES FOR MULTI-STATUS INVOICE ==================== */
.invoice-settled-banner.dp_dibayar {
  background: linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%);
  border-color: #93c5fd;
}

.invoice-settled-banner.belum_dp {
  background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
  border-color: #fcd34d;
}

.settled-badge-pill.dp_dibayar {
  background: #dbeafe;
  color: #1d4ed8;
}

.settled-badge-pill.belum_dp {
  background: #fef3c7;
  color: #b45309;
}

.btn-invoice-print-hero.dp_dibayar {
  background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
}

.btn-invoice-print-hero.belum_dp {
  background: linear-gradient(135deg, #d97706 0%, #b45309 100%);
  box-shadow: 0 4px 12px rgba(217, 119, 6, 0.25);
}

.btn-invoice-quick.dp_dibayar {
  background: #2563eb;
}

.btn-invoice-quick.belum_dp {
  background: #d97706;
}

.invoice-status-stamp.dp {
  background: #dbeafe;
  color: #1e40af;
  border-color: #93c5fd;
}

.invoice-status-stamp.belum_dp {
  background: #fef3c7;
  color: #92400e;
  border-color: #fcd34d;
}

.official-round-stamp.dp {
  border-color: #2563eb;
  background: rgba(219, 234, 254, 0.25);
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
}

.official-round-stamp.dp .stamp-inner-ring {
  border-color: #2563eb;
}

.official-round-stamp.dp .stamp-top-text,
.official-round-stamp.dp .stamp-bottom-text,
.official-round-stamp.dp .stamp-stars,
.official-round-stamp.dp .stamp-verified-text {
  color: #1d4ed8;
}

.official-round-stamp.dp .stamp-main-word {
  color: #2563eb;
  border-color: #2563eb;
}

.official-round-stamp.belum_dp {
  border-color: #d97706;
  background: rgba(254, 243, 199, 0.25);
  box-shadow: 0 0 0 2px rgba(217, 119, 6, 0.2);
}

.official-round-stamp.belum_dp .stamp-inner-ring {
  border-color: #d97706;
}

.official-round-stamp.belum_dp .stamp-top-text,
.official-round-stamp.belum_dp .stamp-bottom-text,
.official-round-stamp.belum_dp .stamp-stars,
.official-round-stamp.belum_dp .stamp-verified-text {
  color: #b45309;
}

.official-round-stamp.belum_dp .stamp-main-word {
  color: #d97706;
  border-color: #d97706;
}

.pill-dp-mini {
  background: #2563eb;
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 4px;
}

.pill-pending-mini {
  background: #d97706;
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 4px;
}

.balance-remain {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 15px;
  color: #1e40af;
  font-weight: 800;
}

.balance-unpaid-val {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  font-size: 15px;
  color: #dc2626;
  font-weight: 800;
}

.text-amber {
  color: #d97706;
}

/* ==================== FITUR SELESAI & RIWAYAT PESANAN ==================== */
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

.btn-action.edit {
  background: #fef3c7;
  color: #92400e;
  border-color: #fde68a;
}

.btn-action.edit:hover {
  background: #d97706;
  color: #ffffff;
  border-color: #b45309;
}

.btn-edit-detail {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #f59e0b;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-edit-detail:hover {
  background: #d97706;
  color: #ffffff;
  border-color: #b45309;
}

.btn-action.complete {
  background: #eef2ff;
  color: #4338ca;
  border-color: #c7d2fe;
}

.btn-action.complete:hover {
  background: #4f46e5;
  color: #ffffff;
  border-color: #4338ca;
}

.btn-action.complete.highlighted {
  background: #059669;
  color: #ffffff;
  border-color: #047857;
  box-shadow: 0 2px 8px rgba(5, 150, 105, 0.28);
}

.btn-action.complete.highlighted:hover {
  background: #047857;
}

.btn-complete-detail {
  background: #059669;
  color: #ffffff;
  border: 1px solid #047857;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-complete-detail:hover {
  background: #047857;
}

.history-section-wrapper {
  margin-top: 20px;
}

.history-toggle-bar {
  display: flex;
  justify-content: center;
}

.btn-history-toggle {
  width: 100%;
  background: #ffffff;
  border: 1.5px dashed #cbd5e1;
  border-radius: 12px;
  padding: 13px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 700;
  color: #334155;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
}

.btn-history-toggle:hover,
.btn-history-toggle.active {
  background: #f8fafc;
  border-color: #6366f1;
  border-style: solid;
  color: #1e293b;
}

.history-btn-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.history-icon {
  font-size: 16px;
}

.history-btn-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.history-count-pill {
  background: #e2e8f0;
  color: #334155;
  font-size: 11px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 20px;
}

.btn-history-toggle.active .history-count-pill {
  background: #dcfce7;
  color: #15803d;
}

.history-chevron {
  font-size: 11px;
  color: #64748b;
}

.history-panel {
  margin-top: 14px;
  border-top: 3px solid #10b981;
}

.history-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 20px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  flex-wrap: wrap;
}

.history-panel-header h3 {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}

.history-panel-header p {
  margin: 0;
  font-size: 12px;
  color: #64748b;
}

.history-search {
  width: 260px;
}

.history-empty-state {
  text-align: center;
  padding: 36px 20px;
  color: #64748b;
}

.history-empty-state p {
  margin: 0 0 6px;
  font-weight: 600;
  color: #334155;
}

.history-row {
  background: #fcfdfd;
}

.catering-price-sub {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 2px;
  font-size: 11px;
  color: #64748b;
  font-weight: 500;
}

.detail-stall-item {
  font-size: 13px;
  line-height: 1.5;
}

.catering-subpanel {
  margin-top: 14px;
  padding: 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.subpanel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.subpanel-head strong {
  font-size: 13px;
  color: #1e293b;
}

.opt-pill {
  display: inline-block;
  margin-left: 6px;
  padding: 2px 7px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
}

.subtotal-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: #ecfdf5;
  color: #047857;
  font-size: 12px;
  font-weight: 700;
}

.btn-add-stall {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #f59e0b;
  padding: 5px 11px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.btn-add-stall:hover {
  background: #f59e0b;
  color: #ffffff;
}

.stall-row-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px;
  margin-top: 8px;
}

.stall-row-top {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.stall-select {
  flex: 1;
}

.btn-remove-stall {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
  font-weight: 700;
  cursor: pointer;
}

.btn-remove-stall:hover {
  background: #dc2626;
  color: #ffffff;
}

.stall-row-fields {
  display: grid;
  grid-template-columns: 1.5fr 1fr 0.8fr;
  gap: 8px;
}

.form-label-xs {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  margin-bottom: 4px;
}

.stall-row-subtotal {
  margin-top: 6px;
  font-size: 12px;
  color: #047857;
  text-align: right;
}

.text-gold {
  color: #9c7936;
}

@media (max-width: 640px) {
  .stall-row-fields {
    grid-template-columns: 1fr;
  }
}

</style>

