<script setup>
import { ref, computed, onMounted } from 'vue';
import portfolioService from '../../services/portfolioService';

const emit = defineEmits(['navigate']);

// Notification Toast
const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 4000);
};

// Filter & Search State
const selectedCategory = ref('semua'); // 'semua' | 'dekor' | 'catering' | 'wedding'
const statusFilter = ref('all'); // 'all' | 'published' | 'draft'
const searchQuery = ref('');
const viewMode = ref('grid'); // 'grid' | 'table'
const loading = ref(false);

// Data Portofolio (Dari Database MongoDB)
const portfolios = ref([]);

// Computed Statistics
const stats = computed(() => {
  const all = portfolios.value;
  return {
    total: all.length,
    dekor: all.filter((p) => p.category === 'dekor').length,
    catering: all.filter((p) => p.category === 'catering').length,
    wedding: all.filter((p) => p.category === 'wedding').length,
    published: all.filter((p) => p.isPublished).length,
  };
});

// Filtered Portfolios
const filteredPortfolios = computed(() => {
  return portfolios.value.filter((p) => {
    if (selectedCategory.value !== 'semua' && p.category !== selectedCategory.value) {
      return false;
    }
    if (statusFilter.value === 'published' && !p.isPublished) return false;
    if (statusFilter.value === 'draft' && p.isPublished) return false;

    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim();
      const matchTitle = (p.title || '').toLowerCase().includes(q);
      const matchClient = (p.client || '').toLowerCase().includes(q);
      const matchLoc = (p.location || '').toLowerCase().includes(q);
      if (!matchTitle && !matchClient && !matchLoc) return false;
    }
    return true;
  });
});

// Format Helper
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

// ==================== MODAL FORM TAMBAH / EDIT PORTOFOLIO ====================
const isFormModalOpen = ref(false);
const isEditing = ref(false);
const editingId = ref(null);
const formSubmitting = ref(false);
const formError = ref('');

const formData = ref({
  category: 'dekor',
  subCategory: 'resepsi',
  title: '',
  client: '',
  eventDate: '',
  location: '',
  description: '',
  isPublished: true,
});

// Upload 1: Foto Sampul Utama (Single File)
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

  if (file.size > 5 * 1024 * 1024) {
    formError.value = `Ukuran foto sampul "${file.name}" melebihi batas maksimal 5MB.`;
    if (coverFileInputRef.value) coverFileInputRef.value.value = '';
    return;
  }

  coverFile.value = file;
  coverPreviewUrl.value = URL.createObjectURL(file);
  formError.value = '';
};

const removeSelectedCover = () => {
  coverFile.value = null;
  if (isEditing.value && existingCoverImageId.value) {
    const item = portfolios.value.find((p) => p.id === editingId.value || p._id === editingId.value);
    coverPreviewUrl.value = item?.coverImage || '';
  } else {
    coverPreviewUrl.value = '';
  }
  if (coverFileInputRef.value) {
    coverFileInputRef.value.value = '';
  }
};

// Upload 2: Foto Isi / Galeri Portofolio (Multiple Files)
const galleryFileInputRef = ref(null);
const newGalleryFiles = ref([]); // [{ file: File, previewUrl: string }]
const existingGalleryImages = ref([]); // [{ _id, url }] (selain sampul)
const removedGalleryImageIds = ref([]);

const totalGalleryCount = computed(() => {
  return existingGalleryImages.value.length + newGalleryFiles.value.length;
});

const totalSelectedImagesCount = computed(() => {
  const hasCover = Boolean(coverFile.value || (isEditing.value && existingCoverImageId.value));
  return (hasCover ? 1 : 0) + totalGalleryCount.value;
});

const triggerGalleryFileInput = () => {
  if (galleryFileInputRef.value) {
    galleryFileInputRef.value.click();
  }
};

const handleGalleryFilesChange = (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;

  formError.value = '';
  const hasCover = Boolean(coverFile.value || (isEditing.value && existingCoverImageId.value));
  const maxAllowedTotal = 12;

  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) {
      formError.value = `File "${file.name}" melebihi batas maksimal 5MB per gambar.`;
      continue;
    }
    const currentTotal = (hasCover ? 1 : 0) + existingGalleryImages.value.length + newGalleryFiles.value.length;
    if (currentTotal >= maxAllowedTotal) {
      formError.value = `Maksimal 12 foto per portofolio (termasuk foto sampul).`;
      break;
    }
    newGalleryFiles.value.push({
      file,
      previewUrl: URL.createObjectURL(file),
    });
  }

  if (galleryFileInputRef.value) {
    galleryFileInputRef.value.value = '';
  }
};

const removeNewGalleryFile = (index) => {
  const removed = newGalleryFiles.value.splice(index, 1)[0];
  if (removed?.previewUrl) {
    URL.revokeObjectURL(removed.previewUrl);
  }
};

const removeExistingGalleryImage = (img) => {
  if (img?._id) {
    removedGalleryImageIds.value.push(img._id);
  }
  existingGalleryImages.value = existingGalleryImages.value.filter((g) => g._id !== img._id);
};

const openCreateModal = () => {
  isEditing.value = false;
  editingId.value = null;
  formError.value = '';
  formData.value = {
    category: selectedCategory.value !== 'semua' ? selectedCategory.value : 'dekor',
    subCategory: 'resepsi',
    title: '',
    client: '',
    eventDate: new Date().toISOString().split('T')[0],
    location: '',
    description: '',
    isPublished: true,
  };
  coverFile.value = null;
  coverPreviewUrl.value = '';
  existingCoverImageId.value = null;
  newGalleryFiles.value = [];
  existingGalleryImages.value = [];
  removedGalleryImageIds.value = [];
  if (coverFileInputRef.value) coverFileInputRef.value.value = '';
  if (galleryFileInputRef.value) galleryFileInputRef.value.value = '';
  isFormModalOpen.value = true;
};

const openEditModal = (item) => {
  isEditing.value = true;
  editingId.value = item._id || item.id;
  formError.value = '';
  formData.value = {
    category: item.category,
    subCategory: item.subCategory || 'resepsi',
    title: item.title,
    client: item.client || '',
    eventDate: item.eventDate || '',
    location: item.location || '',
    description: item.description || '',
    isPublished: item.isPublished,
  };

  const imgs = Array.isArray(item.galleryImages) ? item.galleryImages : [];
  coverFile.value = null;
  existingCoverImageId.value = imgs.length > 0 ? imgs[0]._id : null;
  coverPreviewUrl.value = imgs.length > 0 ? imgs[0].url : (item.coverImage || '');
  existingGalleryImages.value = imgs.length > 1 ? imgs.slice(1).map((g) => ({ ...g })) : [];
  newGalleryFiles.value = [];
  removedGalleryImageIds.value = [];
  if (coverFileInputRef.value) coverFileInputRef.value.value = '';
  if (galleryFileInputRef.value) galleryFileInputRef.value.value = '';
  isFormModalOpen.value = true;
};

const savePortfolio = async () => {
  formError.value = '';
  if (!formData.value.title.trim() || formData.value.title.trim().length < 3) {
    formError.value = 'Judul portofolio wajib diisi (minimal 3 karakter).';
    return;
  }

  const payload = {
    category: formData.value.category,
    subCategory: formData.value.category === 'dekor' ? (formData.value.subCategory || 'resepsi') : '',
    title: formData.value.title.trim(),
    client: formData.value.client.trim() || '',
    description: formData.value.description.trim() || '',
    location: formData.value.location.trim() || '',
    eventDate: formData.value.eventDate || null,
    isPublished: Boolean(formData.value.isPublished),
  };

  formSubmitting.value = true;
  try {
    let savedId = editingId.value;

    if (isEditing.value) {
      await portfolioService.updatePortfolio(savedId, payload);
    } else {
      const res = await portfolioService.createPortfolio(payload);
      savedId = res?.data?._id || res?.data?.id;
    }

    if (!savedId) {
      throw new Error('ID portofolio tidak ditemukan dari server.');
    }

    // 1. Hapus foto isi lama yang ditandai dihapus saat edit
    if (isEditing.value && removedGalleryImageIds.value.length > 0) {
      for (const delId of removedGalleryImageIds.value) {
        try {
          await portfolioService.deleteImage(savedId, delId);
        } catch (delErr) {
          console.warn('[savePortfolio] Gagal hapus gambar galeri lama:', delErr?.message);
        }
      }
    }

    // 2. Upload Foto Sampul Utama (jika dipilih file baru)
    if (coverFile.value) {
      const uploadRes = await portfolioService.uploadImages(savedId, [coverFile.value]);
      const uploadedImages = uploadRes?.data?.images || [];
      if (isEditing.value && uploadedImages.length > 0) {
        const newestImg = uploadedImages[uploadedImages.length - 1];
        if (newestImg?._id) {
          await portfolioService.setCoverImage(savedId, newestImg._id);
        }
        if (existingCoverImageId.value) {
          try {
            await portfolioService.deleteImage(savedId, existingCoverImageId.value);
          } catch (delCovErr) {
            console.warn('[savePortfolio] Gagal hapus sampul lama:', delCovErr?.message);
          }
        }
      }
    }

    // 3. Upload Foto Isi / Galeri (dibagi per batch maks 5 file sesuai batas backend)
    if (newGalleryFiles.value.length > 0) {
      const filesToUpload = newGalleryFiles.value.map((item) => item.file);
      for (let i = 0; i < filesToUpload.length; i += 5) {
        const chunk = filesToUpload.slice(i, i + 5);
        await portfolioService.uploadImages(savedId, chunk);
      }
    }

    showToast(
      isEditing.value
        ? `Portofolio "${payload.title}" berhasil diperbarui!`
        : `Portofolio "${payload.title}" berhasil ditambahkan!`
    );
    isFormModalOpen.value = false;
    await fetchPortfolios();
  } catch (err) {
    console.error('[savePortfolio] Error:', err);
    formError.value = err?.response?.data?.message || err?.message || 'Gagal menyimpan karya portofolio.';
    showToast(formError.value, 'error');
  } finally {
    formSubmitting.value = false;
  }
};

const togglePublishStatus = async (item) => {
  try {
    if (item._id) {
      await portfolioService.updateStatus(item._id, !item.isPublished);
    }
    item.isPublished = !item.isPublished;
    showToast(`Status portofolio "${item.title}" diubah menjadi ${item.isPublished ? 'Ditampilkan' : 'Draft/Arsip'}.`);
  } catch (err) {
    console.warn('[togglePublishStatus] Backend error:', err?.response?.data?.message || err?.message);
    showToast(err?.response?.data?.message || 'Gagal mengubah status portofolio.', 'error');
  }
};

// ==================== MODAL KONFIRMASI HAPUS ====================
const isDeleteModalOpen = ref(false);
const itemToDelete = ref(null);

const promptDelete = (item) => {
  itemToDelete.value = item;
  isDeleteModalOpen.value = true;
};

const confirmDelete = async () => {
  if (!itemToDelete.value) return;
  try {
    if (itemToDelete.value._id) {
      await portfolioService.deletePortfolio(itemToDelete.value._id);
    }
    const idx = portfolios.value.findIndex((p) => p.id === itemToDelete.value.id || p._id === itemToDelete.value.id);
    if (idx !== -1) {
      const deleted = portfolios.value[idx];
      portfolios.value.splice(idx, 1);
      showToast(`Portofolio "${deleted.title}" berhasil dihapus.`);
    }
    isDeleteModalOpen.value = false;
  } catch (err) {
    console.warn('[confirmDelete] Backend error:', err?.response?.data?.message || err?.message);
    showToast(err?.response?.data?.message || 'Gagal menghapus portofolio.', 'error');
  }
};

const fetchPortfolios = async () => {
  loading.value = true;
  try {
    const res = await portfolioService.getPortfolios({ limit: 100 });
    const list = Array.isArray(res?.data)
      ? res.data
      : (res?.data?.items || res?.data?.portfolios || []);

    if (Array.isArray(list)) {
      portfolios.value = list.map((p) => ({
        id: p._id,
        _id: p._id,
        category: p.category,
        subCategory: p.subCategory || '',
        title: p.title,
        client: p.client || 'Klien Kalila',
        eventDate: p.eventDate ? p.eventDate.split('T')[0] : '',
        location: p.location || '',
        description: p.description || '',
        galleryImages: Array.isArray(p.images) ? p.images : [],
        coverImage: p.images?.[0]?.url || '',
        gallery: Array.isArray(p.images) ? p.images.map((img) => img.url) : [],
        isPublished: p.isPublished,
      }));
    } else {
      portfolios.value = [];
    }
  } catch (err) {
    console.warn('[KelolaPortofolio] Gagal memuat dari backend:', err?.message);
    showToast(err?.response?.data?.message || 'Gagal memuat daftar portofolio dari server.', 'error');
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchPortfolios();
});

// ==================== MODAL LIGHTBOX FOTO PREVIEW ====================
const isLightboxOpen = ref(false);
const lightboxPhotos = ref([]);
const currentPhotoIndex = ref(0);

const openLightbox = (item) => {
  lightboxPhotos.value = item.gallery?.length ? item.gallery : [item.coverImage];
  currentPhotoIndex.value = 0;
  isLightboxOpen.value = true;
};

const nextPhoto = () => {
  if (currentPhotoIndex.value < lightboxPhotos.value.length - 1) {
    currentPhotoIndex.value++;
  } else {
    currentPhotoIndex.value = 0;
  }
};

const prevPhoto = () => {
  if (currentPhotoIndex.value > 0) {
    currentPhotoIndex.value--;
  } else {
    currentPhotoIndex.value = lightboxPhotos.value.length - 1;
  }
};
</script>

<template>
  <div class="kelola-portofolio-view">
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
        <span class="eyebrow">SHOWCASE & INSPIRATION / KATALOG HASIL KARYA</span>
        <h2>Kelola <span>Portofolio Layanan</span></h2>
        <p>Kelola dokumentasi foto proyek Dekorasi, Catering, dan Wedding untuk ditampilkan di halaman portofolio website.</p>
      </div>

      <div class="header-actions">
        <button class="btn-primary" @click="openCreateModal">
          <span class="btn-icon">+</span> Tambah Karya Portofolio
        </button>
      </div>
    </div>

    <!-- STATS OVERVIEW CARDS -->
    <div class="stats-overview">
      <div class="stat-pill" :class="{ active: selectedCategory === 'semua' }" @click="selectedCategory = 'semua'">
        <div class="pill-icon gold">▧</div>
        <div class="pill-info">
          <span class="pill-label">Total Portofolio</span>
          <strong class="pill-value text-gold">{{ stats.total }} Karya</strong>
          <small class="pill-sub">{{ stats.published }} ditayangkan di website</small>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedCategory === 'wedding' }" @click="selectedCategory = 'wedding'">
        <div class="pill-icon purple">💍</div>
        <div class="pill-info">
          <span class="pill-label">Galeri Wedding</span>
          <strong class="pill-value text-purple">{{ stats.wedding }} Proyek</strong>
          <small class="pill-sub">Pernikahan all-in & ballroom</small>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedCategory === 'catering' }" @click="selectedCategory = 'catering'">
        <div class="pill-icon green">🍽️</div>
        <div class="pill-info">
          <span class="pill-label">Galeri Catering</span>
          <strong class="pill-value text-green">{{ stats.catering }} Acara</strong>
          <small class="pill-sub">Prasmanan & pondokan</small>
        </div>
      </div>

      <div class="stat-pill" :class="{ active: selectedCategory === 'dekor' }" @click="selectedCategory = 'dekor'">
        <div class="pill-icon amber">🌸</div>
        <div class="pill-info">
          <span class="pill-label">Galeri Dekorasi</span>
          <strong class="pill-value text-amber">{{ stats.dekor }} Panggung</strong>
          <small class="pill-sub">Pelaminan & mini garden</small>
        </div>
      </div>
    </div>

    <!-- TOOLBAR: FILTER & SEARCH -->
    <div class="toolbar-panel">
      <!-- CATEGORY TABS (PRD 4.9: Dikelompokkan per kategori) -->
      <div class="category-tabs">
        <button class="tab-btn" :class="{ active: selectedCategory === 'semua' }" @click="selectedCategory = 'semua'">
          Semua ({{ stats.total }})
        </button>
        <button class="tab-btn" :class="{ active: selectedCategory === 'wedding' }" @click="selectedCategory = 'wedding'">
          💍 Wedding ({{ stats.wedding }})
        </button>
        <button class="tab-btn" :class="{ active: selectedCategory === 'catering' }" @click="selectedCategory = 'catering'">
          🍽️ Catering ({{ stats.catering }})
        </button>
        <button class="tab-btn" :class="{ active: selectedCategory === 'dekor' }" @click="selectedCategory = 'dekor'">
          🌸 Dekorasi ({{ stats.dekor }})
        </button>
      </div>

      <!-- CONTROLS -->
      <div class="filter-controls">
        <div class="search-input-wrap">
          <span class="search-icon">🔍</span>
          <input v-model="searchQuery" type="text" placeholder="Cari judul, klien, lokasi..." />
          <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">×</button>
        </div>

        <select v-model="statusFilter" class="select-dropdown">
          <option value="all">Semua Status</option>
          <option value="published">Ditampilkan di Website</option>
          <option value="draft">Draft / Arsip</option>
        </select>

        <div class="view-toggle">
          <button class="view-btn" :class="{ active: viewMode === 'grid' }" title="Grid View" @click="viewMode = 'grid'">
            ▦
          </button>
          <button class="view-btn" :class="{ active: viewMode === 'table' }" title="Table View" @click="viewMode = 'table'">
            ▤
          </button>
        </div>
      </div>
    </div>

    <!-- EMPTY STATE -->
    <div v-if="!filteredPortfolios.length" class="empty-state">
      <div class="empty-icon">▧</div>
      <h3>Belum Ada Portofolio Ditemukan</h3>
      <p>Tidak ada karya portofolio yang cocok dengan filter atau kata kunci pencarian Anda.</p>
      <button class="btn-primary" @click="openCreateModal">
        + Tambah Karya Baru
      </button>
    </div>

    <!-- DATA DISPLAY: GRID CARDS VIEW (ESTETIS & VISUAL) -->
    <div v-else-if="viewMode === 'grid'" class="portfolio-grid">
      <article
        v-for="item in filteredPortfolios"
        :key="item.id"
        class="portfolio-card"
        :class="{ draft: !item.isPublished }"
      >
        <!-- CARD MEDIA / COVER -->
        <div class="card-cover-wrap">
          <img v-if="item.coverImage" :src="item.coverImage" :alt="item.title" class="card-cover-img" />
          <div v-else class="card-cover-placeholder">
            <span>{{ item.category === 'dekor' ? '🌸' : item.category === 'catering' ? '🍽️' : '💍' }}</span>
          </div>

          <!-- CATEGORY BADGE -->
          <span class="cat-pill-overlay" :class="item.category">
            {{ item.category === 'dekor' ? '🌸 DEKOR' : item.category === 'catering' ? '🍽️ CATERING' : '💍 WEDDING' }}
          </span>

          <!-- PUBLISHED STATUS PILL -->
          <span class="status-pill-overlay" :class="{ published: item.isPublished }">
            {{ item.isPublished ? '✓ Tayang di Website' : 'Draft' }}
          </span>

          <!-- PHOTO COUNTER BUTTON -->
          <button
            v-if="item.gallery?.length"
            class="photo-counter-btn"
            title="Klik untuk lihat foto galeri"
            @click="openLightbox(item)"
          >
            📷 {{ item.gallery.length }} Foto
          </button>
        </div>

        <!-- CARD BODY -->
        <div class="card-body">
          <div class="card-meta-top">
            <span class="card-client">👤 {{ item.client }}</span>
            <span class="card-date">📅 {{ formatDateIndo(item.eventDate) }}</span>
          </div>

          <h3 class="card-title">{{ item.title }}</h3>
          <p class="card-location">📍 {{ item.location }}</p>
          <p class="card-desc">{{ item.description }}</p>
        </div>

        <!-- CARD FOOTER ACTIONS -->
        <div class="card-footer">
          <div class="publish-switch-wrap">
            <label class="toggle-switch">
              <input type="checkbox" :checked="item.isPublished" @change="togglePublishStatus(item)" />
              <span class="toggle-slider"></span>
            </label>
            <span class="toggle-label">{{ item.isPublished ? 'Tayang' : 'Draft' }}</span>
          </div>

          <div class="action-btn-group">
            <button class="btn-action edit" title="Edit Portofolio" @click="openEditModal(item)">
              ✏️ Edit
            </button>
            <button class="btn-action gallery" title="Buka Galeri Foto" @click="openLightbox(item)">
              📸 Galeri
            </button>
            <button class="btn-action delete" title="Hapus Portofolio" @click="promptDelete(item)">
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
              <th>Foto Sampul</th>
              <th>Judul Portofolio</th>
              <th>Kategori</th>
              <th>Klien & Tanggal</th>
              <th>Lokasi Acara</th>
              <th>Status Tayang</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredPortfolios" :key="item.id">
              <td>
                <div class="table-thumb-wrap" @click="item.gallery?.length && openLightbox(item)">
                  <img v-if="item.coverImage" :src="item.coverImage" :alt="item.title" class="table-thumb" />
                  <div v-else class="table-thumb-empty">📷</div>
                  <span class="thumb-count-overlay">{{ item.gallery?.length || 0 }}</span>
                </div>
              </td>
              <td>
                <strong class="text-title">{{ item.title }}</strong>
                <small class="text-muted block">{{ item.description.slice(0, 75) }}...</small>
              </td>
              <td>
                <span class="cat-pill" :class="item.category">{{ item.category.toUpperCase() }}</span>
              </td>
              <td>
                <strong>{{ item.client }}</strong>
                <small class="text-muted block">📅 {{ formatDateIndo(item.eventDate) }}</small>
              </td>
              <td>
                <span>{{ item.location }}</span>
              </td>
              <td>
                <button
                  class="table-publish-pill"
                  :class="{ published: item.isPublished }"
                  @click="togglePublishStatus(item)"
                >
                  {{ item.isPublished ? 'Tayang' : 'Draft' }}
                </button>
              </td>
              <td class="text-right">
                <div class="action-btn-group">
                  <button class="btn-action edit small" @click="openEditModal(item)">Edit</button>
                  <button class="btn-action gallery small" @click="openLightbox(item)">Foto</button>
                  <button class="btn-action delete small" @click="promptDelete(item)">Hapus</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ==================== MODAL FORM TAMBAH / EDIT PORTOFOLIO ==================== -->
    <div v-if="isFormModalOpen" class="modal-backdrop" @click.self="isFormModalOpen = false">
      <div class="modal-box modal-lg">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">{{ isEditing ? 'EDIT DOKUMENTASI' : 'TAMBAH KARYA' }}</span>
            <h3 class="modal-title">{{ isEditing ? 'Edit Portofolio Proyek' : 'Tambah Portofolio Proyek Baru' }}</h3>
          </div>
          <button class="modal-close" @click="isFormModalOpen = false">✕</button>
        </div>

        <form class="modal-body" @submit.prevent="savePortfolio">
          <div v-if="formError" class="form-error-banner">
            <span>⚠</span> {{ formError }}
          </div>

          <!-- KATEGORI SELECTOR -->
          <div class="form-group">
            <label class="form-label">Kategori Layanan <span class="req">*</span></label>
            <div class="category-radio-group">
              <label class="category-radio-card" :class="{ selected: formData.category === 'wedding' }">
                <input v-model="formData.category" type="radio" value="wedding" class="sr-only" />
                <span class="radio-icon">💍</span>
                <div class="radio-desc">
                  <strong>Pernikahan (Wedding)</strong>
                  <small>Acara all-in & resepsi</small>
                </div>
              </label>

              <label class="category-radio-card" :class="{ selected: formData.category === 'catering' }">
                <input v-model="formData.category" type="radio" value="catering" class="sr-only" />
                <span class="radio-icon">🍽️</span>
                <div class="radio-desc">
                  <strong>Catering</strong>
                  <small>Prasmanan & hidangan</small>
                </div>
              </label>

              <label class="category-radio-card" :class="{ selected: formData.category === 'dekor' }">
                <input v-model="formData.category" type="radio" value="dekor" class="sr-only" />
                <span class="radio-icon">🌸</span>
                <div class="radio-desc">
                  <strong>Dekorasi</strong>
                  <small>Pelaminan & panggung</small>
                </div>
              </label>
            </div>
          </div>

          <!-- SUB-KATEGORI DEKORASI: RESEPSI / LAMARAN -->
          <div v-if="formData.category === 'dekor'" class="form-group">
            <label class="form-label">Jenis Acara Dekorasi <span class="req">*</span></label>
            <div class="category-radio-group">
              <label class="category-radio-card" :class="{ selected: formData.subCategory === 'resepsi' }">
                <input v-model="formData.subCategory" type="radio" value="resepsi" class="sr-only" />
                <span class="radio-icon">💍</span>
                <div class="radio-desc">
                  <strong>Resepsi</strong>
                  <small>Dekorasi pelaminan resepsi</small>
                </div>
              </label>

              <label class="category-radio-card" :class="{ selected: formData.subCategory === 'lamaran' }">
                <input v-model="formData.subCategory" type="radio" value="lamaran" class="sr-only" />
                <span class="radio-icon">💐</span>
                <div class="radio-desc">
                  <strong>Lamaran</strong>
                  <small>Dekorasi backdrop lamaran</small>
                </div>
              </label>
            </div>
          </div>

          <!-- JUDUL PROYEK -->
          <div class="form-group">
            <label class="form-label">Judul Proyek Portofolio <span class="req">*</span></label>
            <input
              v-model="formData.title"
              type="text"
              class="form-control"
              placeholder="Contoh: Modern Romantic Rustic Pelaminan 8 Meter"
              required
            />
          </div>

          <!-- KLIEN & TANGGAL & LOKASI -->
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Nama Klien / Acara <span class="req">*</span></label>
              <input v-model="formData.client" type="text" class="form-control" placeholder="Contoh: Alya & Fajar" required />
            </div>
            <div class="form-group">
              <label class="form-label">Tanggal Pelaksanaan <span class="req">*</span></label>
              <input v-model="formData.eventDate" type="date" class="form-control" required />
            </div>
            <div class="form-group">
              <label class="form-label">Lokasi / Gedung</label>
              <input v-model="formData.location" type="text" class="form-control" placeholder="Gedung Graha Saba, Solo" />
            </div>
          </div>

          <!-- 1. UPLOAD FILE FOTO SAMPUL UTAMA -->
          <div class="form-group">
            <label class="form-label">
              1. Upload Foto Sampul
              <span v-if="isEditing && existingCoverImageId && !coverFile" class="cover-status-badge">✓ Sampul Terpasang</span>
            </label>
            <p class="form-sublabel">Foto utama yang tampil di kartu sampul portofolio.</p>

            <div class="cover-uploader-box">
              <div v-if="coverPreviewUrl" class="cover-preview-card">
                <img :src="coverPreviewUrl" alt="Preview Foto Sampul" class="cover-image-preview" />
                <div class="cover-overlay-actions">
                  <button type="button" class="btn-cover-action change" @click="triggerCoverFileInput">
                    📷 {{ isEditing ? 'Ganti Foto Sampul' : 'Pilih Foto Lain' }}
                  </button>
                  <button v-if="coverFile" type="button" class="btn-cover-action cancel" @click="removeSelectedCover">
                    ✕ Batalkan Pilihan
                  </button>
                </div>
                <div class="cover-badge-tag">
                  {{ coverFile ? (isEditing ? 'Sampul Baru (Siap Diunggah)' : 'Foto Sampul Terpilih') : 'Foto Sampul Saat Ini' }}
                </div>
              </div>

              <div v-else class="cover-empty-dropzone" @click="triggerCoverFileInput">
                <div class="dropzone-camera-icon">📸</div>
                <div class="dropzone-text">
                  <strong>Pilih File Foto Sampul</strong>
                  <span>Klik untuk upload gambar dari perangkat (JPG, PNG, WEBP maks 5MB)</span>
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

          <!-- 2. UPLOAD FILE GAMBAR ISI / GALERI (BISA > 1 GAMBAR) -->
          <div class="form-group">
            <div class="gallery-upload-label-row">
              <div>
                <label class="form-label">
                  2. Upload Gambar Isi / Galeri (Bisa Lebih dari 1 Gambar)
                </label>
                <p class="form-sublabel">Pilih beberapa foto sekaligus atau tambahkan bertahap (maks. 12 total foto, 5MB per foto).</p>
              </div>
              <span class="gallery-count-pill">
                {{ totalGalleryCount }} Foto Isi ({{ totalSelectedImagesCount }}/12 Total)
              </span>
            </div>

            <div class="gallery-multi-box">
              <!-- Grid Preview Foto Isi (Existing + Baru) -->
              <div v-if="existingGalleryImages.length || newGalleryFiles.length" class="gallery-preview-grid">
                <!-- Foto Isi yang Sudah Tersimpan (Saat Edit) -->
                <div
                  v-for="(img, idx) in existingGalleryImages"
                  :key="img._id || idx"
                  class="gallery-thumb-item"
                >
                  <img :src="img.url" alt="Foto Galeri Tersimpan" class="gallery-thumb-img" />
                  <span class="gallery-thumb-tag saved">Tersimpan</span>
                  <button
                    type="button"
                    class="gallery-thumb-remove"
                    title="Hapus foto ini"
                    @click="removeExistingGalleryImage(img)"
                  >
                    ✕
                  </button>
                </div>

                <!-- Foto Isi Baru yang Dipilih -->
                <div
                  v-for="(item, idx) in newGalleryFiles"
                  :key="'new-' + idx"
                  class="gallery-thumb-item is-new"
                >
                  <img :src="item.previewUrl" :alt="item.file.name" class="gallery-thumb-img" />
                  <span class="gallery-thumb-tag new">Baru</span>
                  <button
                    type="button"
                    class="gallery-thumb-remove"
                    title="Batalkan foto ini"
                    @click="removeNewGalleryFile(idx)"
                  >
                    ✕
                  </button>
                </div>

                <!-- Tombol Tambah Lagi di Dalam Grid -->
                <button
                  v-if="totalSelectedImagesCount < 12"
                  type="button"
                  class="gallery-add-more-tile"
                  @click="triggerGalleryFileInput"
                >
                  <span class="plus-icon">+</span>
                  <span>Tambah Foto</span>
                </button>
              </div>

              <!-- Empty Dropzone Saat Belum Ada Foto Isi -->
              <div v-else class="gallery-empty-dropzone" @click="triggerGalleryFileInput">
                <div class="dropzone-camera-icon">🖼️</div>
                <div class="dropzone-text">
                  <strong>Pilih Satu atau Banyak Gambar Isi Portofolio</strong>
                  <span>Tahan Ctrl/Shift atau pilih beberapa foto sekaligus (JPG, PNG, WEBP maks 5MB/foto)</span>
                </div>
              </div>

              <input
                ref="galleryFileInputRef"
                type="file"
                multiple
                accept="image/png, image/jpeg, image/jpg, image/webp"
                class="sr-only"
                @change="handleGalleryFilesChange"
              />
            </div>
          </div>

          <!-- DESKRIPSI SINGKAT -->
          <div class="form-group">
            <label class="form-label">Keterangan Singkat / Konsep Acara</label>
            <textarea
              v-model="formData.description"
              rows="3"
              class="form-control"
              placeholder="Jelaskan nuansa warna, tema, dan keistimewaan proyek acara ini..."
            ></textarea>
          </div>

          <!-- STATUS TAYANG -->
          <div class="form-group">
            <label class="checkbox-label">
              <input v-model="formData.isPublished" type="checkbox" />
              <span><strong>Tayangkan portofolio ini di halaman website publik</strong></span>
            </label>
            <small class="helper-text ml-6">Jika tidak dicentang, portofolio akan disimpan sebagai arsip/draft admin.</small>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-cancel" :disabled="formSubmitting" @click="isFormModalOpen = false">Batal</button>
            <button type="submit" class="btn-primary" :disabled="formSubmitting">
              {{ formSubmitting ? 'Menyimpan & Mengunggah Foto...' : (isEditing ? 'Simpan Perubahan' : 'Tambahkan Portofolio') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL LIGHTBOX FOTO PREVIEW ==================== -->
    <div v-if="isLightboxOpen" class="modal-backdrop" @click.self="isLightboxOpen = false">
      <div class="lightbox-container">
        <button class="lightbox-close" @click="isLightboxOpen = false">✕</button>

        <div class="lightbox-main">
          <button class="lightbox-nav prev" @click="prevPhoto">‹</button>
          <img :src="lightboxPhotos[currentPhotoIndex]" alt="Gallery Image" class="lightbox-img" />
          <button class="lightbox-nav next" @click="nextPhoto">›</button>
        </div>

        <div class="lightbox-caption">
          Foto {{ currentPhotoIndex + 1 }} dari {{ lightboxPhotos.length }}
        </div>
      </div>
    </div>

    <!-- ==================== MODAL KONFIRMASI HAPUS ==================== -->
    <div v-if="isDeleteModalOpen && itemToDelete" class="modal-backdrop" @click.self="isDeleteModalOpen = false">
      <div class="modal-box modal-sm">
        <div class="delete-icon-box">🗑️</div>
        <h3>Hapus Karya Ini?</h3>
        <p>Anda akan menghapus portofolio <strong>"{{ itemToDelete.title }}"</strong>.</p>
        <div class="modal-footer-centered">
          <button class="btn-cancel" @click="isDeleteModalOpen = false">Batal</button>
          <button class="btn-danger" @click="confirmDelete">Ya, Hapus</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kelola-portofolio-view {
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
  font-size: 19px;
  flex-shrink: 0;
  color: #ffffff;
}

.pill-icon.gold { background: linear-gradient(135deg, #7f56d9, #9b72f2); box-shadow: 0 4px 12px rgba(127, 86, 217, 0.25); }
.pill-icon.purple { background: linear-gradient(135deg, #8b5cf6, #a78bfa); box-shadow: 0 4px 12px rgba(139, 92, 246, 0.25); }
.pill-icon.green { background: linear-gradient(135deg, #10b981, #34d399); box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25); }
.pill-icon.amber { background: linear-gradient(135deg, #f59e0b, #d97706); box-shadow: 0 4px 12px rgba(245, 158, 11, 0.25); }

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
.text-amber { color: #d97706 !important; }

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

/* EMPTY STATE */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
}

.empty-icon {
  font-size: 38px;
  color: #6366f1;
  margin-bottom: 12px;
}

/* PORTFOLIO GRID */
.portfolio-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  gap: 20px;
}

.portfolio-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: all 0.2s;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.portfolio-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(24, 23, 43, 0.08);
}

.portfolio-card.draft {
  opacity: 0.7;
}

.card-cover-wrap {
  position: relative;
  height: 200px;
  background: #f1f5f9;
  overflow: hidden;
}

.card-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.portfolio-card:hover .card-cover-img {
  transform: scale(1.03);
}

.cat-pill-overlay {
  position: absolute;
  top: 12px;
  left: 12px;
  font-size: 10px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 6px;
}

.cat-pill-overlay.dekor { background: #fed7aa; color: #9a3412; }
.cat-pill-overlay.catering { background: #bbf7d0; color: #166534; }
.cat-pill-overlay.wedding { background: #e9d5ff; color: #6b21a8; }

.status-pill-overlay {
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

.status-pill-overlay.published {
  background: #dcfce7;
  color: #15803d;
}

.photo-counter-btn {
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

.photo-counter-btn:hover {
  background: #6366f1;
  color: #ffffff;
  border-color: #6366f1;
}

.card-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.card-meta-top {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #64748b;
}

.card-client {
  color: #6366f1;
  font-weight: 600;
}

.card-title {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  line-height: 1.35;
}

.card-location {
  font-size: 11px;
  color: #64748b;
  margin: 0;
}

.card-desc {
  font-size: 12px;
  color: #64748b;
  margin: 4px 0 0;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  padding: 12px 18px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.publish-switch-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 30px;
  height: 17px;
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
  height: 11px;
  width: 11px;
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
  transform: translateX(13px);
}

.toggle-label {
  font-size: 11px;
  color: #64748b;
}

.action-btn-group {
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
  padding: 12px 16px;
  font-size: 12px;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
}

tr:hover td {
  background: #f8fafc;
}

.table-thumb-wrap {
  width: 52px;
  height: 42px;
  border-radius: 6px;
  overflow: hidden;
  position: relative;
  cursor: pointer;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
}

.table-thumb {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.thumb-count-overlay {
  position: absolute;
  bottom: 2px;
  right: 2px;
  background: rgba(15, 23, 42, 0.75);
  color: white;
  font-size: 8px;
  padding: 1px 4px;
  border-radius: 2px;
}

.text-title {
  color: #0f172a;
  font-weight: 600;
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

.table-publish-pill {
  border: 0;
  background: #fee2e2;
  color: #b91c1c;
  border-radius: 20px;
  padding: 3px 8px;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.table-publish-pill.published {
  background: #dcfce7;
  color: #15803d;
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
.modal-sm { max-width: 400px; padding: 24px; text-align: center; }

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

/* FORM CONTROLS */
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

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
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
  padding: 10px;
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

.img-preview-box {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  padding: 6px 10px;
  border-radius: 8px;
  margin-top: 4px;
}

.img-preview {
  width: 60px;
  height: 40px;
  object-fit: cover;
  border-radius: 4px;
}

.img-preview-box span {
  font-size: 11px;
  color: #10b981;
  font-weight: 500;
}

.form-sublabel {
  font-size: 11px;
  color: #64748b;
  margin: 0;
}

.form-error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-cover-placeholder {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 46px;
  background: linear-gradient(135deg, #f8fafc, #e2e8f0);
}

.table-thumb-empty {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  background: #f1f5f9;
  display: grid;
  place-items: center;
  font-size: 18px;
}

/* UPLOAD FOTO SAMPUL & MULTI-GAMBAR ISI */
.cover-status-badge {
  display: inline-block;
  margin-left: 8px;
  background: #dcfce7;
  color: #15803d;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 20px;
}

.cover-uploader-box {
  margin-top: 4px;
}

.cover-empty-dropzone,
.gallery-empty-dropzone {
  border: 2px dashed #cbd5e1;
  border-radius: 12px;
  background: #f8fafc;
  padding: 22px 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.cover-empty-dropzone:hover,
.gallery-empty-dropzone:hover {
  border-color: #6366f1;
  background: #eef2ff;
}

.dropzone-camera-icon {
  font-size: 28px;
}

.dropzone-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dropzone-text strong {
  font-size: 13px;
  color: #0f172a;
}

.dropzone-text span {
  font-size: 11px;
  color: #64748b;
}

.cover-preview-card {
  position: relative;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  height: 190px;
  background: #0f172a;
}

.cover-image-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cover-overlay-actions {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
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
  border: 0;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cover-action.change {
  background: #ffffff;
  color: #0f172a;
}

.btn-cover-action.cancel {
  background: #ef4444;
  color: #ffffff;
}

.cover-badge-tag {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background: rgba(15, 23, 42, 0.8);
  color: #ffffff;
  font-size: 10px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 6px;
}

.gallery-upload-label-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.gallery-count-pill {
  background: #eef2ff;
  color: #4338ca;
  border: 1px solid #c7d2fe;
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 20px;
  white-space: nowrap;
}

.gallery-preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 10px;
  padding: 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.gallery-thumb-item {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  background: #e2e8f0;
}

.gallery-thumb-item.is-new {
  border-color: #6366f1;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.18);
}

.gallery-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.gallery-thumb-tag {
  position: absolute;
  bottom: 6px;
  left: 6px;
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  color: #ffffff;
}

.gallery-thumb-tag.saved {
  background: rgba(16, 185, 129, 0.9);
}

.gallery-thumb-tag.new {
  background: rgba(79, 70, 229, 0.9);
}

.gallery-thumb-remove {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 0;
  background: rgba(239, 68, 68, 0.92);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: transform 0.15s;
}

.gallery-thumb-remove:hover {
  transform: scale(1.1);
  background: #dc2626;
}

.gallery-add-more-tile {
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  border: 2px dashed #94a3b8;
  background: #ffffff;
  color: #475569;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.gallery-add-more-tile:hover {
  border-color: #6366f1;
  background: #eef2ff;
  color: #4338ca;
}

.gallery-add-more-tile .plus-icon {
  font-size: 22px;
  line-height: 1;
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

.ml-6 { margin-left: 24px; }

/* LIGHTBOX */
.lightbox-container {
  max-width: 800px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.lightbox-close {
  position: absolute;
  top: -36px;
  right: 0;
  background: transparent;
  border: 0;
  color: white;
  font-size: 24px;
  cursor: pointer;
}

.lightbox-main {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.lightbox-img {
  max-width: 100%;
  max-height: 75vh;
  object-fit: contain;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.lightbox-nav {
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #ffffff;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 24px;
  cursor: pointer;
  display: grid;
  place-items: center;
}

.lightbox-caption {
  margin-top: 12px;
  font-size: 13px;
  color: #ffffff;
  font-weight: 500;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .stats-overview { grid-template-columns: repeat(2, 1fr); }
  .form-grid-3 { grid-template-columns: 1fr; }
  .category-radio-group { grid-template-columns: 1fr; }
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

