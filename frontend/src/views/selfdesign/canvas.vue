<template>
  <div class="sd-shell">
    <!-- Toast Notification -->
    <Transition name="fade">
      <div v-if="toastMsg" :class="['sd-toast', toastMsg.type]">
        <span>{{ toastMsg.text }}</span>
      </div>
    </Transition>

    <!-- ==================== TOP HEADER BAR ==================== -->
    <header class="sd-topbar">
      <div class="sd-topbar-left">
        <router-link to="/" class="sd-brand">
          <img :src="logoImg" alt="Kalila" class="sd-logo-img" />
        </router-link>

        <router-link :to="isAdminMode ? '/admin' : '/'" class="sd-back-link">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 12H5m7-7-7 7 7 7" />
          </svg>
          <span>{{ isAdminMode ? 'Kembali ke Dashboard' : 'Kembali ke Beranda' }}</span>
        </router-link>
      </div>

      <div class="sd-topbar-right">
        <div class="sd-user-pill">
          <span class="user-avatar-dot">{{ userInitials }}</span>
          <span>{{ userName }}</span>
        </div>
      </div>
    </header>

    <!-- ==================== MAIN 3-PANE WORKSPACE ==================== -->
    <div class="sd-workspace">
      <!-- 1. LEFT SIDEBAR -->
      <aside class="sd-left-sidebar">
        <div class="sd-sidebar-intro">
          <div class="intro-title-row">
            <span class="spark-icon">✦</span>
            <h1>Self Design</h1>
          </div>
          <p>Atur dekorasi sesuai imajinasi Anda</p>
        </div>

        <nav class="sd-sidebar-nav">
          <button
            type="button"
            :class="['sd-nav-btn', { active: activeLeftTool === 'elements' }]"
            @click="activeLeftTool = 'elements'"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" rx="1.2" />
              <rect x="14" y="3" width="7" height="7" rx="1.2" />
              <rect x="3" y="14" width="7" height="7" rx="1.2" />
              <rect x="14" y="14" width="7" height="7" rx="1.2" />
            </svg>
            <span>Tambah Elemen</span>
          </button>

          <button
            type="button"
            :class="['sd-nav-btn', { active: activeLeftTool === 'properties' }]"
            @click="activeLeftTool = 'properties'"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="1" y1="14" x2="7" y2="14" />
              <line x1="9" y1="8" x2="15" y2="8" />
              <line x1="17" y1="16" x2="23" y2="16" />
            </svg>
            <span>Atur Properti</span>
          </button>

          <div class="undo-redo-row">
            <button
              type="button"
              class="sd-nav-btn half"
              :disabled="historyIndex <= 0"
              title="Undo (Ctrl+Z)"
              @click="undo"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 14L4 9l5-5" />
                <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
              </svg>
              <span>Undo</span>
            </button>
            <button
              type="button"
              class="sd-nav-btn half"
              :disabled="historyIndex >= historyStack.length - 1"
              title="Redo (Ctrl+Y)"
              @click="redo"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M15 14l5-5-5-5" />
                <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
              </svg>
              <span>Redo</span>
            </button>
          </div>

          <button type="button" class="sd-nav-btn danger-hover" @click="resetCanvas">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>Reset Canvas</span>
          </button>
        </nav>

        <!-- Decorative Bottom Gold Ornament -->
        <div class="sd-sidebar-ornament" aria-hidden="true">
          <svg viewBox="0 0 180 120" fill="none" class="w-full opacity-20">
            <path d="M10 115C30 75 65 55 110 55M25 115C45 88 70 78 98 82M15 95C18 65 40 35 78 20" stroke="#DFBA73" stroke-width="1.2" />
            <circle cx="110" cy="55" r="3" fill="#DFBA73" />
            <circle cx="78" cy="20" r="2.5" fill="#DFBA73" />
          </svg>
        </div>
      </aside>

      <!-- 2. CENTER NIGHT-MODE CANVAS AREA -->
      <main class="sd-center-stage">
        <!-- Canvas Top Toolbar -->
        <div class="sd-canvas-toolbar">
          <div class="toolbar-left-controls">
            <select v-model.number="zoomLevel" class="zoom-select">
              <option :value="50">50%</option>
              <option :value="75">75%</option>
              <option :value="100">100%</option>
              <option :value="125">125%</option>
              <option :value="150">150%</option>
            </select>

            <div class="zoom-btn-group">
              <button type="button" class="icon-ctrl-btn" title="Perbesar" @click="adjustZoom(25)">+</button>
              <button type="button" class="icon-ctrl-btn" title="Perkecil" @click="adjustZoom(-25)">−</button>
            </div>

            <div class="toolbar-divider"></div>

            <label class="grid-toggle-pill">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="3" y1="9" x2="21" y2="9" />
                <line x1="3" y1="15" x2="21" y2="15" />
                <line x1="9" y1="3" x2="9" y2="21" />
                <line x1="15" y1="3" x2="15" y2="21" />
              </svg>
              <span>Tampilkan Grid</span>
              <input v-model="showGrid" type="checkbox" class="sr-only" />
              <span :class="['switch-track', { on: showGrid }]">
                <span class="switch-thumb"></span>
              </span>
            </label>
          </div>

          <button type="button" class="btn-save-design" @click="saveDesign">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span>Simpan Desain</span>
          </button>
        </div>

        <!-- Night-Mode Interactive Canvas Viewport -->
        <div class="sd-canvas-viewport" @mousedown.self="selectedId = null">
          <div
            ref="canvasBoardRef"
            :class="['sd-canvas-board', { 'with-grid': showGrid }]"
            :style="{
              transform: `scale(${zoomLevel / 100})`,
              transformOrigin: 'center center'
            }"
            @dragover.prevent
            @drop="handleDropOnCanvas"
            @mousedown.self="selectedId = null"
          >
            <!-- Empty State Hint -->
            <div v-if="elements.length === 0" class="canvas-empty-hint" @mousedown.self="selectedId = null">
              <p>Klik atau seret komponen dekorasi dari panel kanan ke area kanvas ini.</p>
            </div>

            <!-- Placed Elements -->
            <div
              v-for="el in elements"
              :key="el.uid"
              :class="['canvas-el', { selected: selectedId === el.uid }]"
              :style="{
                left: `${el.x}px`,
                top: `${el.y}px`,
                width: `${el.width}px`,
                height: `${el.height}px`,
                zIndex: el.zIndex,
                transform: `rotate(${el.rotation || 0}deg)`
              }"
              @mousedown.stop="startDrag($event, el)"
            >
              <!-- Inline SVG Visual or Custom Image -->
              <img v-if="el.customImage" :src="el.customImage" :alt="el.name" class="el-svg-wrap object-contain" />
              <div v-else class="el-svg-wrap" v-html="getComponentSvg(el.type, el.color)"></div>

              <!-- Selection Handles -->
              <template v-if="selectedId === el.uid">
                <span class="el-label-tag">{{ el.name }}</span>
                <span class="handle tl" @mousedown.stop="startResize($event, el, 'tl')"></span>
                <span class="handle tr" @mousedown.stop="startResize($event, el, 'tr')"></span>
                <span class="handle bl" @mousedown.stop="startResize($event, el, 'bl')"></span>
                <span class="handle br" @mousedown.stop="startResize($event, el, 'br')"></span>
              </template>
            </div>
          </div>
        </div>

        <!-- Bottom Footer Bar -->
        <footer class="sd-bottom-bar">
          <div class="bottom-info-group">
            <span class="info-title">Detail Desain</span>
            <span class="info-sep">|</span>
            <span class="info-meta">Jumlah Elemen : <strong>{{ elements.length }}</strong></span>
            <span class="info-sep">|</span>
            <span class="info-meta">Estimasi Harga : <strong class="price-gold">Rp {{ estimatedTotal.toLocaleString('id-ID') }}</strong></span>
          </div>

          <div class="bottom-cta-group">
            <button type="button" class="btn-preview-outline" @click="openPreviewModal">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>Preview Desain</span>
            </button>

            <button type="button" class="btn-confirm-gold" @click="proceedToConfirm">
              <span>Lanjut ke Konfirmasi</span>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-7-7 7 7-7 7" />
              </svg>
            </button>
          </div>
        </footer>
      </main>

      <!-- 3. RIGHT PANEL (KOMPONEN DEKORASI / PROPERTI ELEMEN) -->
      <aside class="sd-right-panel">
        <!-- MODE A: KOMPONEN DEKORASI -->
        <template v-if="activeLeftTool === 'elements'">
          <div class="right-panel-header">
            <h2>Komponen Dekorasi</h2>
            <div class="cat-tabs">
              <button
                v-for="cat in categories"
                :key="cat"
                type="button"
                :class="['cat-tab-btn', { active: activeCategory === cat }]"
                @click="activeCategory = cat"
              >
                {{ cat }}
              </button>
            </div>
          </div>

          <div class="components-grid">
            <div
              v-for="comp in filteredComponents"
              :key="comp.type"
              class="comp-card"
              draggable="true"
              @dragstart="handleDragStart($event, comp)"
              @click="addComponentToCanvas(comp)"
            >
              <img v-if="comp.customImage" :src="comp.customImage" :alt="comp.name" class="comp-thumb object-contain" />
              <div v-else class="comp-thumb" v-html="getComponentSvg(comp.type, comp.defaultColor)"></div>
              <div class="comp-meta">
                <span class="comp-name">{{ comp.name }}</span>
                <span class="comp-price">Rp {{ comp.price.toLocaleString('id-ID') }}</span>
              </div>
            </div>
          </div>
        </template>

        <!-- MODE B: ATUR PROPERTI ELEMEN TERPILIH -->
        <template v-else>
          <div class="right-panel-header">
            <h2>Atur Properti</h2>
            <p class="prop-sub">
              {{ selectedElement ? selectedElement.name : 'Pilih elemen di kanvas untuk mengatur properti' }}
            </p>
          </div>

          <div v-if="selectedElement" class="prop-body">
            <div class="prop-row-2">
              <div class="prop-field">
                <label>Posisi X</label>
                <input v-model.number="selectedElement.x" type="number" class="prop-input" @change="commitHistory" />
              </div>
              <div class="prop-field">
                <label>Posisi Y</label>
                <input v-model.number="selectedElement.y" type="number" class="prop-input" @change="commitHistory" />
              </div>
            </div>

            <div class="prop-row-2">
              <div class="prop-field">
                <label>Lebar (px)</label>
                <input v-model.number="selectedElement.width" type="number" min="40" class="prop-input" @change="commitHistory" />
              </div>
              <div class="prop-field">
                <label>Tinggi (px)</label>
                <input v-model.number="selectedElement.height" type="number" min="40" class="prop-input" @change="commitHistory" />
              </div>
            </div>

            <div class="prop-field">
              <label>Rotasi ({{ selectedElement.rotation || 0 }}°)</label>
              <input v-model.number="selectedElement.rotation" type="range" min="-180" max="180" class="prop-range" @change="commitHistory" />
            </div>

            <div class="prop-field">
              <label>Warna Aksen</label>
              <div class="prop-color-row">
                <input v-model="selectedElement.color" type="color" class="prop-color-input" @change="commitHistory" />
                <span class="color-hex">{{ selectedElement.color }}</span>
              </div>
            </div>

            <div class="prop-actions-grid">
              <button type="button" class="prop-act-btn" @click="changeLayer(1)">↑ Majukan</button>
              <button type="button" class="prop-act-btn" @click="changeLayer(-1)">↓ Mundurkan</button>
              <button type="button" class="prop-act-btn" @click="duplicateSelected">⧉ Duplikat</button>
              <button type="button" class="prop-act-btn del" @click="deleteSelected">✕ Hapus</button>
            </div>
          </div>

          <div v-else class="prop-empty">
            <span>Belum ada elemen dipilih.</span>
            <button type="button" class="btn-back-to-comp" @click="activeLeftTool = 'elements'">
              + Tambah Elemen
            </button>
          </div>
        </template>
      </aside>
    </div>

    <!-- ==================== POPUP PERINGATAN LOGIN ==================== -->
    <div v-if="showAccessGateModal" class="sd-modal-backdrop" @click.self="showAccessGateModal = false">
      <div class="sd-gate-modal">
        <div class="gate-icon-circle">🔒</div>
        <h3>Login Diperlukan</h3>
        <p>
          Untuk menggunakan fitur dan komponen Self Design, Anda <strong>wajib login akun</strong> terlebih dahulu.
        </p>
        <div class="gate-actions">
          <button type="button" class="btn-preview-outline" @click="showAccessGateModal = false">Tutup</button>
          <router-link to="/login" class="btn-confirm-gold">
            Login Akun →
          </router-link>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL PREVIEW DESAIN ==================== -->
    <div v-if="showPreviewModal" class="sd-modal-backdrop" @click.self="showPreviewModal = false">
      <div class="sd-modal-card">
        <div class="sd-modal-header">
          <div>
            <h3>Preview Desain Pelaminan 2D</h3>
            <p>{{ elements.length }} elemen · Estimasi Rp {{ estimatedTotal.toLocaleString('id-ID') }}</p>
          </div>
          <button type="button" class="modal-close-btn" @click="showPreviewModal = false">✕</button>
        </div>

        <div class="sd-preview-stage">
          <div class="sd-preview-board">
            <div
              v-for="el in elements"
              :key="'pv-' + el.uid"
              class="canvas-el"
              :style="{
                left: `${el.x}px`,
                top: `${el.y}px`,
                width: `${el.width}px`,
                height: `${el.height}px`,
                zIndex: el.zIndex,
                transform: `rotate(${el.rotation || 0}deg)`
              }"
            >
              <div class="el-svg-wrap" v-html="getComponentSvg(el.type, el.color)"></div>
            </div>
          </div>
        </div>

        <div class="sd-modal-footer">
          <button type="button" class="btn-preview-outline" @click="showPreviewModal = false">Tutup</button>
          <button type="button" class="btn-confirm-gold" @click="proceedToConfirm">Lanjut ke Booking →</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import logoImg from '../../assets/logo.png';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const isAdminMode = computed(() => route.query.mode === 'admin');
const editingDesignId = ref(route.query.designId || null);
const currentDesignTitle = ref('');

const userName = computed(() => authStore.userName || 'Klien Kalila');
const userInitials = computed(() => authStore.userInitials || 'KL');

const toastMsg = ref(null);
const showToast = (text, type = 'success') => {
  toastMsg.value = { text, type };
  setTimeout(() => {
    toastMsg.value = null;
  }, 3200);
};

const activeLeftTool = ref('elements'); // 'elements' | 'properties'
const activeCategory = ref('Semua');
const categories = ['Semua', 'Bunga', 'Backdrop', 'Properti'];
const zoomLevel = ref(100);
const showGrid = ref(true);
const showPreviewModal = ref(false);
const showAccessGateModal = ref(false);
const canvasBoardRef = ref(null);

const canUseSelfDesign = computed(() => isAdminMode.value || authStore.isAuthenticated);

const ensureDesignAccess = () => {
  if (canUseSelfDesign.value) return true;
  showAccessGateModal.value = true;
  return false;
};

const defaultCatalogComponents = [
  { type: 'gunungan', name: 'Gebyok Gunungan Emas', category: 'Backdrop', width: 220, height: 150, price: 2500000, defaultColor: '#D4AF6B' },
  { type: 'backdrop_panel', name: 'Panel Backdrop Klasik', category: 'Backdrop', width: 240, height: 140, price: 1500000, defaultColor: '#EAE4D7' },
  { type: 'tirai_emerald', name: 'Tirai Drapery Emerald', category: 'Backdrop', width: 150, height: 130, price: 850000, defaultColor: '#166534' },
  { type: 'bunga_tengah', name: 'Rangkaian Bunga Utama', category: 'Bunga', width: 200, height: 95, price: 1200000, defaultColor: '#FBCFE8' },
  { type: 'standing_flower', name: 'Standing Flower Pilar', category: 'Bunga', width: 85, height: 135, price: 450000, defaultColor: '#F9A8D4' },
  { type: 'sofa_pengantin', name: 'Sofa Pengantin Royal', category: 'Properti', width: 145, height: 75, price: 750000, defaultColor: '#FFFFFF' },
  { type: 'kursi_vip', name: 'Kursi Orang Tua VIP', category: 'Properti', width: 70, height: 70, price: 250000, defaultColor: '#F8FAFC' },
  { type: 'lighting_spot', name: 'Lampu Sorot Warm', category: 'Properti', width: 75, height: 75, price: 350000, defaultColor: '#FDE68A' },
];
const catalogComponents = ref(defaultCatalogComponents);

const filteredComponents = computed(() => {
  const activeOnly = catalogComponents.value.filter((c) => c.isActive !== false);
  if (activeCategory.value === 'Semua') return activeOnly;
  return activeOnly.filter((c) => c.category === activeCategory.value);
});

const elements = ref([]);
const selectedId = ref(null);
const selectedElement = computed(() => elements.value.find((e) => e.uid === selectedId.value) || null);
const estimatedTotal = computed(() => elements.value.reduce((sum, el) => sum + (Number(el.price) || 0), 0));

// Undo / Redo History
const historyStack = ref([JSON.stringify([])]);
const historyIndex = ref(0);

const commitHistory = () => {
  const snapshot = JSON.stringify(elements.value);
  if (historyStack.value[historyIndex.value] === snapshot) return;
  historyStack.value = historyStack.value.slice(0, historyIndex.value + 1);
  historyStack.value.push(snapshot);
  historyIndex.value = historyStack.value.length - 1;
};

const undo = () => {
  if (historyIndex.value <= 0) return;
  historyIndex.value--;
  elements.value = JSON.parse(historyStack.value[historyIndex.value]);
  selectedId.value = null;
};

const redo = () => {
  if (historyIndex.value >= historyStack.value.length - 1) return;
  historyIndex.value++;
  elements.value = JSON.parse(historyStack.value[historyIndex.value]);
  selectedId.value = null;
};

const adjustZoom = (delta) => {
  zoomLevel.value = Math.min(150, Math.max(50, zoomLevel.value + delta));
};

const addComponentToCanvas = (comp, xPos = null, yPos = null) => {
  if (!ensureDesignAccess()) return;
  const uid = `el-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const offset = (elements.value.length % 5) * 18;
  const newEl = {
    uid,
    type: comp.type,
    name: comp.name,
    price: comp.price,
    width: comp.width,
    height: comp.height,
    x: xPos !== null ? Math.max(0, Math.round(xPos - comp.width / 2)) : 260 + offset,
    y: yPos !== null ? Math.max(0, Math.round(yPos - comp.height / 2)) : 140 + offset,
    rotation: 0,
    color: comp.defaultColor,
    customImage: comp.customImage || '',
    zIndex: elements.value.length + 1,
  };
  elements.value.push(newEl);
  selectedId.value = uid;
  commitHistory();
};

let draggedCatalogItem = null;
const handleDragStart = (event, comp) => {
  draggedCatalogItem = comp;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy';
  }
};

const handleDropOnCanvas = (event) => {
  if (!ensureDesignAccess()) {
    draggedCatalogItem = null;
    return;
  }
  if (!draggedCatalogItem || !canvasBoardRef.value) return;
  const rect = canvasBoardRef.value.getBoundingClientRect();
  const scale = zoomLevel.value / 100;
  const x = (event.clientX - rect.left) / scale;
  const y = (event.clientY - rect.top) / scale;
  addComponentToCanvas(draggedCatalogItem, x, y);
  draggedCatalogItem = null;
};

// Drag & Resize Elements inside Canvas
const startDrag = (event, el) => {
  selectedId.value = el.uid;
  const startX = event.clientX;
  const startY = event.clientY;
  const origX = el.x;
  const origY = el.y;
  const scale = zoomLevel.value / 100;

  const onMove = (moveEvent) => {
    el.x = Math.round(origX + (moveEvent.clientX - startX) / scale);
    el.y = Math.round(origY + (moveEvent.clientY - startY) / scale);
  };
  const onUp = () => {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    commitHistory();
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
};

const startResize = (event, el, corner) => {
  const startX = event.clientX;
  const startY = event.clientY;
  const origW = el.width;
  const origH = el.height;
  const origX = el.x;
  const origY = el.y;
  const scale = zoomLevel.value / 100;

  const onMove = (moveEvent) => {
    const dx = (moveEvent.clientX - startX) / scale;
    const dy = (moveEvent.clientY - startY) / scale;
    if (corner.includes('r')) el.width = Math.max(40, Math.round(origW + dx));
    if (corner.includes('b')) el.height = Math.max(40, Math.round(origH + dy));
    if (corner.includes('l')) {
      const nextW = Math.max(40, Math.round(origW - dx));
      el.x = Math.round(origX + (origW - nextW));
      el.width = nextW;
    }
    if (corner.includes('t')) {
      const nextH = Math.max(40, Math.round(origH - dy));
      el.y = Math.round(origY + (origH - nextH));
      el.height = nextH;
    }
  };
  const onUp = () => {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    commitHistory();
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
};

const changeLayer = (delta) => {
  if (!selectedElement.value) return;
  selectedElement.value.zIndex = Math.max(1, (selectedElement.value.zIndex || 1) + delta);
  commitHistory();
};

const duplicateSelected = () => {
  if (!selectedElement.value) return;
  const copy = {
    ...selectedElement.value,
    uid: `el-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    x: selectedElement.value.x + 24,
    y: selectedElement.value.y + 24,
    zIndex: elements.value.length + 1,
  };
  elements.value.push(copy);
  selectedId.value = copy.uid;
  commitHistory();
};

const deleteSelected = () => {
  if (!selectedId.value) return;
  elements.value = elements.value.filter((e) => e.uid !== selectedId.value);
  selectedId.value = null;
  commitHistory();
};

const resetCanvas = () => {
  if (elements.value.length === 0) return;
  elements.value = [];
  selectedId.value = null;
  commitHistory();
  showToast('Kanvas berhasil direset.', 'warning');
};

const saveDesign = () => {
  const nowIso = new Date().toISOString();
  localStorage.setItem(
    'kalila_self_design_draft',
    JSON.stringify({
      elements: elements.value,
      estimatedTotal: estimatedTotal.value,
      savedAt: nowIso,
    })
  );

  // Sinkronkan juga ke daftar desain tersimpan (kalila_saved_designs) untuk Kelola Self Design Admin
  try {
    const rawList = localStorage.getItem('kalila_saved_designs');
    const list = rawList ? JSON.parse(rawList) : [];
    const safeList = Array.isArray(list) ? list : [];

    if (editingDesignId.value) {
      const idx = safeList.findIndex((d) => d.id === editingDesignId.value);
      if (idx !== -1) {
        safeList[idx] = {
          ...safeList[idx],
          elements: JSON.parse(JSON.stringify(elements.value)),
          estimatedTotal: estimatedTotal.value,
          updatedAt: nowIso,
        };
      }
    } else {
      const newId = `dsn-${Date.now()}`;
      editingDesignId.value = newId;
      safeList.unshift({
        id: newId,
        title: currentDesignTitle.value || (isAdminMode.value ? 'Desain Studio Admin' : `Desain ${userName.value}`),
        ownerType: isAdminMode.value ? 'admin' : 'client',
        ownerName: isAdminMode.value ? 'Admin Kalila' : userName.value,
        bookingCode: '',
        elements: JSON.parse(JSON.stringify(elements.value)),
        estimatedTotal: estimatedTotal.value,
        savedAt: nowIso,
        updatedAt: nowIso,
      });
    }
    localStorage.setItem('kalila_saved_designs', JSON.stringify(safeList));
  } catch {
    // Abaikan error storage
  }

  showToast('Desain Self Design berhasil disimpan!', 'success');
};

const openPreviewModal = () => {
  showPreviewModal.value = true;
};

const proceedToConfirm = () => {
  saveDesign();
  router.push('/booking');
};

const handleKeyDown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undo();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId.value) {
    const tag = document.activeElement?.tagName?.toLowerCase();
    if (tag !== 'input' && tag !== 'textarea') {
      deleteSelected();
    }
  }
};

const getComponentSvg = (type, color = '#D4AF6B') => {
  switch (type) {
    case 'gunungan':
      return `<svg viewBox="0 0 200 130" width="100%" height="100%" preserveAspectRatio="none">
        <polygon points="100,6 56,120 144,120" fill="${color}" stroke="#FCE7A2" stroke-width="2"/>
        <polygon points="62,32 32,120 92,120" fill="${color}" opacity="0.88" stroke="#FCE7A2" stroke-width="1.5"/>
        <polygon points="138,32 108,120 168,120" fill="${color}" opacity="0.88" stroke="#FCE7A2" stroke-width="1.5"/>
        <path d="M100,28 C88,52 88,82 100,108 C112,82 112,52 100,28 Z" fill="#181412" opacity="0.25"/>
      </svg>`;
    case 'backdrop_panel':
      return `<svg viewBox="0 0 220 130" width="100%" height="100%" preserveAspectRatio="none">
        <rect x="6" y="16" width="60" height="108" rx="4" fill="${color}" opacity="0.9" stroke="#D4AF6B" stroke-width="1.5"/>
        <rect x="74" y="6" width="72" height="118" rx="4" fill="${color}" stroke="#D4AF6B" stroke-width="2"/>
        <rect x="154" y="16" width="60" height="108" rx="4" fill="${color}" opacity="0.9" stroke="#D4AF6B" stroke-width="1.5"/>
      </svg>`;
    case 'tirai_emerald':
      return `<svg viewBox="0 0 140 120" width="100%" height="100%" preserveAspectRatio="none">
        <path d="M8,10 Q48,65 132,16 L132,110 L8,110 Z" fill="${color}" stroke="#4ADE80" stroke-opacity="0.35" stroke-width="1.5"/>
        <path d="M8,24 Q54,78 132,32" fill="none" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="2"/>
      </svg>`;
    case 'bunga_tengah':
      return `<svg viewBox="0 0 180 80" width="100%" height="100%">
        <circle cx="40" cy="46" r="18" fill="${color}"/>
        <circle cx="68" cy="36" r="22" fill="#FFF1F2"/>
        <circle cx="95" cy="32" r="24" fill="#FDE68A"/>
        <circle cx="122" cy="38" r="21" fill="#FFF1F2"/>
        <circle cx="146" cy="48" r="17" fill="${color}"/>
        <circle cx="56" cy="54" r="12" fill="#86EFAC"/>
        <circle cx="132" cy="54" r="12" fill="#86EFAC"/>
      </svg>`;
    case 'standing_flower':
      return `<svg viewBox="0 0 80 130" width="100%" height="100%">
        <rect x="34" y="54" width="12" height="68" rx="3" fill="#D4AF6B"/>
        <rect x="22" y="116" width="36" height="8" rx="3" fill="#B99149"/>
        <circle cx="40" cy="34" r="22" fill="${color}"/>
        <circle cx="30" cy="44" r="14" fill="#FFF1F2"/>
        <circle cx="50" cy="44" r="14" fill="#FDE68A"/>
      </svg>`;
    case 'sofa_pengantin':
      return `<svg viewBox="0 0 140 70" width="100%" height="100%">
        <rect x="14" y="14" width="112" height="36" rx="14" fill="${color}" stroke="#D4AF6B" stroke-width="2"/>
        <rect x="8" y="34" width="124" height="22" rx="8" fill="${color}" stroke="#D4AF6B" stroke-width="2"/>
        <line x1="22" y1="56" x2="22" y2="66" stroke="#D4AF6B" stroke-width="3"/>
        <line x1="118" y1="56" x2="118" y2="66" stroke="#D4AF6B" stroke-width="3"/>
      </svg>`;
    case 'kursi_vip':
      return `<svg viewBox="0 0 70 70" width="100%" height="100%">
        <rect x="14" y="12" width="42" height="28" rx="10" fill="${color}" stroke="#D4AF6B" stroke-width="2"/>
        <rect x="10" y="34" width="50" height="18" rx="6" fill="${color}" stroke="#D4AF6B" stroke-width="2"/>
        <line x1="18" y1="52" x2="18" y2="62" stroke="#D4AF6B" stroke-width="2.5"/>
        <line x1="52" y1="52" x2="52" y2="62" stroke="#D4AF6B" stroke-width="2.5"/>
      </svg>`;
    case 'lighting_spot':
      return `<svg viewBox="0 0 70 70" width="100%" height="100%">
        <polygon points="35,14 10,64 60,64" fill="${color}" opacity="0.28"/>
        <circle cx="35" cy="14" r="9" fill="${color}" stroke="#FFFFFF" stroke-width="1.5"/>
      </svg>`;
    default:
      return '';
  }
};

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown);
  if (!canUseSelfDesign.value) {
    showAccessGateModal.value = true;
  }

  // Muat daftar komponen dari KelolaSelfdesign Admin jika ada
  try {
    const rawComp = localStorage.getItem('kalila_selfdesign_components');
    if (rawComp) {
      const parsedComp = JSON.parse(rawComp);
      if (Array.isArray(parsedComp) && parsedComp.length > 0) {
        catalogComponents.value = parsedComp;
      }
    }
  } catch {
    // Pakai default
  }

  // Jika sedang mengedit desain spesifik dari KelolaSelfdesign Admin
  if (editingDesignId.value) {
    try {
      const rawDesigns = localStorage.getItem('kalila_saved_designs');
      const list = rawDesigns ? JSON.parse(rawDesigns) : [];
      const found = Array.isArray(list) ? list.find((d) => d.id === editingDesignId.value) : null;
      if (found) {
        currentDesignTitle.value = found.title || '';
        elements.value = JSON.parse(JSON.stringify(found.elements || []));
        commitHistory();
        return;
      }
    } catch {
      // Lanjut fallback draft
    }
  }

  try {
    const raw = localStorage.getItem('kalila_self_design_draft');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.elements) && parsed.elements.length > 0) {
        elements.value = parsed.elements;
        commitHistory();
      }
    }
  } catch {
    // Abaikan draft korup
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<style scoped>
.sd-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #12100f;
  color: #f5f5f4;
  font-family: 'Plus Jakarta Sans', sans-serif;
  overflow: hidden;
}

.sd-toast {
  position: fixed;
  top: 72px;
  right: 24px;
  z-index: 9999;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  background: #1f2937;
  color: #f9fafb;
  border: 1px solid rgba(223, 186, 115, 0.4);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.5);
}
.sd-toast.success { border-color: #10b981; background: #064e3b; }
.sd-toast.warning { border-color: #f59e0b; background: #78350f; }

/* TOP BAR */
.sd-topbar {
  height: 62px;
  background: linear-gradient(90deg, #1b1512 0%, #241c17 50%, #171311 100%);
  border-bottom: 1px solid rgba(223, 186, 115, 0.22);
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.sd-topbar-left { display: flex; align-items: center; gap: 28px; }
.sd-brand { display: flex; align-items: center; gap: 10px; text-decoration: none; }
.sd-logo-img { height: 32px; width: auto; object-fit: contain; }
.sd-brand-text { display: flex; flex-direction: column; }
.brand-name { font-family: Georgia, serif; font-size: 15px; letter-spacing: 2px; color: #dfba73; font-weight: 600; }
.brand-sub { font-size: 9px; letter-spacing: 1.5px; color: #a8a29e; }

.sd-back-link {
  display: inline-flex; align-items: center; gap: 7px;
  color: #e7e5e4; text-decoration: none; font-size: 13px; font-weight: 500;
  padding: 6px 12px; border-radius: 8px; transition: background 0.2s;
}
.sd-back-link:hover { background: rgba(255, 255, 255, 0.08); color: #dfba73; }

.sd-user-pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 6px 14px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(223, 186, 115, 0.3);
  font-size: 12px; font-weight: 600; color: #f5f5f4;
}
.user-avatar-dot {
  width: 22px; height: 22px; border-radius: 50%; background: #a67c46; color: #111;
  display: grid; place-items: center; font-size: 10px; font-weight: 800;
}

/* WORKSPACE */
.sd-workspace { display: flex; flex: 1; min-height: 0; }

/* LEFT SIDEBAR */
.sd-left-sidebar {
  width: 220px;
  background: linear-gradient(180deg, #1d1714 0%, #141110 100%);
  border-right: 1px solid rgba(223, 186, 115, 0.16);
  padding: 20px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex-shrink: 0;
}
.sd-sidebar-intro { padding-bottom: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); margin-bottom: 16px; }
.intro-title-row { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.spark-icon { color: #dfba73; font-size: 14px; }
.sd-sidebar-intro h1 { font-size: 16px; font-weight: 700; margin: 0; color: #ffffff; }
.sd-sidebar-intro p { font-size: 11px; color: #a8a29e; margin: 0; line-height: 1.45; }

.sd-sidebar-nav { display: flex; flex-direction: column; gap: 8px; }
.sd-nav-btn {
  width: 100%; display: flex; align-items: center; gap: 10px;
  padding: 10px 12px; border-radius: 10px; border: 1px solid transparent;
  background: transparent; color: #d6d3d1; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.18s;
}
.sd-nav-btn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.06); color: #ffffff; }
.sd-nav-btn.active {
  background: linear-gradient(135deg, rgba(166, 124, 70, 0.35), rgba(212, 175, 107, 0.18));
  border-color: rgba(223, 186, 115, 0.55);
  color: #fde68a;
}
.sd-nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.sd-nav-btn.danger-hover:hover { color: #fca5a5; background: rgba(239, 68, 68, 0.12); }

.undo-redo-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.sd-nav-btn.half { padding: 9px 8px; justify-content: center; font-size: 11px; background: rgba(255, 255, 255, 0.03); }
.sd-sidebar-ornament { margin-top: auto; padding-top: 16px; }

/* CENTER STAGE (NIGHT MODE) */
.sd-center-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #141316;
}

.sd-canvas-toolbar {
  height: 54px;
  background: #1a181c;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.toolbar-left-controls { display: flex; align-items: center; gap: 10px; }
.zoom-select {
  height: 32px; padding: 0 10px; border-radius: 8px;
  background: #242128; border: 1px solid rgba(255, 255, 255, 0.12); color: #f5f5f4; font-size: 12px; font-weight: 600;
}
.zoom-btn-group { display: flex; gap: 4px; }
.icon-ctrl-btn {
  width: 32px; height: 32px; border-radius: 8px;
  background: #242128; border: 1px solid rgba(255, 255, 255, 0.12); color: #e7e5e4; font-size: 15px; cursor: pointer;
}
.icon-ctrl-btn:hover { border-color: #dfba73; color: #dfba73; }
.toolbar-divider { width: 1px; height: 22px; background: rgba(255, 255, 255, 0.12); margin: 0 4px; }

.grid-toggle-pill {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 5px 12px; border-radius: 8px;
  background: #242128; border: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 12px; font-weight: 600; color: #e7e5e4; cursor: pointer;
}
.sr-only { display: none; }
.switch-track {
  width: 32px; height: 18px; border-radius: 999px; background: #3f3f46; padding: 2px; transition: background 0.2s; display: flex; align-items: center;
}
.switch-track.on { background: #b48a52; }
.switch-thumb { width: 14px; height: 14px; border-radius: 50%; background: #ffffff; transition: transform 0.2s; }
.switch-track.on .switch-thumb { transform: translateX(14px); }

.btn-save-design {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 8px 16px; border-radius: 9px; border: none;
  background: linear-gradient(135deg, #c59b61, #a67c46); color: #111111;
  font-size: 12px; font-weight: 700; cursor: pointer; transition: filter 0.2s;
}
.btn-save-design:hover { filter: brightness(1.08); }

/* NIGHT-MODE FULL CANVAS VIEWPORT */
.sd-canvas-viewport {
  flex: 1;
  overflow: auto;
  padding: 0;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  background: #141316;
}

.sd-canvas-board {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 100%;
  background: #141316;
  border: none;
  border-radius: 0;
  box-shadow: none;
  overflow: hidden;
  flex: 1;
}
.sd-canvas-board.with-grid {
  background-image:
    linear-gradient(to right, rgba(223, 186, 115, 0.08) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(223, 186, 115, 0.08) 1px, transparent 1px);
  background-size: 28px 28px;
}

.canvas-empty-hint {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #a8a29e;
  font-size: 13px;
  pointer-events: none;
}

.canvas-el {
  position: absolute;
  cursor: move;
  user-select: none;
}
.canvas-el.selected {
  outline: 1.5px solid #dfba73;
  outline-offset: 2px;
}
.el-svg-wrap { width: 100%; height: 100%; pointer-events: none; }
.el-label-tag {
  position: absolute; top: -22px; left: 0;
  background: #dfba73; color: #111; font-size: 10px; font-weight: 700;
  padding: 2px 7px; border-radius: 4px; white-space: nowrap; pointer-events: none;
}
.handle {
  position: absolute; width: 9px; height: 9px; background: #ffffff; border: 1.5px solid #dfba73; border-radius: 2px;
}
.handle.tl { top: -5px; left: -5px; cursor: nwse-resize; }
.handle.tr { top: -5px; right: -5px; cursor: nesw-resize; }
.handle.bl { bottom: -5px; left: -5px; cursor: nesw-resize; }
.handle.br { bottom: -5px; right: -5px; cursor: nwse-resize; }

/* BOTTOM BAR */
.sd-bottom-bar {
  height: 58px;
  background: #1a181c;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.bottom-info-group { display: flex; align-items: center; gap: 14px; font-size: 12px; color: #a8a29e; }
.info-title { font-weight: 700; color: #f5f5f4; }
.info-sep { color: rgba(255, 255, 255, 0.15); }
.price-gold { color: #dfba73; }
.bottom-cta-group { display: flex; align-items: center; gap: 10px; }

.btn-preview-outline {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 8px 14px; border-radius: 9px;
  background: transparent; border: 1px solid rgba(223, 186, 115, 0.4); color: #dfba73;
  font-size: 12px; font-weight: 600; cursor: pointer;
}
.btn-preview-outline:hover { background: rgba(223, 186, 115, 0.1); }

.btn-confirm-gold {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 9px 18px; border-radius: 9px; border: none;
  background: linear-gradient(135deg, #c59b61, #a67c46); color: #111111;
  font-size: 12px; font-weight: 700; cursor: pointer;
}
.btn-confirm-gold:hover { filter: brightness(1.08); }

/* RIGHT PANEL (NIGHT THEME) */
.sd-right-panel {
  width: 290px;
  background: #18161a;
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}
.right-panel-header { padding: 18px 16px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.right-panel-header h2 { font-size: 15px; font-weight: 700; margin: 0 0 12px; color: #ffffff; }
.prop-sub { font-size: 11px; color: #a8a29e; margin: -6px 0 14px; }

.cat-tabs { display: flex; gap: 14px; }
.cat-tab-btn {
  padding: 8px 2px; border: none; background: transparent;
  font-size: 12px; font-weight: 600; color: #a8a29e; border-bottom: 2px solid transparent; cursor: pointer;
}
.cat-tab-btn.active { color: #dfba73; border-bottom-color: #dfba73; }

.components-grid {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  align-content: start;
}
.comp-card {
  background: #221f26;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  cursor: pointer;
  transition: all 0.18s;
}
.comp-card:hover { border-color: #dfba73; transform: translateY(-2px); background: #29252e; }
.comp-thumb { height: 64px; display: flex; align-items: center; justify-content: center; }
.comp-meta { display: flex; flex-direction: column; gap: 2px; }
.comp-name { font-size: 11px; font-weight: 600; color: #f5f5f4; line-height: 1.25; }
.comp-price { font-size: 10px; color: #dfba73; font-weight: 600; }

/* PROPERTIES */
.prop-body { padding: 16px; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; }
.prop-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.prop-field { display: flex; flex-direction: column; gap: 5px; }
.prop-field label { font-size: 11px; font-weight: 600; color: #a8a29e; }
.prop-input {
  width: 100%; padding: 7px 10px; border-radius: 7px;
  background: #242128; border: 1px solid rgba(255, 255, 255, 0.12); color: #ffffff; font-size: 12px;
}
.prop-range { width: 100%; accent-color: #dfba73; }
.prop-color-row { display: flex; align-items: center; gap: 10px; }
.prop-color-input { width: 38px; height: 30px; border: none; background: transparent; cursor: pointer; }
.color-hex { font-size: 12px; font-family: monospace; color: #d6d3d1; }

.prop-actions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; }
.prop-act-btn {
  padding: 8px; border-radius: 8px; background: #242128;
  border: 1px solid rgba(255, 255, 255, 0.12); color: #f5f5f4; font-size: 11px; font-weight: 600; cursor: pointer;
}
.prop-act-btn:hover { border-color: #dfba73; }
.prop-act-btn.del { color: #fca5a5; border-color: rgba(239, 68, 68, 0.35); }
.prop-act-btn.del:hover { background: rgba(239, 68, 68, 0.18); }

.prop-empty {
  padding: 32px 16px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 12px;
  font-size: 12px; color: #a8a29e;
}
.btn-back-to-comp {
  padding: 8px 14px; border-radius: 8px; background: #dfba73; color: #111; border: none; font-size: 12px; font-weight: 700; cursor: pointer;
}

/* MODAL PREVIEW */
.sd-modal-backdrop {
  position: fixed; inset: 0; z-index: 999; background: rgba(0, 0, 0, 0.78); backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.sd-modal-card {
  width: 100%; max-width: 880px; background: #18161a; border: 1px solid rgba(223, 186, 115, 0.35);
  border-radius: 16px; overflow: hidden; box-shadow: 0 28px 80px rgba(0, 0, 0, 0.85);
}
.sd-modal-header {
  padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  display: flex; justify-content: space-between; align-items: center;
}
.sd-modal-header h3 { margin: 0; font-size: 16px; color: #ffffff; }
.sd-modal-header p { margin: 2px 0 0; font-size: 12px; color: #dfba73; }
.modal-close-btn { border: none; background: transparent; color: #a8a29e; font-size: 18px; cursor: pointer; }
.sd-preview-stage { padding: 20px; overflow: auto; display: flex; justify-content: center; background: #100f12; }
.sd-preview-board { position: relative; width: 820px; height: 460px; background: #17151a; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.1); flex-shrink: 0; }
.sd-modal-footer {
  padding: 14px 20px; border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex; justify-content: flex-end; gap: 10px;
}

.sd-gate-modal {
  width: 100%;
  max-width: 440px;
  background: #18161a;
  border: 1px solid rgba(223, 186, 115, 0.45);
  border-radius: 18px;
  padding: 28px 24px;
  text-align: center;
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.85);
}
.gate-icon-circle {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: rgba(223, 186, 115, 0.14);
  border: 1px solid rgba(223, 186, 115, 0.4);
  display: grid;
  place-items: center;
  font-size: 22px;
  margin: 0 auto 14px;
}
.sd-gate-modal h3 { margin: 0 0 8px; font-size: 17px; color: #ffffff; }
.sd-gate-modal p { margin: 0 0 20px; font-size: 13px; color: #cbd5e1; line-height: 1.55; }
.gate-actions { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
.gate-actions a { text-decoration: none; }

@media (max-width: 1024px) {
  .sd-shell { height: auto; }
  .sd-workspace { flex-direction: column; }
  .sd-left-sidebar, .sd-right-panel { width: 100%; border: none; }
}
</style>
