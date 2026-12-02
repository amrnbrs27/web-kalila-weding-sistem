<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import packageService from '../../services/packageService';

const props = defineProps({
  openCreateModalOnMount: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['navigate']);

// State Utama
const allPackages = ref([]);
const loading = ref(false);
const error = ref('');
const notification = ref(null);

// Filter & Sort
const selectedCategory = ref('semua'); // 'semua' | 'dekor' | 'catering' | 'wedding'
const selectedCateringType = ref('prasmanan'); // Sub-kategori khusus catering: 'prasmanan' | 'stall' | 'nasi_box'
const statusFilter = ref('all'); // 'all' | 'true' | 'false'
const searchQuery = ref('');
const sortBy = ref('terbaru'); // 'terbaru' | 'harga_asc' | 'harga_desc' | 'nama_asc'
const viewMode = ref('grid'); // 'grid' | 'table'

const resolveCateringType = (pkg) => {
  if (!pkg) return 'prasmanan';
  if (pkg.cateringType === 'stall' || pkg.cateringType === 'nasi_box' || pkg.cateringType === 'prasmanan') {
    return pkg.cateringType;
  }
  const lower = (pkg.name || '').toLowerCase();
  if (lower.includes('stall')) return 'stall';
  if (lower.includes('nasi box') || lower.includes('nasibox') || lower.includes('box')) return 'nasi_box';
  return 'prasmanan';
};

// Daftar paket terfilter sesuai tab kategori (dan sub-jenis khusus catering agar tidak bercampur)
const packages = computed(() => {
  if (selectedCategory.value === 'semua') {
    return allPackages.value;
  }
  if (selectedCategory.value === 'catering') {
    return allPackages.value.filter(
      (p) => p.category === 'catering' && resolveCateringType(p) === selectedCateringType.value
    );
  }
  return allPackages.value.filter((p) => p.category === selectedCategory.value);
});

// Modal Form Tambah/Edit
const isFormModalOpen = ref(false);
const isEditing = ref(false);
const editingId = ref(null);
const formSubmitting = ref(false);
const formError = ref('');

// Form Data Model
const formData = ref({
  category: 'dekor',
  cateringType: 'prasmanan', // 'prasmanan' | 'stall' | 'nasi_box'
  name: '',
  price: '',
  decorWidthMeter: 6, // Khusus Dekor: Panjang/Lebar Dekor (Meter -> decorWidthCm)
  inclusionsText: '', // Deskripsi / Daftar Menu (Isi paket) ditulis per baris
  isActive: true,
});

const formatCateringType = (type) => {
  if (type === 'stall') return 'Stall';
  if (type === 'nasi_box') return 'Nasi Box';
  return 'Prasmanan';
};

// Metadata Sederhana per Kategori (dan per sub-jenis Catering: Prasmanan, Stall, Nasi Box)
const categoryMeta = computed(() => {
  const cat = formData.value.category;
  if (cat === 'catering') {
    const sub = formData.value.cateringType || 'prasmanan';
    if (sub === 'stall') {
      return {
        nameLabel: 'Nama Paket Stall',
        namePlaceholder: 'Contoh: Stall Siomay Bandung / Zuppa Soup',
        priceLabel: 'Harga Paket Stall per Porsi (Rp)',
        pricePlaceholder: 'Contoh: 18000',
        priceHelperSuffix: '/ porsi',
        contentLabel: 'Deskripsi / Isi Menu Stall',
        contentPlaceholder: `Contoh:\nSiomay Ikan Tenggiri Asli\nTahu Putih & Pare\nKentang & Telur Rebus\nBumbu Kacang Spesial + Kecap & Jeruk Limau\nLengkap dengan pramusaji stall & peralatan saji`,
      };
    }
    if (sub === 'nasi_box') {
      return {
        nameLabel: 'Nama Paket Nasi Box',
        namePlaceholder: 'Contoh: Nasi Box Ayam Bakar Madu',
        priceLabel: 'Harga Paket per Box (Rp)',
        pricePlaceholder: 'Contoh: 28000',
        priceHelperSuffix: '/ box',
        contentLabel: 'Deskripsi / Daftar Isi Nasi Box',
        contentPlaceholder: `Contoh:\nNasi Putih Pandan Wangi\nAyam Bakar Madu / Empal Gentong\nSambal Goreng Kentang Ati\nTumis Buncis Wortel\nKerupuk Udang, Pisang & Air Mineral Gelas`,
      };
    }
    return {
      nameLabel: 'Nama Paket Prasmanan',
      namePlaceholder: 'Contoh: Paket Prasmanan Gold',
      priceLabel: 'Harga Paket Prasmanan per Porsi (Rp)',
      pricePlaceholder: 'Contoh: 35000',
      priceHelperSuffix: '/ porsi',
      contentLabel: 'Deskripsi / Daftar Menu Prasmanan (Isi Paketnya)',
      contentPlaceholder: `Contoh:\nNasi Putih & Nasi Goreng Spesial\nRendang Daging Sapi\nAyam Bakar Madu\nSup Kimlo Segar\nCapcay Seafood\nBuah Potong, Puding & Air Mineral`,
    };
  }
  if (cat === 'wedding') {
    return {
      nameLabel: 'Nama Paket',
      namePlaceholder: 'Contoh: Grand Diamond Wedding',
      priceLabel: 'Harga Paket (Rp)',
      pricePlaceholder: 'Contoh: 45000000',
      priceHelperSuffix: '',
      contentLabel: 'Deskripsi / Daftar Menu',
      contentPlaceholder: `Contoh:\nDekorasi Pelaminan 10 Meter\nCatering Prasmanan 500 Porsi\nRias & Busana Pengantin\nDokumentasi Foto & Video\nTim Wedding Organizer & MC`,
    };
  }
  return {
    nameLabel: 'Nama Paket',
    namePlaceholder: 'Contoh: Dahlia Wedding',
    priceLabel: 'Harga Paket (Rp)',
    pricePlaceholder: 'Contoh: 5500000',
    priceHelperSuffix: '',
    contentLabel: 'Deskripsi / Daftar Menu (Isi Paketnya)',
    contentPlaceholder: `Contoh:\nBackdrop Pelaminan Bunga Segar\nStanding Flowers 4 Titik\nMini Garden & Karpet Jalan\nLighting Sorot Warm White\nKursi Pengantin & Meja Akad`,
  };
});

// Simpan field opsional lama agar tidak hilang saat edit
const preservedOptionalFields = ref({});

// Upload & Ganti Foto Sampul
const coverFileInputRef = ref(null);
const coverFile = ref(null);
const coverPreviewUrl = ref('');
const existingCoverImageId = ref(null);

const triggerCoverFileInput = () => {
  if (coverFileInputRef.value) {
    coverFileInputRef.value.click();
  }
};

const handleCoverFileChange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  if (file.size > 10 * 1024 * 1024) {
    formError.value = 'Ukuran file foto terlalu besar (maksimal 10MB)';
    return;
  }

  coverFile.value = file;
  coverPreviewUrl.value = URL.createObjectURL(file);
  formError.value = '';
};

const removeSelectedCover = () => {
  coverFile.value = null;
  if (isEditing.value && existingCoverImageId.value) {
    const pkg = allPackages.value.find((p) => p._id === editingId.value);
    coverPreviewUrl.value = pkg?.images && pkg.images.length > 0 ? pkg.images[0].url : '';
  } else {
    coverPreviewUrl.value = '';
  }
  if (coverFileInputRef.value) {
    coverFileInputRef.value.value = '';
  }
};

// Modal Galeri Foto
const isGalleryModalOpen = ref(false);
const selectedPackageForGallery = ref(null);
const uploadingImages = ref(false);
const galleryError = ref('');
const fileInputRef = ref(null);

// Modal Konfirmasi Hapus
const isDeleteModalOpen = ref(false);
const packageToDelete = ref(null);
const deleting = ref(false);

// Tampilkan Toast Notifikasi
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 4000);
};

// Ambil Data Paket dari Backend
const fetchPackages = async () => {
  loading.value = true;
  error.value = '';
  try {
    const params = {
      isActive: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      q: searchQuery.value.trim() || undefined,
      sort: sortBy.value,
      limit: 100,
    };
    const res = await packageService.getPackages(params);
    if (res.success && res.data?.items) {
      allPackages.value = res.data.items;
    } else {
      allPackages.value = [];
    }
  } catch (err) {
    console.error('Gagal memuat paket:', err);
    error.value = err.response?.data?.message || 'Gagal tersambung ke backend API.';
  } finally {
    loading.value = false;
  }
};

// Hitung Statistik Paket (Selalu dari semua kategori + breakdown 3 sub-jenis Catering)
const stats = computed(() => {
  const all = allPackages.value;
  const cateringAll = all.filter((p) => p.category === 'catering');
  return {
    total: all.length,
    dekor: all.filter((p) => p.category === 'dekor').length,
    catering: cateringAll.length,
    cateringPrasmanan: cateringAll.filter((p) => resolveCateringType(p) === 'prasmanan').length,
    cateringStall: cateringAll.filter((p) => resolveCateringType(p) === 'stall').length,
    cateringNasiBox: cateringAll.filter((p) => resolveCateringType(p) === 'nasi_box').length,
    wedding: all.filter((p) => p.category === 'wedding').length,
    active: all.filter((p) => p.isActive).length,
  };
});

// Format Angka ke Rupiah
const formatRupiah = (val) => {
  if (!val && val !== 0) return 'Rp 0';
  return 'Rp ' + Number(val).toLocaleString('id-ID');
};

// Format Lebar Kanvas Dekor
const formatDecorWidth = (decorWidthCm) => {
  if (!decorWidthCm) return '-';
  const meter = decorWidthCm / 100;
  return `${meter} Meter (${decorWidthCm} cm)`;
};

// Buka Modal Tambah Paket (mendukung preset category & sub-jenis catering: prasmanan | stall | nasi_box)
const openCreateModal = (presetCategory = null, presetCateringType = null) => {
  isEditing.value = false;
  editingId.value = null;
  formError.value = '';
  const initialCategory =
    typeof presetCategory === 'string' && presetCategory
      ? presetCategory
      : (selectedCategory.value !== 'semua' ? selectedCategory.value : 'dekor');

  const initialCateringType =
    typeof presetCateringType === 'string' && presetCateringType
      ? presetCateringType
      : (initialCategory === 'catering' ? selectedCateringType.value : 'prasmanan');

  preservedOptionalFields.value = {};
  formData.value = {
    category: initialCategory,
    cateringType: initialCateringType,
    name: '',
    price: '',
    decorWidthMeter: 6,
    inclusionsText: '',
    isActive: true,
  };
  coverFile.value = null;
  coverPreviewUrl.value = '';
  existingCoverImageId.value = null;
  if (coverFileInputRef.value) {
    coverFileInputRef.value.value = '';
  }
  isFormModalOpen.value = true;
};

// Buka Modal Edit Paket
const openEditModal = (pkg) => {
  isEditing.value = true;
  editingId.value = pkg._id;
  formError.value = '';

  const incList = Array.isArray(pkg.inclusions) ? pkg.inclusions : [];
  const desc = (pkg.description || '').trim();
  const incJoined = incList.join('\n').trim();

  // Gabungkan deskripsi dan daftar isi secara rapi tanpa duplikasi
  let combinedText = '';
  if (desc && incJoined) {
    combinedText = desc === incJoined ? incJoined : `${desc}\n${incJoined}`;
  } else {
    combinedText = incJoined || desc;
  }

  preservedOptionalFields.value = {
    tagline: pkg.tagline || '',
    badge: pkg.badge || '',
    floralComposition: pkg.floralComposition || '',
    lightingAmbiance: pkg.lightingAmbiance || '',
    servingTypeOrCapacity: pkg.servingTypeOrCapacity || '',
  };

  formData.value = {
    category: pkg.category,
    cateringType: resolveCateringType(pkg),
    name: pkg.name,
    price: pkg.price,
    decorWidthMeter: pkg.decorWidthCm ? pkg.decorWidthCm / 100 : 6,
    inclusionsText: combinedText,
    isActive: pkg.isActive !== undefined ? pkg.isActive : true,
  };

  coverFile.value = null;
  existingCoverImageId.value = (pkg.images && pkg.images.length > 0) ? pkg.images[0]._id : null;
  coverPreviewUrl.value = (pkg.images && pkg.images.length > 0) ? pkg.images[0].url : '';
  if (coverFileInputRef.value) {
    coverFileInputRef.value.value = '';
  }
  isFormModalOpen.value = true;
};

// Submit Form (Tambah / Edit Paket & Foto Sampul)
const submitPackageForm = async () => {
  formError.value = '';

  // Validasi Sederhana
  if (!formData.value.name.trim()) {
    formError.value = 'Nama paket wajib diisi';
    return;
  }
  if (!formData.value.price || Number(formData.value.price) <= 0) {
    formError.value = 'Harga paket harus berupa angka lebih dari 0';
    return;
  }
  if (formData.value.category === 'dekor') {
    if (!formData.value.decorWidthMeter || Number(formData.value.decorWidthMeter) <= 0) {
      formError.value = 'Panjang dekor wajib diisi untuk kategori dekor';
      return;
    }
  }

  formSubmitting.value = true;
  try {
    const rawText = (formData.value.inclusionsText || '').trim();
    const parsedInclusions = rawText
      ? rawText
          .split('\n')
          .map((line) => line.replace(/^[•\-\*✓\d+\.]\s*/, '').trim())
          .filter((line) => line.length > 0)
      : [];

    const payload = {
      name: formData.value.name.trim(),
      category: formData.value.category,
      price: Math.round(Number(formData.value.price)),
      description: rawText,
      inclusions: parsedInclusions,
      isActive: Boolean(formData.value.isActive),
      ...(isEditing.value ? preservedOptionalFields.value : {}),
    };

    // Khusus kategori dekor sertakan decorWidthCm
    if (formData.value.category === 'dekor') {
      payload.decorWidthCm = Math.round(Number(formData.value.decorWidthMeter) * 100);
      payload.cateringType = '';
    } else if (formData.value.category === 'catering') {
      payload.cateringType = formData.value.cateringType || 'prasmanan';
    } else {
      payload.cateringType = '';
    }

    let savedPkgId = editingId.value;

    if (isEditing.value) {
      const res = await packageService.updatePackage(editingId.value, payload);
      savedPkgId = res?.data?.package?._id || editingId.value;
      showToast(`Paket "${payload.name}" berhasil diperbarui!`, 'success');
    } else {
      const res = await packageService.createPackage(payload);
      savedPkgId = res?.data?.package?._id;
      showToast(`Paket "${payload.name}" berhasil dibuat!`, 'success');
    }

    // Unggah / Ganti Foto Sampul jika ada file baru yang dipilih
    if (coverFile.value && savedPkgId) {
      try {
        if (isEditing.value && existingCoverImageId.value) {
          try {
            await packageService.deleteImage(savedPkgId, existingCoverImageId.value);
          } catch (delErr) {
            console.warn('Gagal menghapus sampul lama:', delErr?.message);
          }
        }
        await packageService.uploadImages(savedPkgId, [coverFile.value]);
      } catch (imgErr) {
        console.error('Gagal mengunggah foto sampul:', imgErr);
        showToast('Paket tersimpan, namun foto sampul gagal diunggah: ' + (imgErr.response?.data?.message || imgErr.message), 'warning');
      }
    }

    isFormModalOpen.value = false;
    if (payload.category === 'catering' && payload.cateringType) {
      selectedCateringType.value = payload.cateringType;
    }
    await fetchPackages();
  } catch (err) {
    console.error('Submit form error:', err);
    formError.value = err.response?.data?.message || err.message || 'Gagal menyimpan paket.';
  } finally {
    formSubmitting.value = false;
  }
};

// Toggle Status Aktif/Nonaktif
const toggleStatus = async (pkg) => {
  const newStatus = !pkg.isActive;
  try {
    await packageService.updateStatus(pkg._id, newStatus);
    pkg.isActive = newStatus;
    showToast(`Status paket diubah menjadi ${newStatus ? 'Aktif' : 'Nonaktif'}.`);
  } catch (err) {
    console.error('Gagal mengubah status:', err);
    showToast(err.response?.data?.message || 'Gagal mengubah status paket', 'error');
  }
};

// Konfirmasi Hapus Paket
const promptDeletePackage = (pkg) => {
  packageToDelete.value = pkg;
  isDeleteModalOpen.value = true;
};

const confirmDeletePackage = async () => {
  if (!packageToDelete.value) return;
  deleting.value = true;
  try {
    await packageService.deletePackage(packageToDelete.value._id);
    showToast(`Paket "${packageToDelete.value.name}" berhasil dihapus.`);
    isDeleteModalOpen.value = false;
    packageToDelete.value = null;
    await fetchPackages();
  } catch (err) {
    console.error('Gagal menghapus paket:', err);
    showToast(err.response?.data?.message || 'Gagal menghapus paket.', 'error');
  } finally {
    deleting.value = false;
  }
};

// Kelola Galeri Foto
const openGalleryModal = (pkg) => {
  selectedPackageForGallery.value = pkg;
  galleryError.value = '';
  isGalleryModalOpen.value = true;
};

const triggerFileInput = () => {
  if (fileInputRef.value) {
    fileInputRef.value.click();
  }
};

const handleFileUpload = async (event) => {
  const files = Array.from(event.target.files || []);
  if (!files.length || !selectedPackageForGallery.value) return;

  if (files.length > 5) {
    galleryError.value = 'Maksimal 5 foto per unggahan.';
    return;
  }

  uploadingImages.value = true;
  galleryError.value = '';
  try {
    const res = await packageService.uploadImages(selectedPackageForGallery.value._id, files);
    if (res.success && res.data?.package) {
      selectedPackageForGallery.value.images = res.data.package.images;
      // Perbarui juga di list paket
      const target = allPackages.value.find((p) => p._id === selectedPackageForGallery.value._id);
      if (target) target.images = res.data.package.images;
      showToast('Foto berhasil diunggah ke paket!');
    }
  } catch (err) {
    console.error('Gagal upload gambar:', err);
    galleryError.value = err.response?.data?.message || 'Gagal mengunggah foto.';
  } finally {
    uploadingImages.value = false;
    if (event.target) event.target.value = '';
  }
};

const deleteImage = async (imageId) => {
  if (!selectedPackageForGallery.value) return;
  try {
    const res = await packageService.deleteImage(selectedPackageForGallery.value._id, imageId);
    if (res.success && res.data?.package) {
      selectedPackageForGallery.value.images = res.data.package.images;
      const target = allPackages.value.find((p) => p._id === selectedPackageForGallery.value._id);
      if (target) target.images = res.data.package.images;
      showToast('Foto berhasil dihapus.');
    }
  } catch (err) {
    console.error('Gagal menghapus gambar:', err);
    galleryError.value = err.response?.data?.message || 'Gagal menghapus foto.';
  }
};

// Watch Filter & Search (selectedCategory tidak perlu fetch ulang karena filter lokal dari allPackages)
watch([statusFilter, sortBy], () => {
  fetchPackages();
});

let searchTimeout = null;
watch(searchQuery, () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    fetchPackages();
  }, 400);
});

onMounted(() => {
  fetchPackages();
  if (props.openCreateModalOnMount) {
    openCreateModal();
  }
});
</script>

<template>
  <div class="kelola-paket-view">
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
        <span class="eyebrow">KATALOG & LAYANAN</span>
        <h2>Kelola <span>Paket</span></h2>
        <p>Atur paket Dekorasi, Catering, dan Wedding lengkap dengan harga, rincian, dan batas kanvas Self Design.</p>
      </div>

      <div class="header-actions">
        <button class="btn-primary" @click="openCreateModal()">
          <span class="btn-icon">+</span>
          {{
            selectedCategory === 'catering'
              ? `Tambah Paket ${formatCateringType(selectedCateringType)}`
              : selectedCategory === 'dekor'
                ? 'Tambah Paket Dekor'
                : selectedCategory === 'wedding'
                  ? 'Tambah Paket Wedding'
                  : 'Tambah Paket Baru'
          }}
        </button>
      </div>
    </div>

    <!-- STATS SUMMARY CARDS -->
    <div class="stats-overview">
      <div class="stat-pill" :class="{ active: selectedCategory === 'semua' }" @click="selectedCategory = 'semua'">
        <div class="pill-icon gold">▦</div>
        <div class="pill-info">
          <span class="pill-label">Total Paket</span>
          <strong class="pill-value">{{ stats.total }}</strong>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedCategory === 'dekor' }" @click="selectedCategory = 'dekor'">
        <div class="pill-icon amber">◇</div>
        <div class="pill-info">
          <span class="pill-label">Paket Dekor (Self Design)</span>
          <strong class="pill-value">{{ stats.dekor }}</strong>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedCategory === 'catering' }" @click="selectedCategory = 'catering'">
        <div class="pill-icon green">◈</div>
        <div class="pill-info">
          <span class="pill-label">Paket Catering</span>
          <strong class="pill-value">{{ stats.catering }}</strong>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedCategory === 'wedding' }" @click="selectedCategory = 'wedding'">
        <div class="pill-icon purple">✧</div>
        <div class="pill-info">
          <span class="pill-label">Paket Wedding All-in</span>
          <strong class="pill-value">{{ stats.wedding }}</strong>
        </div>
      </div>
    </div>

    <!-- TOOLBAR: FILTER, SEARCH, VIEW MODE -->
    <div class="toolbar-panel">
      <!-- CATEGORY TABS -->
      <div class="category-tabs">
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'semua' }"
          @click="selectedCategory = 'semua'"
        >
          Semua ({{ stats.total }})
        </button>
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'dekor' }"
          @click="selectedCategory = 'dekor'"
        >
          🌸 Dekor ({{ stats.dekor }})
        </button>
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'catering' }"
          @click="selectedCategory = 'catering'"
        >
          🍽️ Catering ({{ stats.catering }})
        </button>
        <button
          class="tab-btn"
          :class="{ active: selectedCategory === 'wedding' }"
          @click="selectedCategory = 'wedding'"
        >
          💍 Wedding ({{ stats.wedding }})
        </button>
      </div>

      <!-- SEARCH & CONTROLS -->
      <div class="filter-controls">
        <!-- SEARCH BOX -->
        <div class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari nama paket..."
          />
          <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">×</button>
        </div>

        <!-- STATUS FILTER -->
        <select v-model="statusFilter" class="select-dropdown">
          <option value="all">Semua Status</option>
          <option value="true">Hanya Aktif</option>
          <option value="false">Hanya Nonaktif</option>
        </select>

        <!-- SORT -->
        <select v-model="sortBy" class="select-dropdown">
          <option value="terbaru">Terbaru</option>
          <option value="harga_asc">Harga Terendah</option>
          <option value="harga_desc">Harga Tertinggi</option>
        </select>

        <!-- VIEW TOGGLE -->
        <div class="view-toggle">
          <button
            class="view-btn"
            :class="{ active: viewMode === 'grid' }"
            title="Grid View"
            @click="viewMode = 'grid'"
          >
            ▦
          </button>
          <button
            class="view-btn"
            :class="{ active: viewMode === 'table' }"
            title="Table View"
            @click="viewMode = 'table'"
          >
            ▤
          </button>
        </div>
      </div>
    </div>

    <!-- SUB-MENU KHUSUS CATERING (3 ANAK TERPISAH: PRASMANAN, STALL, NASI BOX) -->
    <div v-if="selectedCategory === 'catering'" class="catering-children-panel">
      <div class="catering-children-header">
        <div>
          <strong>🍽️ Kategori Anak Paket Catering</strong>
          <small>Kelola paket Prasmanan, Stall, dan Nasi Box secara terpisah agar tidak bercampur.</small>
        </div>
      </div>

      <div class="catering-children-tabs">
        <div
          class="catering-child-card"
          :class="{ active: selectedCateringType === 'prasmanan' }"
          @click="selectedCateringType = 'prasmanan'"
        >
          <div class="child-card-left">
            <span class="child-icon">🍱</span>
            <div>
              <strong>Paket Prasmanan</strong>
              <small>{{ stats.cateringPrasmanan }} Paket Tersedia</small>
            </div>
          </div>
          <button
            type="button"
            class="btn-child-add"
            title="Tambah Paket Prasmanan"
            @click.stop="openCreateModal('catering', 'prasmanan')"
          >
            + Tambah
          </button>
        </div>

        <div
          class="catering-child-card"
          :class="{ active: selectedCateringType === 'stall' }"
          @click="selectedCateringType = 'stall'"
        >
          <div class="child-card-left">
            <span class="child-icon">🍲</span>
            <div>
              <strong>Paket Stall / Pondok</strong>
              <small>{{ stats.cateringStall }} Paket Tersedia</small>
            </div>
          </div>
          <button
            type="button"
            class="btn-child-add"
            title="Tambah Paket Stall"
            @click.stop="openCreateModal('catering', 'stall')"
          >
            + Tambah
          </button>
        </div>

        <div
          class="catering-child-card"
          :class="{ active: selectedCateringType === 'nasi_box' }"
          @click="selectedCateringType = 'nasi_box'"
        >
          <div class="child-card-left">
            <span class="child-icon">📦</span>
            <div>
              <strong>Paket Nasi Box</strong>
              <small>{{ stats.cateringNasiBox }} Paket Tersedia</small>
            </div>
          </div>
          <button
            type="button"
            class="btn-child-add"
            title="Tambah Paket Nasi Box"
            @click.stop="openCreateModal('catering', 'nasi_box')"
          >
            + Tambah
          </button>
        </div>
      </div>
    </div>

    <!-- ERROR STATE -->
    <div v-if="error" class="error-banner">
      <span>⚠</span>
      <p>{{ error }}</p>
      <button class="btn-retry" @click="fetchPackages">Coba Lagi</button>
    </div>

    <!-- LOADING STATE -->
    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>Memuat data paket...</p>
    </div>

    <!-- EMPTY STATE -->
    <div v-else-if="!packages.length" class="empty-state">
      <div class="empty-icon">◇</div>
      <h3>
        {{
          selectedCategory === 'catering'
            ? `Belum Ada Paket ${formatCateringType(selectedCateringType)}`
            : 'Tidak Ada Paket Ditemukan'
        }}
      </h3>
      <p v-if="searchQuery || selectedCategory !== 'semua' || statusFilter !== 'all'">
        {{
          selectedCategory === 'catering'
            ? `Belum ada paket catering tipe ${formatCateringType(selectedCateringType)} yang sesuai filter.`
            : 'Tidak ada paket yang sesuai dengan filter pencarian.'
        }}
      </p>
      <p v-else>Belum ada paket yang terdaftar di sistem.</p>
      <button class="btn-primary" @click="openCreateModal()">
        + {{
          selectedCategory === 'catering'
            ? `Buat Paket ${formatCateringType(selectedCateringType)}`
            : 'Buat Paket Sekarang'
        }}
      </button>
    </div>

    <!-- DATA DISPLAY: GRID VIEW -->
    <div v-else-if="viewMode === 'grid'" class="packages-grid">
      <article
        v-for="pkg in packages"
        :key="pkg._id"
        class="package-card"
        :class="{ inactive: !pkg.isActive }"
      >
        <!-- CARD IMAGE & BADGES -->
        <div class="card-media">
          <img
            v-if="pkg.images && pkg.images.length"
            :src="pkg.images[0].url"
            :alt="pkg.name"
            class="card-img"
          />
          <div v-else class="card-img-placeholder">
            <span>{{ pkg.category === 'dekor' ? '🌸' : pkg.category === 'catering' ? '🍽️' : '💍' }}</span>
          </div>

          <!-- CATEGORY BADGE -->
          <span class="category-badge" :class="pkg.category">
            {{
              pkg.category === 'dekor'
                ? 'DEKOR'
                : pkg.category === 'catering'
                  ? `CATERING • ${formatCateringType(resolveCateringType(pkg)).toUpperCase()}`
                  : 'WEDDING'
            }}
          </span>

          <!-- STATUS BADGE -->
          <span class="status-pill-badge" :class="{ active: pkg.isActive }">
            {{ pkg.isActive ? 'Aktif' : 'Nonaktif' }}
          </span>

          <!-- PHOTO COUNTER BUTTON -->
          <button class="photo-badge-btn" @click="openGalleryModal(pkg)">
            📷 {{ pkg.images ? pkg.images.length : 0 }} Foto
          </button>
        </div>

        <!-- CARD BODY -->
        <div class="card-body">
          <div class="card-header-info">
            <h3 class="card-title">{{ pkg.name }}</h3>
            <div class="card-price">{{ formatRupiah(pkg.price) }}</div>
          </div>

          <!-- SPESIFIKASI CARD BERDASARKAN KATEGORI -->
          <div v-if="pkg.category === 'dekor'" class="decor-spec-box">
            <div class="spec-icon">📐</div>
            <div class="spec-text">
              <strong>Lebar Kanvas: {{ formatDecorWidth(pkg.decorWidthCm) }}</strong>
              <small>Pembatas kanvas fitur Self Design pelanggan</small>
            </div>
          </div>

                <div v-else-if="pkg.category === 'catering'" class="decor-spec-box catering">
            <div class="spec-icon">{{ resolveCateringType(pkg) === 'stall' ? '🍲' : resolveCateringType(pkg) === 'nasi_box' ? '📦' : '🍱' }}</div>
            <div class="spec-text">
              <strong>{{ formatCateringType(resolveCateringType(pkg)) }}</strong>
              <small>{{ formatRupiah(pkg.price) }} {{ resolveCateringType(pkg) === 'nasi_box' ? '/ box' : '/ porsi' }}</small>
            </div>
          </div>

          <div v-else-if="pkg.category === 'wedding'" class="decor-spec-box wedding">
            <div class="spec-icon">🏛️</div>
            <div class="spec-text">
              <strong>{{ pkg.servingTypeOrCapacity || 'All-in Venue' }}</strong>
              <small>{{ pkg.floralComposition || 'Dekor + Catering + MUA + WO + Foto' }}</small>
            </div>
          </div>

          <p class="card-desc">{{ pkg.description || 'Tidak ada deskripsi paket.' }}</p>

          <!-- INCLUSIONS / ISI PAKET -->
          <div class="card-inclusions">
            <span class="inclusions-label">RINCIAN ISI PAKET:</span>
            <ul v-if="pkg.inclusions && pkg.inclusions.length" class="inclusions-list">
              <li v-for="(item, idx) in pkg.inclusions.slice(0, 3)" :key="idx">
                ✓ {{ item }}
              </li>
              <li v-if="pkg.inclusions.length > 3" class="more-items">
                + {{ pkg.inclusions.length - 3 }} fasilitas lainnya...
              </li>
            </ul>
            <span v-else class="empty-inclusions">Belum ada rincian item.</span>
          </div>
        </div>

        <!-- CARD FOOTER ACTIONS -->
        <div class="card-footer">
          <div class="status-toggle-wrap">
            <label class="toggle-switch">
              <input
                type="checkbox"
                :checked="pkg.isActive"
                @change="toggleStatus(pkg)"
              />
              <span class="toggle-slider"></span>
            </label>
            <span class="toggle-label">{{ pkg.isActive ? 'Aktif' : 'Nonaktif' }}</span>
          </div>

          <div class="action-buttons">
            <a
              :href="`/paket/${pkg.slug || pkg._id}`"
              target="_blank"
              class="btn-action preview"
              title="Lihat Tampilan di Web Client"
            >
              👁️ Lihat
            </a>
            <button class="btn-action edit" title="Edit Paket" @click="openEditModal(pkg)">
              ✏️ Edit
            </button>
            <button class="btn-action gallery" title="Kelola Galeri Foto" @click="openGalleryModal(pkg)">
              📸 Galeri
            </button>
            <button class="btn-action delete" title="Hapus Paket" @click="promptDeletePackage(pkg)">
              🗑️
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- DATA DISPLAY: TABLE VIEW -->
    <div v-else class="panel table-panel">
      <div class="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Foto</th>
              <th>Nama Paket</th>
              <th>Kategori</th>
              <th>Harga</th>
              <th>Spesifikasi / Kapasitas</th>
              <th>Isi Paket</th>
              <th>Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pkg in packages" :key="pkg._id">
              <td>
                <div class="table-thumb-wrap">
                  <img
                    v-if="pkg.images && pkg.images.length"
                    :src="pkg.images[0].url"
                    :alt="pkg.name"
                    class="table-thumb"
                  />
                  <div v-else class="table-thumb-placeholder">
                    {{ pkg.category === 'dekor' ? '🌸' : pkg.category === 'catering' ? '🍽️' : '💍' }}
                  </div>
                </div>
              </td>
              <td>
                <div class="table-name-wrap">
                  <strong>{{ pkg.name }}</strong>
                  <small>{{ pkg.slug }}</small>
                </div>
              </td>
              <td>
                <span class="category-badge table" :class="pkg.category">
                  {{ pkg.category.toUpperCase() }}
                </span>
              </td>
              <td>
                <span class="table-price">{{ formatRupiah(pkg.price) }}</span>
              </td>
              <td>
                <span v-if="pkg.category === 'dekor'" class="decor-width-tag">
                  📐 {{ formatDecorWidth(pkg.decorWidthCm) }}
                </span>
                <span v-else-if="pkg.category === 'catering'" class="decor-width-tag catering">
                  {{ resolveCateringType(pkg) === 'stall' ? '🍲' : resolveCateringType(pkg) === 'nasi_box' ? '📦' : '🍱' }} {{ formatCateringType(resolveCateringType(pkg)) }}
                </span>
                <span v-else-if="pkg.category === 'wedding'" class="decor-width-tag wedding">
                  🏛️ {{ pkg.servingTypeOrCapacity || 'All-in Venue' }}
                </span>
                <span v-else class="text-muted">-</span>
              </td>
              <td>
                <span class="inclusions-count">
                  {{ pkg.inclusions ? pkg.inclusions.length : 0 }} Item
                </span>
              </td>
              <td>
                <button
                  class="table-status-btn"
                  :class="{ active: pkg.isActive }"
                  @click="toggleStatus(pkg)"
                >
                  {{ pkg.isActive ? 'Aktif' : 'Nonaktif' }}
                </button>
              </td>
              <td class="text-right">
                <div class="table-actions">
                  <a :href="`/paket/${pkg.slug || pkg._id}`" target="_blank" class="btn-action preview small" title="Lihat di Web Client">Lihat</a>
                  <button class="btn-action edit small" @click="openEditModal(pkg)">Edit</button>
                  <button class="btn-action gallery small" @click="openGalleryModal(pkg)">Foto</button>
                  <button class="btn-action delete small" @click="promptDeletePackage(pkg)">Hapus</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ==================== MODAL TAMBAH / EDIT PAKET ==================== -->
    <div v-if="isFormModalOpen" class="modal-backdrop" @click.self="isFormModalOpen = false">
      <div class="modal-box modal-lg">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">{{ isEditing ? 'EDIT DATA' : 'TAMBAH BARU' }}</span>
            <h3 class="modal-title">{{ isEditing ? 'Edit Paket Layanan' : 'Buat Paket Layanan Baru' }}</h3>
          </div>
          <button class="modal-close" @click="isFormModalOpen = false">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="submitPackageForm">
          <div v-if="formError" class="form-error-banner">
            <span>⚠</span> {{ formError }}
          </div>

          <!-- KATEGORI SELECTOR -->
          <div class="form-group">
            <label class="form-label">Pilih Kategori Paket <span class="req">*</span></label>
            <div class="category-radio-group">
              <label
                class="category-radio-card"
                :class="{ selected: formData.category === 'dekor' }"
              >
                <input
                  v-model="formData.category"
                  type="radio"
                  value="dekor"
                  class="sr-only"
                />
                <span class="radio-icon">🌸</span>
                <div class="radio-desc">
                  <strong>Dekorasi</strong>
                </div>
              </label>

              <label
                class="category-radio-card"
                :class="{ selected: formData.category === 'catering' }"
              >
                <input
                  v-model="formData.category"
                  type="radio"
                  value="catering"
                  class="sr-only"
                />
                <span class="radio-icon">🍽️</span>
                <div class="radio-desc">
                  <strong>Catering</strong>
                </div>
              </label>

              <label
                class="category-radio-card"
                :class="{ selected: formData.category === 'wedding' }"
              >
                <input
                  v-model="formData.category"
                  type="radio"
                  value="wedding"
                  class="sr-only"
                />
                <span class="radio-icon">💍</span>
                <div class="radio-desc">
                  <strong>Wedding</strong>
                </div>
              </label>
            </div>
          </div>

          <!-- PILIHAN JENIS CATERING (KHUSUS KATEGORI CATERING) -->
          <div v-if="formData.category === 'catering'" class="form-group">
            <label class="form-label">Jenis Catering <span class="req">*</span></label>
            <div class="category-radio-group">
              <label
                class="category-radio-card"
                :class="{ selected: formData.cateringType === 'prasmanan' }"
              >
                <input
                  v-model="formData.cateringType"
                  type="radio"
                  value="prasmanan"
                  class="sr-only"
                />
                <span class="radio-icon">🍱</span>
                <div class="radio-desc">
                  <strong>Prasmanan</strong>
                </div>
              </label>

              <label
                class="category-radio-card"
                :class="{ selected: formData.cateringType === 'stall' }"
              >
                <input
                  v-model="formData.cateringType"
                  type="radio"
                  value="stall"
                  class="sr-only"
                />
                <span class="radio-icon">🍲</span>
                <div class="radio-desc">
                  <strong>Stall</strong>
                </div>
              </label>

              <label
                class="category-radio-card"
                :class="{ selected: formData.cateringType === 'nasi_box' }"
              >
                <input
                  v-model="formData.cateringType"
                  type="radio"
                  value="nasi_box"
                  class="sr-only"
                />
                <span class="radio-icon">📦</span>
                <div class="radio-desc">
                  <strong>Nasi Box</strong>
                </div>
              </label>
            </div>
          </div>

          <!-- 1. GAMBAR SAMPUL -->
          <div class="form-group">
            <label class="form-label">
              Gambar Sampul
              <span v-if="isEditing && existingCoverImageId" class="cover-status-badge">✓ Sampul Terpasang</span>
            </label>

            <div class="cover-uploader-box">
              <!-- Preview Foto Sampul -->
              <div v-if="coverPreviewUrl" class="cover-preview-card">
                <img :src="coverPreviewUrl" alt="Gambar Sampul" class="cover-image-preview" />
                <div class="cover-overlay-actions">
                  <button type="button" class="btn-cover-action change" @click="triggerCoverFileInput">
                    📷 {{ isEditing ? 'Ganti Gambar Sampul' : 'Pilih Gambar Lain' }}
                  </button>
                  <button v-if="coverFile" type="button" class="btn-cover-action cancel" @click="removeSelectedCover">
                    ✕ Batalkan
                  </button>
                </div>
                <div class="cover-badge-tag">
                  {{ coverFile ? (isEditing ? 'Gambar Baru (Siap Disimpan)' : 'Gambar Terpilih') : 'Gambar Saat Ini' }}
                </div>
              </div>

              <!-- Empty State Dropzone -->
              <div v-else class="cover-empty-dropzone" @click="triggerCoverFileInput">
                <div class="dropzone-camera-icon">📸</div>
                <div class="dropzone-text">
                  <strong>Upload Gambar Sampul</strong>
                  <span>Klik untuk memilih gambar (JPG, PNG, WEBP maks 10MB)</span>
                </div>
              </div>

              <input
                ref="coverFileInputRef"
                type="file"
                accept="image/png, image/jpeg, image/jpg, image/webp"
                class="sr-only"
                @change="handleCoverFileChange"
              />
            </div>
          </div>

          <!-- 2. NAMA PAKET -->
          <div class="form-group">
            <label class="form-label">{{ categoryMeta.nameLabel }} <span class="req">*</span></label>
            <input
              v-model="formData.name"
              type="text"
              class="form-control"
              :placeholder="categoryMeta.namePlaceholder"
              required
            />
          </div>

          <!-- 3. HARGA PAKET (PER PORSI UNTUK CATERING) -->
          <div class="form-group">
            <label class="form-label">{{ categoryMeta.priceLabel }} <span class="req">*</span></label>
            <div class="input-prefix-wrap">
              <span class="input-prefix">Rp</span>
              <input
                v-model="formData.price"
                type="number"
                min="0"
                step="1000"
                class="form-control with-prefix"
                :placeholder="categoryMeta.pricePlaceholder"
                required
              />
            </div>
            <small class="helper-text">
              {{ formatRupiah(formData.price) }} {{ categoryMeta.priceHelperSuffix }}
            </small>
          </div>

          <!-- 4. PANJANG DEKOR (KHUSUS KATEGORI DEKOR) -->
          <div v-if="formData.category === 'dekor'" class="form-group">
            <label class="form-label">Panjang Dekor (Meter) <span class="req">*</span></label>
            <div class="meter-input-row">
              <input
                v-model="formData.decorWidthMeter"
                type="number"
                min="1"
                max="50"
                step="0.5"
                class="form-control meter-input"
                placeholder="Contoh: 8"
                required
              />
              <span class="meter-unit">Meter</span>
              <span class="cm-equivalent">({{ Math.round(Number(formData.decorWidthMeter || 0) * 100) }} cm)</span>
            </div>
          </div>

          <!-- 5. DESKRIPSI / DAFTAR MENU (ISI PAKETNYA) -->
          <div class="form-group">
            <label class="form-label">{{ categoryMeta.contentLabel }}</label>
            <textarea
              v-model="formData.inclusionsText"
              rows="6"
              class="form-control inclusions-textarea"
              :placeholder="categoryMeta.contentPlaceholder"
            ></textarea>
            <small class="helper-text">
              Tulis manual per baris (tekan Enter untuk menambah baris isi paket/menu baru).
            </small>
          </div>

          <!-- STATUS AKTIF -->
          <div class="form-group">
            <label class="checkbox-label">
              <input v-model="formData.isActive" type="checkbox" />
              <span>Publikasikan paket ini (Status Aktif)</span>
            </label>
          </div>

          <!-- MODAL ACTIONS -->
          <div class="modal-footer">
            <button type="button" class="btn-cancel" @click="isFormModalOpen = false">
              Batal
            </button>
            <button type="submit" class="btn-primary" :disabled="formSubmitting">
              {{ formSubmitting ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Buat Paket' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL KELOLA GALERI FOTO ==================== -->
    <div v-if="isGalleryModalOpen" class="modal-backdrop" @click.self="isGalleryModalOpen = false">
      <div class="modal-box modal-lg">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">PENGELOLAAN GALERI FOTO</span>
            <h3 class="modal-title">Galeri Foto: {{ selectedPackageForGallery?.name }}</h3>
          </div>
          <button class="modal-close" @click="isGalleryModalOpen = false">✕</button>
        </div>

        <div class="modal-body">
          <div v-if="galleryError" class="form-error-banner">
            <span>⚠</span> {{ galleryError }}
          </div>

          <div class="gallery-info-bar">
            <span>Foto tersimpan: {{ selectedPackageForGallery?.images?.length || 0 }} / 10 foto</span>
            <small>Format: JPG, PNG, WEBP (maks. 5MB per foto)</small>
          </div>

          <!-- UPLOAD AREA -->
          <div class="upload-dropzone" @click="triggerFileInput">
            <input
              ref="fileInputRef"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              class="sr-only"
              @change="handleFileUpload"
            />
            <div class="upload-prompt">
              <span class="upload-icon">☁️</span>
              <strong>{{ uploadingImages ? 'Sedang Mengunggah Foto...' : 'Klik untuk Unggah Foto Baru' }}</strong>
              <small>Pilih 1 hingga 5 foto sekaligus untuk diunggah ke Cloudinary</small>
            </div>
          </div>

          <!-- DAFTAR FOTO TERUNGGAH -->
          <div class="gallery-grid-preview">
            <div
              v-for="(img, idx) in selectedPackageForGallery?.images || []"
              :key="img._id || idx"
              class="preview-card"
            >
              <img :src="img.url" :alt="'Foto ' + (idx + 1)" class="preview-img" />
              <div v-if="idx === 0" class="cover-badge">Sampul Utama</div>
              <button
                class="btn-delete-img"
                title="Hapus foto ini"
                @click="deleteImage(img._id)"
              >
                🗑️
              </button>
            </div>
          </div>
          <div v-if="!selectedPackageForGallery?.images?.length" class="empty-gallery">
            Belum ada foto yang diunggah untuk paket ini.
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-primary" @click="isGalleryModalOpen = false">
            Selesai
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL KONFIRMASI HAPUS ==================== -->
    <div v-if="isDeleteModalOpen" class="modal-backdrop" @click.self="isDeleteModalOpen = false">
      <div class="modal-box modal-sm">
        <div class="delete-icon-box">🗑️</div>
        <h3>Hapus Paket Ini?</h3>
        <p>
          Anda akan menghapus paket <strong>"{{ packageToDelete?.name }}"</strong>.
          Aksi ini tidak dapat dibatalkan dan seluruh gambar terkait di Cloudinary akan dihapus.
        </p>
        <div class="modal-footer-centered">
          <button class="btn-cancel" :disabled="deleting" @click="isDeleteModalOpen = false">
            Batal
          </button>
          <button class="btn-danger" :disabled="deleting" @click="confirmDeletePackage">
            {{ deleting ? 'Menghapus...' : 'Ya, Hapus Paket' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kelola-paket-view {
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
  white-space: nowrap;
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
.pill-icon.amber { background: linear-gradient(135deg, #f59e0b, #d97706); box-shadow: 0 4px 12px rgba(245, 158, 11, 0.25); }
.pill-icon.green { background: linear-gradient(135deg, #10b981, #34d399); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25); }
.pill-icon.purple { background: linear-gradient(135deg, #8b5cf6, #a78bfa); box-shadow: 0 4px 12px rgba(139, 92, 246, 0.25); }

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

/* ERROR / LOADING / EMPTY */
.error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  padding: 14px 18px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
}

.btn-retry {
  margin-left: auto;
  background: #ef4444;
  border: 0;
  color: white;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.loading-state,
.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
}

.spinner {
  width: 34px;
  height: 34px;
  border: 3px solid rgba(99, 102, 241, 0.2);
  border-top-color: #6366f1;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 14px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-icon {
  font-size: 38px;
  color: #6366f1;
  margin-bottom: 12px;
}

/* PACKAGES GRID */
.packages-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 18px;
}

.package-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: all 0.2s;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.package-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(24, 23, 43, 0.08);
}

.package-card.inactive {
  opacity: 0.65;
}

.card-media {
  position: relative;
  height: 180px;
  background: #f1f5f9;
  overflow: hidden;
}

.card-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card-img-placeholder {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 48px;
  background: linear-gradient(135deg, #f8fafc, #e2e8f0);
}

.category-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  font-size: 10px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 6px;
}

.category-badge.dekor { background: #fed7aa; color: #9a3412; }
.category-badge.catering { background: #bbf7d0; color: #166534; }
.category-badge.wedding { background: #e9d5ff; color: #6b21a8; }

.status-pill-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  font-size: 10px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 20px;
  background: #fee2e2;
  color: #b91c1c;
}

.status-pill-badge.active {
  background: #dcfce7;
  color: #15803d;
}

.photo-badge-btn {
  position: absolute;
  bottom: 10px;
  right: 10px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 20px;
  padding: 4px 10px;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: all 0.2s;
}

.photo-badge-btn:hover {
  background: #6366f1;
  color: #ffffff;
  border-color: #6366f1;
}

.card-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
}

.card-header-info {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.card-title {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  line-height: 1.3;
}

.card-price {
  font-weight: 800;
  color: #0f172a;
  font-size: 14px;
  white-space: nowrap;
}

/* DECOR SPEC BOX */
.decor-spec-box {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 8px;
  padding: 8px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.decor-spec-box.catering {
  background: #f0fdf4;
  border-color: #86efac;
}

.decor-spec-box.wedding {
  background: #faf5ff;
  border-color: #d8b4fe;
}

.spec-icon {
  font-size: 18px;
}

.spec-text strong {
  display: block;
  font-size: 12px;
  color: #0f172a;
}

.spec-text small {
  font-size: 10px;
  color: #64748b;
}

.card-desc {
  font-size: 12px;
  color: #64748b;
  margin: 0;
  line-height: 1.45;
}

.card-inclusions {
  border-top: 1px solid #f1f5f9;
  padding-top: 10px;
}

.inclusions-label {
  font-size: 10px;
  letter-spacing: 0.5px;
  color: #64748b;
  font-weight: 700;
  display: block;
  margin-bottom: 6px;
  text-transform: uppercase;
}

.inclusions-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.inclusions-list li {
  font-size: 11px;
  color: #334155;
}

.inclusions-list .more-items {
  color: #6366f1;
  font-weight: 600;
  margin-top: 2px;
}

.empty-inclusions {
  font-size: 11px;
  color: #94a3b8;
  font-style: italic;
}

/* CARD FOOTER */
.card-footer {
  padding: 12px 18px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.status-toggle-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 32px;
  height: 18px;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  inset: 0;
  background-color: #cbd5e1;
  border-radius: 20px;
  transition: .3s;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 12px;
  width: 12px;
  left: 3px;
  bottom: 3px;
  background-color: #fff;
  border-radius: 50%;
  transition: .3s;
}

input:checked + .toggle-slider {
  background-color: #10b981;
}

input:checked + .toggle-slider:before {
  transform: translateX(14px);
}

.toggle-label {
  font-size: 11px;
  color: #64748b;
}

.action-buttons {
  display: flex;
  gap: 6px;
}

.btn-action {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 6px;
  padding: 5px 9px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}

.btn-action.preview {
  color: #0284c7;
  border-color: #bae6fd;
  background: #f0f9ff;
}

.btn-action.preview:hover {
  background: #e0f2fe;
  border-color: #7dd3fc;
  color: #0369a1;
}

.btn-action:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
  color: #0f172a;
}

.btn-action.delete:hover {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #fca5a5;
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

.table-thumb-wrap {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  overflow: hidden;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
}

.table-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.table-thumb-placeholder {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 20px;
}

.table-name-wrap strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.table-name-wrap small {
  font-size: 11px;
  color: #64748b;
}

.category-badge.table {
  position: static;
  display: inline-block;
}

.table-price {
  font-weight: 800;
  color: #0f172a;
}

.decor-width-tag {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  color: #334155;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.decor-width-tag.catering {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #166534;
}

.decor-width-tag.wedding {
  background: #faf5ff;
  border-color: #e9d5ff;
  color: #6b21a8;
}

.table-status-btn {
  background: #fee2e2;
  color: #b91c1c;
  border: 0;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.table-status-btn.active {
  background: #dcfce7;
  color: #15803d;
}

.table-actions {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
}

.btn-action.small {
  padding: 4px 8px;
  font-size: 10px;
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

.modal-lg { max-width: 680px; }
.modal-sm { max-width: 420px; padding: 24px; text-align: center; }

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

.modal-footer-centered {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 20px;
}

.delete-icon-box {
  font-size: 42px;
  margin-bottom: 12px;
}

/* FORM STYLES */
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

.form-sublabel {
  font-size: 11px;
  color: #64748b;
  margin: 0;
}

.req { color: #ef4444; }

.form-control {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  color: #0f172a;
  padding: 10px 12px;
  font-size: 13px;
  outline: 0;
  transition: all 0.2s;
  width: 100%;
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
  gap: 14px;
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
  gap: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.category-radio-card:hover,
.category-radio-card.selected {
  border-color: #6366f1;
  background: #eef2ff;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.15);
}

/* GUIDANCE BANNER STYLES */
.category-guidance-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 12px;
  border: 1px solid #e2e8f0;
  transition: all 0.25s;
}

.category-guidance-banner.dekor {
  background: #fff7ed;
  border-color: #fed7aa;
  color: #9a3412;
}

.category-guidance-banner.catering {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #166534;
}

.category-guidance-banner.wedding {
  background: #faf5ff;
  border-color: #e9d5ff;
  color: #6b21a8;
}

.category-guidance-banner .guidance-icon {
  font-size: 22px;
  line-height: 1;
  flex-shrink: 0;
  margin-top: 2px;
}

.category-guidance-banner .guidance-text strong {
  display: block;
  font-size: 13px;
  margin-bottom: 2px;
}

.category-guidance-banner .guidance-text span {
  font-size: 11.5px;
  line-height: 1.45;
  opacity: 0.92;
}

.radio-icon {
  font-size: 22px;
}

.radio-desc strong {
  display: block;
  font-size: 12px;
  color: #0f172a;
}

.radio-desc small {
  font-size: 10px;
  color: #64748b;
}

/* COVER UPLOAD BOX STYLES */
.cover-uploader-box {
  margin-top: 4px;
}

.cover-preview-card {
  position: relative;
  width: 100%;
  height: 200px;
  border-radius: 12px;
  overflow: hidden;
  border: 2px solid #e2e8f0;
  background: #0f172a;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
}

.cover-image-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.cover-preview-card:hover .cover-image-preview {
  transform: scale(1.03);
}

.cover-overlay-actions {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  opacity: 0;
  transition: opacity 0.2s;
}

.cover-preview-card:hover .cover-overlay-actions {
  opacity: 1;
}

.btn-cover-action {
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  border: 0;
}

.btn-cover-action.change {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.btn-cover-action.change:hover {
  background: #f1f5f9;
  transform: translateY(-1px);
}

.btn-cover-action.cancel {
  background: #ef4444;
  color: #ffffff;
}

.btn-cover-action.cancel:hover {
  background: #dc2626;
  transform: translateY(-1px);
}

.cover-badge-tag {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background: rgba(15, 23, 42, 0.85);
  color: #f8fafc;
  font-size: 10px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.cover-status-badge {
  font-size: 10px;
  font-weight: 600;
  color: #059669;
  background: #ecfdf5;
  padding: 2px 6px;
  border-radius: 4px;
  margin-left: 6px;
}

.cover-empty-dropzone {
  border: 2px dashed #cbd5e1;
  border-radius: 12px;
  padding: 24px 16px;
  text-align: center;
  background: #f8fafc;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.cover-empty-dropzone:hover {
  border-color: #6366f1;
  background: #eef2ff;
  transform: translateY(-1px);
}

.dropzone-camera-icon {
  font-size: 28px;
}

.dropzone-text strong {
  display: block;
  font-size: 13px;
  color: #1e293b;
}

.dropzone-text span {
  display: block;
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.inclusions-textarea {
  font-family: inherit;
  line-height: 1.6;
}

/* SPECIAL DECOR INPUT */
.special-decor-input {
  background: #eef2ff;
  border: 1px dashed #6366f1;
  border-radius: 10px;
  padding: 14px;
}

.decor-box-header h4 {
  margin: 6px 0 4px;
  font-size: 13px;
  font-weight: 700;
  color: #3730a3;
}

.decor-box-header p {
  font-size: 11px;
  color: #4f46e5;
  margin: 0 0 10px;
  line-height: 1.4;
}

.badge-gold {
  background: #6366f1;
  color: #ffffff;
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
}

.meter-input-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.meter-input {
  width: 100px;
  font-size: 15px;
  font-weight: 700;
  text-align: center;
}

.meter-unit {
  color: #3730a3;
  font-weight: 700;
  font-size: 13px;
}

.cm-equivalent {
  color: #64748b;
  font-size: 11px;
}

/* INCLUSIONS BUILDER */
.add-inclusion-row {
  display: flex;
  gap: 8px;
}

.inclusions-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.inclusion-tag {
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  color: #1e293b;
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 11px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.tag-remove {
  background: transparent;
  border: 0;
  color: #94a3b8;
  cursor: pointer;
  font-size: 12px;
}

.tag-remove:hover {
  color: #ef4444;
}

.empty-inclusions-note {
  font-size: 11px;
  color: #94a3b8;
  margin-top: 6px;
  font-style: italic;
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
}

.form-error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 12px;
}

/* GALLERY MODAL */
.gallery-info-bar {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #64748b;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 10px;
}

.upload-dropzone {
  border: 2px dashed #cbd5e1;
  background: #f8fafc;
  border-radius: 12px;
  padding: 30px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
}

.upload-dropzone:hover {
  border-color: #6366f1;
  background: #eef2ff;
}

.upload-icon {
  font-size: 32px;
  display: block;
  margin-bottom: 6px;
}

.upload-prompt strong {
  display: block;
  font-size: 13px;
  color: #0f172a;
}

.upload-prompt small {
  font-size: 11px;
  color: #64748b;
}

.gallery-grid-preview {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 14px;
}

.preview-card {
  position: relative;
  height: 110px;
  border-radius: 8px;
  overflow: hidden;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
}

.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-badge {
  position: absolute;
  bottom: 6px;
  left: 6px;
  background: #6366f1;
  color: #ffffff;
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
}

.btn-delete-img {
  position: absolute;
  top: 6px;
  right: 6px;
  background: rgba(15, 23, 42, 0.7);
  border: 0;
  border-radius: 4px;
  color: white;
  padding: 3px 6px;
  font-size: 10px;
  cursor: pointer;
}

.btn-delete-img:hover {
  background: #ef4444;
}

.empty-gallery {
  text-align: center;
  padding: 20px;
  font-size: 12px;
  color: #94a3b8;
  font-style: italic;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .stats-overview {
    grid-template-columns: repeat(2, 1fr);
  }
  .form-grid-2,
  .category-radio-group {
    grid-template-columns: 1fr;
  }
  .gallery-grid-preview {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 600px) {
  .view-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .stats-overview {
    grid-template-columns: 1fr;
  }
  .toolbar-panel {
    flex-direction: column;
    align-items: stretch;
  }
  .filter-controls {
    width: 100%;
  }
  .search-input-wrap {
    width: 100%;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.catering-children-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 16px 18px;
  margin-bottom: 18px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
}

.catering-children-header {
  margin-bottom: 12px;
}

.catering-children-header strong {
  display: block;
  font-size: 14px;
  color: #0f172a;
}

.catering-children-header small {
  font-size: 12px;
  color: #64748b;
}

.catering-children-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.catering-child-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 11px;
  border: 1.5px solid #e2e8f0;
  background: #f8fafc;
  cursor: pointer;
  transition: all 0.2s ease;
}

.catering-child-card:hover {
  border-color: #c8a96a;
  background: #fffdf8;
}

.catering-child-card.active {
  border-color: #b48a3e;
  background: #fef9ee;
  box-shadow: 0 4px 12px rgba(180, 138, 62, 0.14);
}

.child-card-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.child-icon {
  font-size: 24px;
  line-height: 1;
}

.child-card-left strong {
  display: block;
  font-size: 13px;
  color: #1e293b;
}

.child-card-left small {
  font-size: 11.5px;
  color: #64748b;
}

.btn-child-add {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid #c8a96a;
  background: #ffffff;
  color: #8c6a2b;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.btn-child-add:hover {
  background: #b48a3e;
  color: #ffffff;
  border-color: #b48a3e;
}

@media (max-width: 820px) {
  .catering-children-tabs {
    grid-template-columns: 1fr;
  }
}
</style>

