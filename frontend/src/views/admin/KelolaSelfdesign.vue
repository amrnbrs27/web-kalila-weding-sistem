<template>
  <div class="ksd-container">
    <!-- Toast -->
    <Transition name="fade">
      <div v-if="toast" :class="['ksd-toast', toast.type]">
        <span>{{ toast.message }}</span>
      </div>
    </Transition>

    <!-- HEADER -->
    <header class="ksd-header">
      <div>
        <span class="ksd-eyebrow">STUDIO DEKORASI 2D</span>
        <h1 class="ksd-title">Kelola Self Design</h1>
        <p class="ksd-subtitle">
          Kelola komponen dekorasi (Bunga, Backdrop, Properti), akses kanvas studio admin, serta lihat dan edit data desain client maupun admin.
        </p>
      </div>

      <div class="ksd-header-actions">
        <button type="button" class="btn-secondary-dark" @click="openAdminCanvas()">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M9 21V9" />
          </svg>
          <span>Buka Kanvas Studio</span>
        </button>

        <button type="button" class="btn-primary-gold" @click="openCreateComponent">
          <span>+ Tambah Komponen</span>
        </button>
      </div>
    </header>

    <!-- KPI SUMMARY CARDS -->
    <div class="ksd-stats-grid">
      <div class="ksd-stat-card">
        <div class="stat-icon indigo">◈</div>
        <div>
          <span class="stat-label">Total Komponen</span>
          <strong class="stat-value">{{ componentsList.length }} Item</strong>
        </div>
      </div>
      <div class="ksd-stat-card">
        <div class="stat-icon pink">✿</div>
        <div>
          <span class="stat-label">Bunga / Backdrop / Properti</span>
          <strong class="stat-value">{{ categoryCounts.Bunga }} / {{ categoryCounts.Backdrop }} / {{ categoryCounts.Properti }}</strong>
        </div>
      </div>
      <div class="ksd-stat-card">
        <div class="stat-icon gold">✦</div>
        <div>
          <span class="stat-label">Desain Tersimpan</span>
          <strong class="stat-value">{{ savedDesigns.length }} Desain</strong>
        </div>
      </div>
    </div>

    <!-- MAIN WORKSPACE TABS -->
    <div class="ksd-main-tabs">
      <button
        type="button"
        :class="['main-tab-btn', { active: mainTab === 'components' }]"
        @click="mainTab = 'components'"
      >
        Komponen Dekorasi ({{ componentsList.length }})
      </button>
      <button
        type="button"
        :class="['main-tab-btn', { active: mainTab === 'designs' }]"
        @click="mainTab = 'designs'"
      >
        Data Desain Client &amp; Admin ({{ savedDesigns.length }})
      </button>
    </div>

    <!-- ==================== TAB 1: KELOLA KOMPONEN ==================== -->
    <section v-if="mainTab === 'components'" class="ksd-panel">
      <div class="ksd-toolbar">
        <div class="cat-filter-pills">
          <button
            v-for="cat in ['Semua', 'Bunga', 'Backdrop', 'Properti']"
            :key="cat"
            type="button"
            :class="['cat-pill', { active: compCategoryFilter === cat }]"
            @click="compCategoryFilter = cat"
          >
            {{ cat }}
            <span class="pill-count">
              {{ cat === 'Semua' ? componentsList.length : categoryCounts[cat] }}
            </span>
          </button>
        </div>

        <div class="search-box">
          <input
            v-model="compSearch"
            type="text"
            placeholder="Cari nama komponen..."
            class="search-input"
          />
        </div>
      </div>

      <div v-if="filteredComponents.length === 0" class="ksd-empty-box">
        <p>Belum ada komponen pada kategori ini.</p>
        <button type="button" class="btn-primary-gold" @click="openCreateComponent">
          + Tambah Komponen Baru
        </button>
      </div>

      <div v-else class="comp-cards-grid">
        <article
          v-for="comp in filteredComponents"
          :key="comp.id"
          :class="['comp-card', { inactive: comp.isActive === false }]"
        >
          <div class="comp-preview-box">
            <img v-if="comp.customImage" :src="comp.customImage" :alt="comp.name" class="comp-custom-img" />
            <div v-else class="comp-svg-box" v-html="getComponentSvg(comp.type, comp.defaultColor)"></div>

            <span :class="['comp-cat-badge', comp.category.toLowerCase()]">
              {{ comp.category }}
            </span>
            <span v-if="comp.isActive === false" class="comp-blocked-badge">
              Diblokir
            </span>
          </div>

          <div class="comp-card-body">
            <div class="comp-title-row">
              <h3>{{ comp.name }}</h3>
              <label class="mini-switch" :title="comp.isActive === false ? 'Buka Blokir di Kanvas' : 'Blokir dari Kanvas'">
                <input
                  type="checkbox"
                  :checked="comp.isActive !== false"
                  @change="toggleComponentActive(comp)"
                />
                <span class="slider"></span>
              </label>
            </div>

            <div class="comp-meta-row">
              <span>Ukuran: {{ comp.width }}×{{ comp.height }} cm</span>
              <span class="comp-part-badge">Maks: {{ comp.maxParts || 1 }} part</span>
            </div>

            <div class="comp-card-actions comp-card-actions-3">
              <button type="button" class="btn-card-edit" @click="openEditComponent(comp)">
                Edit
              </button>
              <button
                type="button"
                :class="comp.isActive === false ? 'btn-card-unblock' : 'btn-card-block'"
                @click="toggleComponentActive(comp)"
              >
                {{ comp.isActive === false ? 'Aktifkan' : 'Blokir' }}
              </button>
              <button type="button" class="btn-card-del" @click="deleteComponent(comp)">
                Hapus
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- ==================== TAB 2: DATA DESAIN TERSIMPAN ==================== -->
    <section v-else class="ksd-panel">
      <div class="ksd-toolbar">
        <div class="cat-filter-pills">
          <button
            v-for="f in [
              { id: 'all', label: 'Semua Desain' },
              { id: 'client', label: 'Desain Client' },
              { id: 'admin', label: 'Desain Admin' }
            ]"
            :key="f.id"
            type="button"
            :class="['cat-pill', { active: designOwnerFilter === f.id }]"
            @click="designOwnerFilter = f.id"
          >
            {{ f.label }}
          </button>
        </div>

        <div class="search-box">
          <input
            v-model="designSearch"
            type="text"
            placeholder="Cari judul desain atau nama pemilik..."
            class="search-input"
          />
        </div>
      </div>

      <div v-if="filteredDesigns.length === 0" class="ksd-empty-box">
        <p>Belum ada data desain tersimpan.</p>
        <button type="button" class="btn-primary-gold" @click="openAdminCanvas()">
          Buat Desain Baru di Kanvas
        </button>
      </div>

      <div v-else class="designs-grid">
        <article v-for="design in filteredDesigns" :key="design.id" class="design-card">
          <!-- Mini Night-Mode 2D Stage Thumbnail -->
          <div class="design-thumb-stage" @click="openPreviewDesign(design)">
            <div class="thumb-scale-board" :style="getPreviewScaleStyle(design.elements, 310, 170)">
              <div
                v-for="el in design.elements || []"
                :key="el.uid"
                class="thumb-el"
                :style="{
                  left: `${el.x}px`,
                  top: `${el.y}px`,
                  width: `${el.width}px`,
                  height: `${el.height}px`,
                  zIndex: el.zIndex || 1,
                  transform: `rotate(${el.rotation || 0}deg)`
                }"
              >
                <img v-if="el.customImage" :src="el.customImage" alt="" class="w-full h-full object-contain" />
                <div v-else class="w-full h-full" v-html="getComponentSvg(el.type, el.color)"></div>
              </div>
            </div>
            <span :class="['owner-badge', design.ownerType]">
              {{ design.ownerType === 'admin' ? 'Admin Studio' : 'Client' }}
            </span>
          </div>

          <div class="design-card-body">
            <div class="design-head-row">
              <h3>{{ design.title || 'Desain Pelaminan Tanpa Judul' }}</h3>
              <span class="design-date">{{ formatDate(design.updatedAt || design.savedAt) }}</span>
            </div>

            <p class="design-owner-line">
              Pemilik: <strong>{{ design.ownerName || 'Klien Website' }}</strong>
              <span v-if="design.bookingCode" class="booking-chip">{{ design.bookingCode }}</span>
            </p>

            <div class="design-stats-row">
              <span>{{ (design.elements || []).length }} Elemen</span>
              <span>Panjang: <strong>{{ getDesignTotalLength(design.elements) }} cm</strong></span>
            </div>

            <div class="design-card-actions">
              <button type="button" class="btn-edit-canvas" @click="openAdminCanvas(design.id)">
                ✎ Edit di Kanvas
              </button>
              <button type="button" class="btn-card-edit" @click="openPreviewDesign(design)">
                Preview
              </button>
              <button type="button" class="btn-card-edit" @click="duplicateDesign(design)">
                Duplikat
              </button>
              <button type="button" class="btn-card-del" @click="deleteDesign(design)">
                Hapus
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- ==================== MODAL TAMBAH / EDIT KOMPONEN ==================== -->
    <div v-if="showCompModal" class="ksd-modal-backdrop" @click.self="showCompModal = false">
      <div class="ksd-modal">
        <div class="ksd-modal-header">
          <div>
            <span class="ksd-eyebrow">KOMPONEN 2D</span>
            <h2>{{ editingCompId ? 'Edit Komponen Dekorasi' : 'Tambah Komponen Baru' }}</h2>
          </div>
          <button type="button" class="btn-close" @click="showCompModal = false">✕</button>
        </div>

        <form class="ksd-modal-form" @submit.prevent="saveComponent">
          <div class="form-group">
            <label>Nama Komponen <span class="req">*</span></label>
            <input v-model="compForm.name" type="text" class="ksd-input" placeholder="Misal: Gebyok Ukir Jawa" required />
          </div>

          <div class="form-group">
            <label>Kategori <span class="req">*</span></label>
            <select v-model="compForm.category" class="ksd-input">
              <option value="Bunga">Bunga</option>
              <option value="Backdrop">Backdrop</option>
              <option value="Properti">Properti</option>
            </select>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label>Lebar Default (cm)</label>
              <input v-model.number="compForm.width" type="number" min="1" max="2000" class="ksd-input" />
            </div>
            <div class="form-group">
              <label>Tinggi Default (cm)</label>
              <input v-model.number="compForm.height" type="number" min="1" max="2000" class="ksd-input" />
            </div>
          </div>

          <div class="form-group">
            <label>Jumlah Part (Maks. per Project) <span class="req">*</span></label>
            <input v-model.number="compForm.maxParts" type="number" min="1" max="999" class="ksd-input" required />
            <small class="field-hint">Batasan berapa banyak komponen ini dapat dimasukkan ke dalam satu project.</small>
          </div>

          <div class="form-group">
            <label class="block-check-row">
              <input
                type="checkbox"
                :checked="compForm.isActive === false"
                @change="compForm.isActive = !$event.target.checked"
              />
              <span>Blokir komponen ini agar tidak tampil di canvas website</span>
            </label>
          </div>

          <div class="form-group">
            <label>Bentuk Visual Bawaan (jika tanpa gambar upload)</label>
            <select v-model="compForm.type" class="ksd-input">
              <option value="gunungan">Gebyok / Gunungan</option>
              <option value="backdrop_panel">Panel Backdrop</option>
              <option value="tirai_emerald">Tirai Drapery</option>
              <option value="bunga_tengah">Rangkaian Bunga Utama</option>
              <option value="standing_flower">Standing Flower Pilar</option>
              <option value="sofa_pengantin">Sofa Pengantin</option>
              <option value="kursi_vip">Kursi Orang Tua / VIP</option>
              <option value="lighting_spot">Lampu Sorot Panggung</option>
            </select>
          </div>

          <div class="form-group">
            <label>Upload Gambar Komponen (Opsional, PNG/JPG)</label>
            <div class="upload-row">
              <label class="btn-upload-file">
                Upload Gambar
                <input type="file" accept="image/*" class="hidden-file" @change="handleCompImageUpload" />
              </label>
              <span class="upload-hint">
                {{ compForm.customImage ? 'Gambar kustom terpilih' : 'Menggunakan ikon vektor bawaan' }}
              </span>
              <button v-if="compForm.customImage" type="button" class="btn-link-red" @click="compForm.customImage = ''">
                Hapus Gambar
              </button>
            </div>
          </div>

          <div class="ksd-modal-footer">
            <button type="button" class="btn-secondary-light" @click="showCompModal = false">Batal</button>
            <button type="submit" class="btn-primary-gold">
              {{ editingCompId ? 'Simpan Perubahan' : 'Tambahkan Komponen' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ==================== MODAL PREVIEW DESAIN ==================== -->
    <div v-if="previewDesign" class="ksd-modal-backdrop" @click.self="previewDesign = null">
      <div class="ksd-preview-modal">
        <div class="ksd-modal-header">
          <div>
            <span class="ksd-eyebrow">DETAIL DESAIN 2D</span>
            <h2>{{ previewDesign.title }} ({{ previewDesign.ownerName }})</h2>
          </div>
          <button type="button" class="btn-close" @click="previewDesign = null">✕</button>
        </div>

        <div class="preview-stage-wrap">
          <div class="preview-stage-board">
            <div v-if="!previewDesign.elements || previewDesign.elements.length === 0" class="preview-empty-msg">
              Desain ini belum memiliki elemen.
            </div>
            <div
              v-else
              class="preview-scale-layer"
              :style="getPreviewScaleStyle(previewDesign.elements, 820, 460)"
            >
              <div
                v-for="el in previewDesign.elements || []"
                :key="'pv-' + el.uid"
                class="pv-el"
                :style="{
                  left: `${el.x}px`,
                  top: `${el.y}px`,
                  width: `${el.width}px`,
                  height: `${el.height}px`,
                  zIndex: el.zIndex || 1,
                  transform: `rotate(${el.rotation || 0}deg)`
                }"
              >
                <img v-if="el.customImage" :src="el.customImage" alt="" class="w-full h-full object-contain" />
                <div v-else class="w-full h-full" v-html="getComponentSvg(el.type, el.color)"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="preview-footer-bar">
          <div>
            <span>
              Total {{ (previewDesign.elements || []).length }} elemen • Panjang Total:
              <strong>{{ getDesignTotalLength(previewDesign.elements) }} cm</strong>
            </span>
          </div>
          <div class="flex gap-2">
            <button type="button" class="btn-secondary-light" @click="previewDesign = null">Tutup</button>
            <button type="button" class="btn-primary-gold" @click="openAdminCanvas(previewDesign.id)">
              ✎ Edit Desain Ini di Kanvas
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import selfDesignService from '../../services/selfDesignService';

const router = useRouter();

const toast = ref(null);
const showToast = (message, type = 'success') => {
  toast.value = { message, type };
  setTimeout(() => {
    toast.value = null;
  }, 3200);
};

const mainTab = ref('components'); // 'components' | 'designs'
const compCategoryFilter = ref('Semua');
const compSearch = ref('');
const designOwnerFilter = ref('all'); // 'all' | 'client' | 'admin'
const designSearch = ref('');
const previewDesign = ref(null);

const componentsList = ref([]);
const savedDesigns = ref([]);

const categoryCounts = computed(() => {
  const counts = { Bunga: 0, Backdrop: 0, Properti: 0 };
  componentsList.value.forEach((c) => {
    if (counts[c.category] !== undefined) counts[c.category]++;
  });
  return counts;
});

const filteredComponents = computed(() => {
  return componentsList.value.filter((c) => {
    const matchCat = compCategoryFilter.value === 'Semua' || c.category === compCategoryFilter.value;
    const matchSearch = !compSearch.value.trim() || c.name.toLowerCase().includes(compSearch.value.toLowerCase());
    return matchCat && matchSearch;
  });
});

const filteredDesigns = computed(() => {
  return savedDesigns.value.filter((d) => {
    const matchOwner = designOwnerFilter.value === 'all' || d.ownerType === designOwnerFilter.value;
    const q = designSearch.value.toLowerCase().trim();
    const matchSearch = !q || (d.title || '').toLowerCase().includes(q) || (d.ownerName || '').toLowerCase().includes(q);
    return matchOwner && matchSearch;
  });
});

const averageDesignPrice = computed(() => {
  if (savedDesigns.value.length === 0) return 0;
  const total = savedDesigns.value.reduce((sum, d) => sum + (Number(d.estimatedTotal) || 0), 0);
  return Math.round(total / savedDesigns.value.length);
});

const formatRupiah = (val) => `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;
const formatDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Component Modal
const showCompModal = ref(false);
const editingCompId = ref(null);
const compForm = ref({
  name: '',
  category: 'Bunga',
  type: 'bunga_tengah',
  width: 160,
  height: 100,
  maxParts: 1,
  isActive: true,
  price: 500000,
  defaultColor: '#FBCFE8',
  customImage: '',
});

const openCreateComponent = () => {
  editingCompId.value = null;
  compForm.value = {
    name: '',
    category: 'Bunga',
    type: 'bunga_tengah',
    width: 160,
    height: 100,
    maxParts: 1,
    isActive: true,
    price: 500000,
    defaultColor: '#FBCFE8',
    customImage: '',
  };
  showCompModal.value = true;
};

const openEditComponent = (comp) => {
  editingCompId.value = comp.id;
  compForm.value = {
    ...comp,
    maxParts: Math.max(1, Number(comp.maxParts) || 1),
    isActive: comp.isActive !== false,
  };
  showCompModal.value = true;
};

const handleCompImageUpload = (event) => {
  const file = event.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    compForm.value.customImage = e.target.result;
  };
  reader.readAsDataURL(file);
};

const saveComponent = async () => {
  if (!compForm.value.name.trim()) return;
  try {
    const payload = {
      name: compForm.value.name.trim(),
      category: compForm.value.category,
      type: compForm.value.type,
      width: Number(compForm.value.width) || 160,
      height: Number(compForm.value.height) || 100,
      maxParts: Math.max(1, parseInt(compForm.value.maxParts, 10) || 1),
      isActive: compForm.value.isActive !== false,
      defaultColor: compForm.value.defaultColor || '#D4AF6B',
      customImage: compForm.value.customImage || '',
    };
    if (editingCompId.value) {
      await selfDesignService.adminUpdateComponent(editingCompId.value, payload);
      showToast(`Komponen "${payload.name}" berhasil diperbarui di database!`);
    } else {
      await selfDesignService.adminCreateComponent(payload);
      showToast(`Komponen "${payload.name}" ditambahkan ke database!`);
    }
    await fetchComponentsFromBackend();
    showCompModal.value = false;
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menyimpan komponen.', 'warning');
  }
};

const toggleComponentActive = async (comp) => {
  const nextActive = comp.isActive === false;
  try {
    await selfDesignService.adminUpdateComponent(comp.id, { isActive: nextActive });
    comp.isActive = nextActive;
    showToast(
      `Komponen "${comp.name}" ${nextActive ? 'diaktifkan kembali ke canvas website' : 'diblokir dari canvas website'}.`,
      nextActive ? 'success' : 'warning'
    );
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal mengubah status komponen.', 'warning');
  }
};

const deleteComponent = async (comp) => {
  try {
    await selfDesignService.adminDeleteComponent(comp.id);
    componentsList.value = componentsList.value.filter((c) => c.id !== comp.id);
    showToast(`Komponen "${comp.name}" dihapus dari database.`, 'warning');
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menghapus komponen.', 'warning');
  }
};

// Designs Management
const openAdminCanvas = (designId = null) => {
  const query = { mode: 'admin' };
  if (designId) query.designId = designId;
  router.push({ path: '/self-design', query });
};

const openPreviewDesign = (design) => {
  previewDesign.value = design;
};

const isBackdropElement = (el) => {
  if (!el) return false;
  if (el.category) return el.category === 'Backdrop';
  const matched = componentsList.value.find((c) => {
    const cid = String(c?._id || c?.id || '');
    if (el.componentId && cid) return cid === String(el.componentId);
    return c.type === el.type && c.name === el.name;
  });
  if (matched?.category) return matched.category === 'Backdrop';
  return el.type === 'gunungan' || el.type === 'backdrop_panel' || el.type === 'tirai_emerald';
};

const getDesignTotalLength = (elementsList = []) => {
  const list = (Array.isArray(elementsList) ? elementsList : []).filter(isBackdropElement);
  if (!list.length) return 0;
  let minX = Infinity;
  let maxX = -Infinity;
  list.forEach((el) => {
    const x = Number(el.x) || 0;
    const w = Number(el.width) || 0;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x + w);
  });
  return Math.max(0, Math.round(maxX - minX));
};

const getPreviewScaleStyle = (elementsList = [], targetW = 820, targetH = 460) => {
  const list = Array.isArray(elementsList) ? elementsList : [];
  if (!list.length) {
    return { transform: 'scale(1)', transformOrigin: 'top left' };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = 0;
  let maxY = 0;
  list.forEach((el) => {
    const x = Number(el.x) || 0;
    const y = Number(el.y) || 0;
    const w = Number(el.width) || 120;
    const h = Number(el.height) || 100;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  });
  const padding = 20;
  const contentW = Math.max(1, maxX - Math.min(0, minX) + padding * 2);
  const contentH = Math.max(1, maxY - Math.min(0, minY) + padding * 2);
  const scale = Math.min(1, (targetW - 20) / contentW, (targetH - 20) / contentH);
  const offsetX = Math.round((targetW - contentW * scale) / 2 - Math.min(0, minX) * scale + padding * scale);
  const offsetY = Math.round((targetH - contentH * scale) / 2 - Math.min(0, minY) * scale + padding * scale);
  return {
    transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
    transformOrigin: 'top left',
  };
};

const duplicateDesign = async (design) => {
  try {
    await selfDesignService.adminDuplicateDesign(design.id);
    await fetchDesignsFromBackend();
    showToast('Desain berhasil diduplikat!');
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menduplikat desain.', 'warning');
  }
};

const deleteDesign = async (design) => {
  try {
    await selfDesignService.adminDeleteDesign(design.id);
    savedDesigns.value = savedDesigns.value.filter((d) => d.id !== design.id);
    showToast(`Desain "${design.title}" telah dihapus.`, 'warning');
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menghapus desain.', 'warning');
  }
};

const getComponentSvg = (type, color = '#D4AF6B') => {
  switch (type) {
    case 'gunungan':
      return `<svg viewBox="0 0 200 130" width="100%" height="100%" preserveAspectRatio="none"><polygon points="100,6 56,120 144,120" fill="${color}" stroke="#FCE7A2" stroke-width="2"/><polygon points="62,32 32,120 92,120" fill="${color}" opacity="0.88" stroke="#FCE7A2" stroke-width="1.5"/><polygon points="138,32 108,120 168,120" fill="${color}" opacity="0.88" stroke="#FCE7A2" stroke-width="1.5"/></svg>`;
    case 'backdrop_panel':
      return `<svg viewBox="0 0 220 130" width="100%" height="100%" preserveAspectRatio="none"><rect x="6" y="16" width="60" height="108" rx="4" fill="${color}" opacity="0.9" stroke="#D4AF6B" stroke-width="1.5"/><rect x="74" y="6" width="72" height="118" rx="4" fill="${color}" stroke="#D4AF6B" stroke-width="2"/><rect x="154" y="16" width="60" height="108" rx="4" fill="${color}" opacity="0.9" stroke="#D4AF6B" stroke-width="1.5"/></svg>`;
    case 'tirai_emerald':
      return `<svg viewBox="0 0 140 120" width="100%" height="100%" preserveAspectRatio="none"><path d="M8,10 Q48,65 132,16 L132,110 L8,110 Z" fill="${color}" stroke="#4ADE80" stroke-opacity="0.35" stroke-width="1.5"/></svg>`;
    case 'bunga_tengah':
      return `<svg viewBox="0 0 180 80" width="100%" height="100%"><circle cx="40" cy="46" r="18" fill="${color}"/><circle cx="68" cy="36" r="22" fill="#FFF1F2"/><circle cx="95" cy="32" r="24" fill="#FDE68A"/><circle cx="122" cy="38" r="21" fill="#FFF1F2"/><circle cx="146" cy="48" r="17" fill="${color}"/></svg>`;
    case 'standing_flower':
      return `<svg viewBox="0 0 80 130" width="100%" height="100%"><rect x="34" y="54" width="12" height="68" rx="3" fill="#D4AF6B"/><circle cx="40" cy="34" r="22" fill="${color}"/><circle cx="30" cy="44" r="14" fill="#FFF1F2"/><circle cx="50" cy="44" r="14" fill="#FDE68A"/></svg>`;
    case 'sofa_pengantin':
      return `<svg viewBox="0 0 140 70" width="100%" height="100%"><rect x="14" y="14" width="112" height="36" rx="14" fill="${color}" stroke="#D4AF6B" stroke-width="2"/><rect x="8" y="34" width="124" height="22" rx="8" fill="${color}" stroke="#D4AF6B" stroke-width="2"/></svg>`;
    case 'kursi_vip':
      return `<svg viewBox="0 0 70 70" width="100%" height="100%"><rect x="14" y="12" width="42" height="28" rx="10" fill="${color}" stroke="#D4AF6B" stroke-width="2"/><rect x="10" y="34" width="50" height="18" rx="6" fill="${color}" stroke="#D4AF6B" stroke-width="2"/></svg>`;
    default:
      return `<svg viewBox="0 0 70 70" width="100%" height="100%"><polygon points="35,10 12,58 58,58" fill="${color}" opacity="0.35"/><circle cx="35" cy="14" r="9" fill="${color}" stroke="#FFF" stroke-width="1.5"/></svg>`;
  }
};

const fetchComponentsFromBackend = async () => {
  try {
    const res = await selfDesignService.adminGetComponents();
    const list = Array.isArray(res?.data) ? res.data : [];
    componentsList.value = list.map((c) => ({ ...c, id: c._id || c.id }));
  } catch {
    componentsList.value = [];
  }
};

const fetchDesignsFromBackend = async () => {
  try {
    const res = await selfDesignService.adminGetDesigns();
    const list = Array.isArray(res?.data) ? res.data : [];
    savedDesigns.value = list.map((d) => ({ ...d, id: d._id || d.id }));
  } catch {
    savedDesigns.value = [];
  }
};

onMounted(async () => {
  localStorage.removeItem('kalila_selfdesign_components');
  localStorage.removeItem('kalila_saved_designs');
  localStorage.removeItem('kalila_self_design_draft');
  await Promise.all([fetchComponentsFromBackend(), fetchDesignsFromBackend()]);
});
</script>

<style scoped>
.ksd-container {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #1e293b;
  padding: 8px 4px 60px;
}

.ksd-toast {
  position: fixed;
  top: 24px;
  right: 24px;
  z-index: 9999;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
}
.ksd-toast.success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
.ksd-toast.warning { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }

.ksd-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  margin-bottom: 22px;
  flex-wrap: wrap;
}
.ksd-eyebrow {
  display: block;
  font-size: 11px;
  letter-spacing: 1.5px;
  color: #6366f1;
  font-weight: 700;
  margin-bottom: 4px;
}
.ksd-title { font-size: 26px; font-weight: 800; color: #0f172a; margin: 0 0 6px; }
.ksd-subtitle { font-size: 13px; color: #64748b; margin: 0; max-width: 680px; }

.ksd-header-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.btn-secondary-dark {
  display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 10px;
  border: none; background: #0f172a; color: #ffffff; font-size: 13px; font-weight: 700; cursor: pointer;
}
.btn-secondary-dark:hover { background: #1e293b; }
.btn-primary-gold {
  display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 10px;
  border: none; background: linear-gradient(135deg, #c59b61, #a67c46); color: #ffffff;
  font-size: 13px; font-weight: 700; cursor: pointer;
}
.btn-primary-gold:hover { filter: brightness(1.06); }

/* STATS */
.ksd-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
  margin-bottom: 22px;
}
.ksd-stat-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 14px;
}
.stat-icon {
  width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center;
  font-weight: 800; font-size: 16px; flex-shrink: 0;
}
.stat-icon.indigo { background: #eef2ff; color: #4f46e5; }
.stat-icon.pink { background: #fdf2f8; color: #db2777; }
.stat-icon.gold { background: #fef3c7; color: #b45309; }
.stat-icon.emerald { background: #ecfdf5; color: #059669; }
.stat-label { display: block; font-size: 11px; color: #64748b; font-weight: 600; }
.stat-value { font-size: 18px; font-weight: 800; color: #0f172a; }

/* MAIN TABS */
.ksd-main-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 10px;
}
.main-tab-btn {
  padding: 9px 18px;
  border-radius: 9px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #475569;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}
.main-tab-btn.active { background: #0f172a; color: #ffffff; border-color: #0f172a; }

/* TOOLBAR */
.ksd-panel {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
}
.ksd-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}
.cat-filter-pills { display: flex; gap: 8px; flex-wrap: wrap; }
.cat-pill {
  display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px;
  border-radius: 999px; border: 1px solid #cbd5e1; background: #f8fafc;
  color: #334155; font-size: 12px; font-weight: 600; cursor: pointer;
}
.cat-pill.active { background: #4f46e5; color: #ffffff; border-color: #4f46e5; }
.pill-count { font-size: 11px; opacity: 0.85; }
.search-input {
  padding: 8px 14px; border-radius: 9px; border: 1px solid #cbd5e1;
  font-size: 13px; min-width: 240px;
}

.ksd-empty-box {
  padding: 48px 20px;
  text-align: center;
  color: #64748b;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

/* COMPONENT CARDS */
.comp-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 16px;
}
.comp-card {
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  background: #ffffff;
  transition: transform 0.15s, box-shadow 0.15s;
}
.comp-card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08); }
.comp-card.inactive { opacity: 0.58; }

.comp-preview-box {
  position: relative;
  height: 130px;
  background: #17151a;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.comp-custom-img { max-width: 100%; max-height: 100%; object-fit: contain; }
.comp-svg-box { width: 120px; height: 90px; }
.comp-cat-badge {
  position: absolute; top: 10px; left: 10px; padding: 3px 9px; border-radius: 999px;
  font-size: 10px; font-weight: 700; color: #ffffff;
}
.comp-cat-badge.bunga { background: #db2777; }
.comp-cat-badge.backdrop { background: #b45309; }
.comp-cat-badge.properti { background: #4f46e5; }
.comp-blocked-badge {
  position: absolute; top: 10px; right: 10px; padding: 3px 9px; border-radius: 999px;
  font-size: 10px; font-weight: 700; color: #ffffff; background: #dc2626;
}

.comp-card-body { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.comp-title-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.comp-title-row h3 { margin: 0; font-size: 14px; font-weight: 700; color: #0f172a; }

.mini-switch { position: relative; display: inline-block; width: 34px; height: 18px; flex-shrink: 0; }
.mini-switch input { opacity: 0; width: 0; height: 0; }
.slider {
  position: absolute; cursor: pointer; inset: 0; background-color: #cbd5e1; border-radius: 999px; transition: .2s;
}
.slider:before {
  position: absolute; content: ""; height: 14px; width: 14px; left: 2px; bottom: 2px;
  background-color: white; border-radius: 50%; transition: .2s;
}
input:checked + .slider { background-color: #10b981; }
input:checked + .slider:before { transform: translateX(16px); }

.comp-meta-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; color: #64748b; }
.comp-part-badge {
  background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;
  padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700;
}
.comp-price { color: #b45309; font-weight: 700; }
.comp-card-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.comp-card-actions-3 { grid-template-columns: 1fr 1fr 1fr; }
.btn-card-block {
  padding: 7px 10px; border-radius: 8px; border: 1px solid #fed7aa; background: #fff7ed;
  color: #c2410c; font-size: 12px; font-weight: 600; cursor: pointer;
}
.btn-card-block:hover { background: #ffedd5; }
.btn-card-unblock {
  padding: 7px 10px; border-radius: 8px; border: 1px solid #bbf7d0; background: #f0fdf4;
  color: #15803d; font-size: 12px; font-weight: 600; cursor: pointer;
}
.btn-card-unblock:hover { background: #dcfce7; }
.field-hint { font-size: 11px; color: #64748b; margin-top: 2px; display: block; }
.block-check-row {
  display: flex; align-items: center; gap: 8px; font-size: 13px; color: #334155; cursor: pointer;
}

/* DESIGNS GRID */
.designs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 18px;
}
.design-card {
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  background: #ffffff;
}
.design-thumb-stage {
  position: relative;
  height: 170px;
  background: #141316;
  background-image:
    linear-gradient(to right, rgba(223, 186, 115, 0.08) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(223, 186, 115, 0.08) 1px, transparent 1px);
  background-size: 18px 18px;
  overflow: hidden;
  cursor: pointer;
}
.thumb-scale-board {
  position: relative;
  width: 820px;
  height: 460px;
  transform: scale(0.36);
  transform-origin: top left;
  pointer-events: none;
}
.thumb-el { position: absolute; }
.owner-badge {
  position: absolute; top: 10px; right: 10px; padding: 3px 9px; border-radius: 999px;
  font-size: 10px; font-weight: 700; color: #ffffff;
}
.owner-badge.client { background: #2563eb; }
.owner-badge.admin { background: #b45309; }

.design-card-body { padding: 14px; display: flex; flex-direction: column; gap: 8px; }
.design-head-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.design-head-row h3 { margin: 0; font-size: 14px; font-weight: 700; color: #0f172a; }
.design-date { font-size: 11px; color: #64748b; white-space: nowrap; }
.design-owner-line { margin: 0; font-size: 12px; color: #475569; }
.booking-chip {
  margin-left: 6px; padding: 2px 6px; border-radius: 4px; background: #f1f5f9; font-size: 10px; font-weight: 700;
}
.design-stats-row { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; }
.design-card-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }

.btn-edit-canvas {
  flex: 1; padding: 7px 10px; border-radius: 8px; border: none; background: #0f172a;
  color: #ffffff; font-size: 11px; font-weight: 700; cursor: pointer;
}
.btn-edit-canvas:hover { background: #1e293b; }
.btn-card-edit {
  padding: 7px 10px; border-radius: 8px; border: 1px solid #cbd5e1; background: #ffffff;
  color: #334155; font-size: 11px; font-weight: 600; cursor: pointer;
}
.btn-card-del {
  padding: 7px 10px; border-radius: 8px; border: 1px solid #fecaca; background: #fef2f2;
  color: #dc2626; font-size: 11px; font-weight: 600; cursor: pointer;
}

/* MODALS */
.ksd-modal-backdrop {
  position: fixed; inset: 0; z-index: 9999; background: rgba(15, 23, 42, 0.55); backdrop-filter: blur(4px);
  display: grid; place-items: center; padding: 20px;
}
.ksd-modal {
  width: 100%; max-width: 520px; background: #ffffff; border-radius: 16px; overflow: hidden;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
}
.ksd-preview-modal {
  width: 100%; max-width: 880px; background: #ffffff; border-radius: 16px; overflow: hidden;
}
.ksd-modal-header {
  padding: 16px 20px; border-bottom: 1px solid #e2e8f0;
  display: flex; justify-content: space-between; align-items: center;
}
.ksd-modal-header h2 { margin: 0; font-size: 17px; font-weight: 800; color: #0f172a; }
.btn-close { border: none; background: transparent; font-size: 18px; color: #64748b; cursor: pointer; }

.ksd-modal-form { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
.form-group { display: flex; flex-direction: column; gap: 5px; }
.form-group label { font-size: 12px; font-weight: 700; color: #334155; }
.req { color: #ef4444; }
.form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.form-row-3 { display: grid; grid-template-columns: 1fr 1fr 90px; gap: 12px; }
.ksd-input { padding: 9px 11px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; }
.ksd-color-input { width: 100%; height: 38px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 2px; cursor: pointer; }
.upload-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.btn-upload-file {
  padding: 7px 12px; border-radius: 8px; background: #0f172a; color: #ffffff;
  font-size: 12px; font-weight: 600; cursor: pointer;
}
.hidden-file { display: none; }
.upload-hint { font-size: 12px; color: #64748b; }
.btn-link-red { border: none; background: transparent; color: #dc2626; font-size: 12px; font-weight: 600; cursor: pointer; }
.ksd-modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding-top: 8px; border-top: 1px solid #f1f5f9; }
.btn-secondary-light {
  padding: 9px 16px; border-radius: 9px; border: 1px solid #cbd5e1; background: #ffffff;
  color: #334155; font-size: 13px; font-weight: 600; cursor: pointer;
}

.preview-stage-wrap { padding: 18px; background: #0f0e0f; display: flex; justify-content: center; overflow: auto; }
.preview-stage-board {
  position: relative; width: 820px; height: 460px; background: #141316;
  background-image:
    linear-gradient(to right, rgba(223, 186, 115, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(223, 186, 115, 0.06) 1px, transparent 1px);
  background-size: 28px 28px;
  border: 1px solid rgba(223, 186, 115, 0.25); border-radius: 12px; overflow: hidden; flex-shrink: 0;
}
.preview-scale-layer { position: relative; width: 100%; height: 100%; }
.preview-empty-msg {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
  color: #a8a29e; font-size: 13px;
}
.pv-el { position: absolute; }
.preview-footer-bar {
  padding: 14px 20px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center;
}
</style>
