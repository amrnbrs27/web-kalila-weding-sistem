<template>
  <div class="sd-shell">
    <!-- Toast Notification -->
    <Transition name="fade">
      <div v-if="toastMsg" :class="['sd-toast', toastType]">
        <span>{{ toastMsg }}</span>
      </div>
    </Transition>

    <!-- ==================== TOP BAR ==================== -->
    <header class="sd-topbar">
      <div class="sd-topbar-left">
        <router-link to="/" class="sd-brand-link">
          <img :src="logoImg" alt="Kalila" class="sd-logo-img" />
        </router-link>
        <div class="sd-divider-v"></div>
        <button type="button" class="sd-back-btn" @click="goBack">
          <span>←</span>
          <span>Kembali ke Beranda</span>
        </button>
      </div>

      <div class="sd-topbar-right">
        <div class="sd-user-pill">
          <span class="sd-user-avatar">{{ userInitials }}</span>
          <span class="sd-user-name">{{ userName }}</span>
        </div>
      </div>
    </header>

    <!-- ==================== MAIN 3-COLUMN STUDIO ==================== -->
    <div class="sd-workspace">
      <!-- 1. LEFT SIDEBAR -->
      <aside class="sd-left-rail">
        <div class="sd-rail-head">
          <div class="sd-rail-title">
            <span class="sd-spark">✦</span>
            <span>Self Design</span>
          </div>
          <p class="sd-rail-sub">Atur dekorasi sesuai imajinasi Anda</p>
        </div>

        <div class="sd-rail-menu">
          <button
            type="button"
            :class="['sd-rail-btn', { active: rightMode === 'components' }]"
            @click="rightMode = 'components'"
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
            <span>Tambah Elemen</span>
          </button>

          <button
            type="button"
            :class="['sd-rail-btn', { active: rightMode === 'properties' }]"
            @click="rightMode = 'properties'"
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

          <div class="sd-undo-redo-row">
            <button
              type="button"
              class="sd-rail-btn compact"
              :disabled="historyIndex <= 0"
              title="Undo (Ctrl+Z)"
              @click="undo"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 7v6h6" />
                <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
              </svg>
              <span>Undo</span>
            </button>
            <button
              type="button"
              class="sd-rail-btn compact"
              :disabled="historyIndex >= history.length - 1"
              title="Redo (Ctrl+Y)"
              @click="redo"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 7v6h-6" />
                <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
              </svg>
              <span>Redo</span>
            </button>
          </div>

          <button type="button" class="sd-rail-btn danger-hover" @click="resetCanvas">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>Reset Canvas</span>
          </button>
        </div>

        <!-- Subtle Floral Watermark -->
        <div class="sd-rail-watermark" aria-hidden="true">
          <svg viewBox="0 0 160 160" class="w-36 h-36 opacity-10 text-[#DFBA73]" fill="none" stroke="currentColor" stroke-width="1">
            <path d="M20 140 C40 100, 60 80, 100 60 M60 140 C70 110, 95 95, 130 85 M40 110 C25 90, 35 65, 55 55 C65 75, 55 100, 40 110 Z M80 80 C70 55, 90 35, 115 35 C115 60, 95 75, 80 80 Z" />
          </svg>
        </div>
      </aside>

      <!-- 2. CENTER NIGHT-MODE CANVAS AREA -->
      <main class="sd-center-area">
        <!-- Canvas Toolbar -->
        <div class="sd-canvas-toolbar">
          <div class="sd-toolbar-left">
            <select v-model.number="zoomPercent" class="sd-zoom-select">
              <option :value="75">75%</option>
              <option :value="100">100%</option>
              <option :value="125">125%</option>
              <option :value="150">150%</option>
            </select>

            <div class="sd-zoom-btns">
              <button type="button" class="sd-tool-icon-btn" title="Zoom In" @click="adjustZoom(10)">+</button>
              <button type="button" class="sd-tool-icon-btn" title="Zoom Out" @click="adjustZoom(-10)">−</button>
            </div>

            <div class="sd-tool-sep"></div>

            <label class="sd-grid-toggle">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <line x1="3" y1="9" x2="21" y2="9" />
                <line x1="3" y1="15" x2="21" y2="15" />
                <line x1="9" y1="3" x2="9" y2="21" />
                <line x1="15" y1="3" x2="15" y2="21" />
              </svg>
              <span>Tampilkan Grid</span>
              <input v-model="showGrid" type="checkbox" class="sr-only" />
              <span :class="['sd-switch', { on: showGrid }]">
                <span class="sd-switch-knob"></span>
              </span>
            </label>
          </div>

          <button type="button" class="sd-save-btn" @click="saveDesign(true)">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span>Simpan Desain</span>
          </button>
        </div>

        <!-- Night Canvas Stage Viewport -->
        <div class="sd-stage-viewport" @click="selectedId = null">
          <div
            ref="canvasBoardRef"
            class="sd-canvas-board"
            :class="{ 'with-grid': showGrid }"
            :style="{
              transform: `scale(${zoomPercent / 100})`,
            }"
            @dragover.prevent
            @drop="handleCanvasDrop"
          >
            <!-- Empty Guide Overlay -->
            <div v-if="elements.length === 0" class="sd-empty-hint">
              <div class="sd-empty-icon">✦</div>
              <p>Klik atau seret komponen dekorasi dari panel kanan ke kanvas malam ini</p>
              <button type="button" class="sd-preset-btn" @click.stop="loadStarterTemplate">
                Muat Contoh Pelaminan
              </button>
            </div>

            <!-- Placed Elements -->
            <div
              v-for="el in elements"
              :key="el.uid"
              :class="['sd-canvas-item', { selected: selectedId === el.uid }]"
              :style="{
                left: el.x + 'px',
                top: el.y + 'px',
                width: el.width + 'px',
                height: el.height + 'px',
                zIndex: el.zIndex,
                transform: `rotate(${el.rotation || 0}deg)`,
              }"
              @mousedown.stop="startDrag(el, $event)"
              @click.stop="selectElement(el.uid)"
            >
              <!-- Inline SVG Artwork Renderer -->
              <div class="sd-item-visual" v-html="getComponentSvg(el.type, el.tint)"></div>

              <!-- Selection Bounding Box & Resize Handle -->
              <template v-if="selectedId === el.uid">
                <span class="sd-handle tl"></span>
                <span class="sd-handle tr"></span>
                <span class="sd-handle bl"></span>
                <span
                  class="sd-handle br resize-cursor"
                  title="Geser untuk ubah ukuran"
                  @mousedown.stop="startResize(el, $event)"
                ></span>
                <button
                  type="button"
                  class="sd-item-del"
                  title="Hapus elemen"
                  @click.stop="deleteElement(el.uid)"
                >
                  ✕
                </button>
              </template>
            </div>
          </div>
        </div>
      </main>

      <!-- 3. RIGHT SIDEBAR (KOMPONEN DEKORASI / PROPERTI) -->
      <aside class="sd-right-panel">
        <!-- Components Panel -->
        <template v-if="rightMode === 'components'">
          <div class="sd-right-header">
            <h3>Komponen Dekorasi</h3>
            <div class="sd-cat-tabs">
              <button
                v-for="cat in categories"
                :key="cat"
                type="button"
                :class="['sd-cat-tab', { active: activeCategory === cat }]"
                @click="activeCategory = cat"
              >
                {{ cat }}
              </button>
            </div>
          </div>

          <div class="sd-comp-grid">
            <button
              v-for="comp in filteredComponents"
              :key="comp.type"
              type="button"
              class="sd-comp-card"
              draggable="true"
              @dragstart="handlePaletteDragStart(comp, $event)"
              @click="addElementToCanvas(comp)"
            >
              <div class="sd-comp-thumb" v-html="getComponentSvg(comp.type, comp.defaultTint)"></div>
              <span class="sd-comp-name">{{ comp.name }}</span>
              <span class="sd-comp-price">Rp {{ comp.price.toLocaleString('id-ID') }}</span>
            </button>
          </div>
        </template>

        <!-- Properties Panel -->
        <template v-else>
          <div class="sd-right-header">
            <h3>Atur Properti</h3>
          </div>

          <div v-if="!selectedElement" class="sd-prop-empty">
            <p>Pilih salah satu elemen di kanvas untuk mengatur ukuran, posisi, rotasi, dan layer.</p>
            <button type="button" class="sd-preset-btn" @click="rightMode = 'components'">
              Pilih Komponen
            </button>
          </div>

          <div v-else class="sd-prop-body">
            <div class="sd-prop-badge">{{ selectedElement.name }}</div>

            <div class="sd-prop-grid">
              <div class="sd-prop-field">
                <label>Posisi X</label>
                <input v-model.number="selectedElement.x" type="number" class="sd-prop-input" @change="commitHistory" />
              </div>
              <div class="sd-prop-field">
                <label>Posisi Y</label>
                <input v-model.number="selectedElement.y" type="number" class="sd-prop-input" @change="commitHistory" />
              </div>
              <div class="sd-prop-field">
                <label>Lebar (px)</label>
                <input v-model.number="selectedElement.width" type="number" min="40" class="sd-prop-input" @change="commitHistory" />
              </div>
              <div class="sd-prop-field">
                <label>Tinggi (px)</label>
                <input v-model.number="selectedElement.height" type="number" min="40" class="sd-prop-input" @change="commitHistory" />
              </div>
            </div>

            <div class="sd-prop-field">
              <label>Rotasi ({{ selectedElement.rotation || 0 }}°)</label>
              <input v-model.number="selectedElement.rotation" type="range" min="-180" max="180" class="sd-range" @change="commitHistory" />
            </div>

            <div class="sd-prop-field">
              <label>Warna Aksen Elemen</label>
              <div class="sd-tint-row">
                <button
                  v-for="t in ['#D4AF6B', '#166534', '#8B1E2F', '#F8FAFC', '#FBCFE8']"
                  :key="t"
                  type="button"
                  :class="['sd-tint-dot', { active: selectedElement.tint === t }]"
                  :style="{ backgroundColor: t }"
                  @click="selectedElement.tint = t; commitHistory()"
                ></button>
              </div>
            </div>

            <div class="sd-prop-actions">
              <button type="button" class="sd-prop-btn" @click="bringToFront(selectedElement)">Ke Depan</button>
              <button type="button" class="sd-prop-btn" @click="sendToBack(selectedElement)">Ke Belakang</button>
              <button type="button" class="sd-prop-btn" @click="duplicateElement(selectedElement)">Duplikat</button>
              <button type="button" class="sd-prop-btn danger" @click="deleteElement(selectedElement.uid)">Hapus</button>
            </div>
          </div>
        </template>
      </aside>
    </div>

    <!-- ==================== BOTTOM STATUS BAR ==================== -->
    <footer class="sd-bottom-bar">
      <div class="sd-bottom-info">
        <span class="sd-detail-label">
          <strong>Detail Desain</strong>
          <span class="sd-info-icon">i</span>
        </span>
        <span class="sd-meta-sep">|</span>
        <span class="sd-meta-item">Jenis Paket : <strong>{{ packageCategory }}</strong></span>
        <span class="sd-meta-sep">|</span>
        <span class="sd-meta-item">Estimasi Harga : <strong class="text-gold">Rp {{ totalEstimatedPrice.toLocaleString('id-ID') }}</strong></span>
        <span class="sd-meta-sep">|</span>
        <span class="sd-meta-item">Elemen : <strong>{{ elements.length }}</strong></span>
      </div>

      <div class="sd-bottom-actions">
        <button type="button" class="sd-btn-outline" @click="showPreviewModal = true">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>Preview Desain</span>
        </button>
        <button type="button" class="sd-btn-primary" @click="proceedToConfirmation">
          <span>Lanjut ke Konfirmasi</span>
          <span>→</span>
        </button>
      </div>
    </footer>

    <!-- PREVIEW MODAL -->
    <div v-if="showPreviewModal" class="sd-modal-backdrop" @click.self="showPreviewModal = false">
      <div class="sd-preview-modal">
        <div class="sd-modal-head">
          <h3>Preview Desain Pelaminan 2D</h3>
          <button type="button" class="sd-modal-close" @click="showPreviewModal = false">✕</button>
        </div>
        <div class="sd-preview-stage">
          <div
            v-for="el in elements"
            :key="el.uid"
            class="sd-canvas-item static"
            :style="{
              left: el.x + 'px',
              top: el.y + 'px',
              width: el.width + 'px',
              height: el.height + 'px',
              zIndex: el.zIndex,
              transform: `rotate(${el.rotation || 0}deg)`,
            }"
          >
            <div class="sd-item-visual" v-html="getComponentSvg(el.type, el.tint)"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import logoImg from '../../assets/logo.png';

const router = useRouter();
const authStore = useAuthStore();

const userName = computed(() => authStore.user?.name || 'Klien Kalila');
const userInitials = computed(() => authStore.userInitials || 'KL');

const toastMsg = ref('');
const toastType = ref('success');
const showToast = (msg, type = 'success') => {
  toastMsg.value = msg;
  toastType.value = type;
  setTimeout(() => {
    toastMsg.value = '';
  }, 3200);
};

const rightMode = ref('components'); // 'components' | 'properties'
const activeCategory = ref('Semua');
const categories = ['Semua', 'Bunga', 'Backdrop', 'Properti'];
const zoomPercent = ref(100);
const showGrid = ref(true);
const showPreviewModal = ref(false);
const canvasBoardRef = ref(null);
const selectedId = ref(null);

const decorationComponents = [
  { type: 'gebyok', name: 'Gunungan Emas', category: 'Backdrop', width: 220, height: 150, price: 3500000, defaultTint: '#D4AF6B' },
  { type: 'panel', name: 'Panel Backdrop Putih', category: 'Backdrop', width: 280, height: 140, price: 2000000, defaultTint: '#F8FAFC' },
  { type: 'curtain', name: 'Tirai Dekorasi', category: 'Backdrop', width: 150, height: 130, price: 1200000, defaultTint: '#166534' },
  { type: 'floral-center', name: 'Rangkaian Bunga Utama', category: 'Bunga', width: 210, height: 90, price: 2500000, defaultTint: '#FBCFE8' },
  { type: 'standing-flower', name: 'Standing Flower', category: 'Bunga', width: 85, height: 140, price: 650000, defaultTint: '#FBCFE8' },
  { type: 'bridal-sofa', name: 'Sofa Pengantin', category: 'Properti', width: 145, height: 80, price: 1000000, defaultTint: '#F8FAFC' },
  { type: 'parent-chair', name: 'Kursi Orang Tua', category: 'Properti', width: 75, height: 75, price: 350000, defaultTint: '#F8FAFC' },
  { type: 'spotlight', name: 'Lampu Sorot Panggung', category: 'Properti', width: 70, height: 70, price: 450000, defaultTint: '#D4AF6B' },
];

const filteredComponents = computed(() => {
  if (activeCategory.value === 'Semua') return decorationComponents;
  return decorationComponents.filter((c) => c.category === activeCategory.value);
});

const elements = ref([]);
const history = ref([[]]);
const historyIndex = ref(0);

const selectedElement = computed(() => elements.value.find((e) => e.uid === selectedId.value) || null);

const packageCategory = computed(() => {
  if (elements.value.length === 0) return '-';
  const hasBackdrop = elements.value.some((e) => e.category === 'Backdrop');
  return hasBackdrop ? 'Dekorasi Pelaminan Custom' : 'Dekorasi Tambahan';
});

const totalEstimatedPrice = computed(() =>
  elements.value.reduce((sum, item) => sum + (Number(item.price) || 0), 0)
);

const commitHistory = () => {
  const snapshot = JSON.parse(JSON.stringify(elements.value));
  history.value = history.value.slice(0, historyIndex.value + 1);
  history.value.push(snapshot);
  historyIndex.value = history.value.length - 1;
};

const undo = () => {
  if (historyIndex.value <= 0) return;
  historyIndex.value -= 1;
  elements.value = JSON.parse(JSON.stringify(history.value[historyIndex.value]));
  selectedId.value = null;
};

const redo = () => {
  if (historyIndex.value >= history.value.length - 1) return;
  historyIndex.value += 1;
  elements.value = JSON.parse(JSON.stringify(history.value[historyIndex.value]));
  selectedId.value = null;
};

const addElementToCanvas = (comp, x = null, y = null) => {
  const uid = 'el-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  const posX = x !== null ? Math.max(0, Math.round(x - comp.width / 2)) : 260 + ((elements.value.length * 24) % 140);
  const posY = y !== null ? Math.max(0, Math.round(y - comp.height / 2)) : 120 + ((elements.value.length * 18) % 100);
  elements.value.push({
    uid,
    type: comp.type,
    name: comp.name,
    category: comp.category,
    price: comp.price,
    x: posX,
    y: posY,
    width: comp.width,
    height: comp.height,
    rotation: 0,
    tint: comp.defaultTint,
    zIndex: elements.value.length + 1,
  });
  selectedId.value = uid;
  commitHistory();
};

const loadStarterTemplate = () => {
  const starter = [
    { type: 'panel', x: 245, y: 110, width: 310, height: 150, zIndex: 1 },
    { type: 'gebyok', x: 290, y: 75, width: 220, height: 155, zIndex: 2 },
    { type: 'curtain', x: 165, y: 120, width: 130, height: 130, zIndex: 3 },
    { type: 'curtain', x: 505, y: 120, width: 130, height: 130, zIndex: 3 },
    { type: 'floral-center', x: 295, y: 175, width: 210, height: 85, zIndex: 4 },
    { type: 'bridal-sofa', x: 328, y: 235, width: 145, height: 75, zIndex: 5 },
    { type: 'parent-chair', x: 245, y: 240, width: 70, height: 70, zIndex: 5 },
    { type: 'parent-chair', x: 485, y: 240, width: 70, height: 70, zIndex: 5 },
    { type: 'standing-flower', x: 135, y: 190, width: 75, height: 125, zIndex: 6 },
    { type: 'standing-flower', x: 590, y: 190, width: 75, height: 125, zIndex: 6 },
  ];
  elements.value = starter.map((s, idx) => {
    const base = decorationComponents.find((c) => c.type === s.type);
    return {
      uid: 'starter-' + idx + '-' + Date.now(),
      type: s.type,
      name: base.name,
      category: base.category,
      price: base.price,
      x: s.x,
      y: s.y,
      width: s.width,
      height: s.height,
      rotation: 0,
      tint: base.defaultTint,
      zIndex: s.zIndex,
    };
  });
  selectedId.value = null;
  commitHistory();
  showToast('Template pelaminan contoh berhasil dimuat!');
};

let draggedPaletteComp = null;
const handlePaletteDragStart = (comp, e) => {
  draggedPaletteComp = comp;
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copy';
};

const handleCanvasDrop = (e) => {
  if (!draggedPaletteComp || !canvasBoardRef.value) return;
  const rect = canvasBoardRef.value.getBoundingClientRect();
  const scale = zoomPercent.value / 100;
  const x = (e.clientX - rect.left) / scale;
  const y = (e.clientY - rect.top) / scale;
  addElementToCanvas(draggedPaletteComp, x, y);
  draggedPaletteComp = null;
};

const selectElement = (uid) => {
  selectedId.value = uid;
};

let dragState = null;
const startDrag = (el, e) => {
  selectedId.value = el.uid;
  const scale = zoomPercent.value / 100;
  dragState = {
    mode: 'move',
    el,
    startX: e.clientX,
    startY: e.clientY,
    origX: el.x,
    origY: el.y,
    scale,
    moved: false,
  };
};

const startResize = (el, e) => {
  const scale = zoomPercent.value / 100;
  dragState = {
    mode: 'resize',
    el,
    startX: e.clientX,
    startY: e.clientY,
    origW: el.width,
    origH: el.height,
    scale,
    moved: false,
  };
};

const handleWindowMouseMove = (e) => {
  if (!dragState) return;
  const dx = (e.clientX - dragState.startX) / dragState.scale;
  const dy = (e.clientY - dragState.startY) / dragState.scale;
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) dragState.moved = true;

  if (dragState.mode === 'move') {
    dragState.el.x = Math.round(dragState.origX + dx);
    dragState.el.y = Math.round(dragState.origY + dy);
  } else if (dragState.mode === 'resize') {
    dragState.el.width = Math.max(40, Math.round(dragState.origW + dx));
    dragState.el.height = Math.max(40, Math.round(dragState.origH + dy));
  }
};

const handleWindowMouseUp = () => {
  if (dragState?.moved) commitHistory();
  dragState = null;
};

const bringToFront = (el) => {
  const maxZ = Math.max(...elements.value.map((i) => i.zIndex || 1), 1);
  el.zIndex = maxZ + 1;
  commitHistory();
};

const sendToBack = (el) => {
  el.zIndex = 1;
  commitHistory();
};

const duplicateElement = (el) => {
  const copy = { ...el, uid: 'el-' + Date.now(), x: el.x + 20, y: el.y + 20, zIndex: elements.value.length + 1 };
  elements.value.push(copy);
  selectedId.value = copy.uid;
  commitHistory();
};

const deleteElement = (uid) => {
  elements.value = elements.value.filter((e) => e.uid !== uid);
  if (selectedId.value === uid) selectedId.value = null;
  commitHistory();
};

const resetCanvas = () => {
  elements.value = [];
  selectedId.value = null;
  commitHistory();
  showToast('Canvas berhasil dikosongkan.', 'warning');
};

const adjustZoom = (delta) => {
  zoomPercent.value = Math.min(150, Math.max(60, zoomPercent.value + delta));
};

const saveDesign = (notify = true) => {
  localStorage.setItem(
    'kalila_self_design_draft',
    JSON.stringify({
      elements: elements.value,
      estimatedPrice: totalEstimatedPrice.value,
      savedAt: new Date().toISOString(),
    })
  );
  if (notify) showToast('Desain pelaminan Anda berhasil disimpan!');
};

const proceedToConfirmation = () => {
  saveDesign(false);
  router.push('/booking');
};

const goBack = () => {
  router.push('/');
};

const handleKeyDown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undo();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId.value && document.activeElement.tagName !== 'INPUT') {
    deleteElement(selectedId.value);
  }
};

const getComponentSvg = (type, tint = '#D4AF6B') => {
  if (type === 'gebyok') {
    return `<svg viewBox="0 0 220 150" class="w-full h-full"><polygon points="110,8 65,128 155,128" fill="${tint}" stroke="#FDE68A" stroke-width="2"/><polygon points="70,38 35,135 95,135" fill="${tint}" opacity="0.85"/><polygon points="150,38 125,135 185,135" fill="${tint}" opacity="0.85"/></svg>`;
  }
  if (type === 'panel') {
    return `<svg viewBox="0 0 280 140" class="w-full h-full"><rect x="10" y="14" width="260" height="116" rx="6" fill="${tint}" stroke="#D4AF6B" stroke-width="2"/><rect x="26" y="28" width="54" height="88" rx="3" fill="rgba(0,0,0,0.08)"/><rect x="200" y="28" width="54" height="88" rx="3" fill="rgba(0,0,0,0.08)"/></svg>`;
  }
  if (type === 'curtain') {
    return `<svg viewBox="0 0 150 130" class="w-full h-full"><path d="M12,15 Q75,78 138,24 L138,118 L12,118 Z" fill="${tint}" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/></svg>`;
  }
  if (type === 'floral-center') {
    return `<svg viewBox="0 0 210 90" class="w-full h-full"><circle cx="45" cy="52" r="20" fill="${tint}"/><circle cx="78" cy="40" r="24" fill="#FFF1F2"/><circle cx="105" cy="36" r="26" fill="#FDE68A"/><circle cx="135" cy="40" r="24" fill="#FFF1F2"/><circle cx="165" cy="52" r="20" fill="${tint}"/><ellipse cx="105" cy="64" rx="82" ry="14" fill="#166534" opacity="0.7"/></svg>`;
  }
  if (type === 'standing-flower') {
    return `<svg viewBox="0 0 85 140" class="w-full h-full"><rect x="38" y="45" width="9" height="85" rx="3" fill="#D4AF6B"/><circle cx="42" cy="34" r="22" fill="${tint}"/><circle cx="32" cy="42" r="14" fill="#FFF1F2"/><circle cx="52" cy="42" r="14" fill="#DCFCE7"/></svg>`;
  }
  if (type === 'bridal-sofa') {
    return `<svg viewBox="0 0 145 80" class="w-full h-full"><rect x="12" y="20" width="121" height="44" rx="14" fill="${tint}" stroke="#D4AF6B" stroke-width="2"/><rect x="22" y="44" width="101" height="16" rx="4" fill="rgba(0,0,0,0.06)"/><line x1="26" y1="64" x2="26" y2="74" stroke="#D4AF6B" stroke-width="3"/><line x1="119" y1="64" x2="119" y2="74" stroke="#D4AF6B" stroke-width="3"/></svg>`;
  }
  if (type === 'parent-chair') {
    return `<svg viewBox="0 0 75 75" class="w-full h-full"><rect x="14" y="14" width="47" height="42" rx="12" fill="${tint}" stroke="#D4AF6B" stroke-width="2"/><line x1="22" y1="56" x2="22" y2="66" stroke="#D4AF6B" stroke-width="2.5"/><line x1="53" y1="56" x2="53" y2="66" stroke="#D4AF6B" stroke-width="2.5"/></svg>`;
  }
  return `<svg viewBox="0 0 70 70" class="w-full h-full"><polygon points="35,10 12,58 58,58" fill="${tint}" opacity="0.35"/><circle cx="35" cy="14" r="9" fill="${tint}" stroke="#FFF" stroke-width="1.5"/></svg>`;
};

onMounted(() => {
  window.addEventListener('mousemove', handleWindowMouseMove);
  window.addEventListener('mouseup', handleWindowMouseUp);
  window.addEventListener('keydown', handleKeyDown);
  try {
    const saved = localStorage.getItem('kalila_self_design_draft');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.elements) && parsed.elements.length > 0) {
        elements.value = parsed.elements;
        commitHistory();
      }
    }
  } catch {
    // Abaikan draft rusak
  }
});

onUnmounted(() => {
  window.removeEventListener('mousemove', handleWindowMouseMove);
  window.removeEventListener('mouseup', handleWindowMouseUp);
  window.removeEventListener('keydown', handleKeyDown);
});
</script>

<style scoped>
.sd-shell {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #0f0e0f;
  color: #f8fafc;
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
  overflow: hidden;
}

.sd-toast {
  position: fixed;
  top: 70px;
  right: 24px;
  z-index: 9999;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.45);
}
.sd-toast.success { background: #14532d; color: #dcfce7; border: 1px solid #22c55e; }
.sd-toast.warning { background: #78350f; color: #fef3c7; border: 1px solid #f59e0b; }

/* TOPBAR */
.sd-topbar {
  height: 58px;
  background: #171311;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.sd-topbar-left { display: flex; align-items: center; gap: 14px; }
.sd-logo-img { height: 32px; width: auto; object-fit: contain; }
.sd-divider-v { width: 1px; height: 22px; background: rgba(255, 255, 255, 0.12); }
.sd-back-btn {
  display: inline-flex; align-items: center; gap: 8px;
  background: transparent; border: none; color: #cbd5e1; font-size: 13px; font-weight: 500; cursor: pointer;
}
.sd-back-btn:hover { color: #dfba73; }
.sd-user-pill {
  display: flex; align-items: center; gap: 8px; padding: 5px 12px 5px 6px;
  border-radius: 999px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12);
}
.sd-user-avatar {
  width: 26px; height: 26px; border-radius: 50%; background: #d4af6b; color: #111;
  display: grid; place-items: center; font-size: 11px; font-weight: 800;
}
.sd-user-name { font-size: 12px; font-weight: 600; color: #f1f5f9; }

/* WORKSPACE */
.sd-workspace { display: flex; flex: 1; min-height: 0; }

/* LEFT RAIL */
.sd-left-rail {
  width: 225px;
  background: #1a1512;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  position: relative;
  flex-shrink: 0;
}
.sd-rail-head { padding-bottom: 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); margin-bottom: 14px; }
.sd-rail-title { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700; color: #fff; }
.sd-spark { color: #dfba73; }
.sd-rail-sub { font-size: 11px; color: #94a3b8; margin: 4px 0 0; line-height: 1.45; }

.sd-rail-menu { display: flex; flex-direction: column; gap: 8px; }
.sd-rail-btn {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px;
  border-radius: 10px; border: 1px solid transparent; background: transparent;
  color: #cbd5e1; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.15s;
}
.sd-rail-btn:hover { background: rgba(255, 255, 255, 0.05); color: #fff; }
.sd-rail-btn.active {
  background: linear-gradient(90deg, rgba(212, 175, 107, 0.28), rgba(212, 175, 107, 0.08));
  border-color: rgba(212, 175, 107, 0.45);
  color: #f8e2a6;
}
.sd-rail-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.sd-rail-btn.danger-hover:hover { color: #fca5a5; background: rgba(239, 68, 68, 0.1); }
.sd-undo-redo-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.sd-rail-btn.compact { justify-content: center; padding: 9px 6px; font-size: 12px; background: rgba(255,255,255,0.03); }
.sd-rail-watermark { position: absolute; left: 8px; bottom: 8px; pointer-events: none; }

/* CENTER NIGHT CANVAS */
.sd-center-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #100f10;
}
.sd-canvas-toolbar {
  height: 52px;
  background: #171516;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.sd-toolbar-left { display: flex; align-items: center; gap: 10px; }
.sd-zoom-select {
  height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.14);
  background: #201d1e; color: #f8fafc; font-size: 12px; font-weight: 600;
}
.sd-zoom-btns { display: flex; gap: 4px; }
.sd-tool-icon-btn {
  width: 32px; height: 32px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.14);
  background: #201d1e; color: #f8fafc; font-size: 15px; font-weight: 700; cursor: pointer;
}
.sd-tool-icon-btn:hover { border-color: #dfba73; color: #dfba73; }
.sd-tool-sep { width: 1px; height: 22px; background: rgba(255, 255, 255, 0.1); margin: 0 4px; }
.sd-grid-toggle {
  display: inline-flex; align-items: center; gap: 8px; padding: 5px 10px;
  border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.12); background: #201d1e;
  font-size: 12px; color: #cbd5e1; cursor: pointer;
}
.sd-switch {
  width: 34px; height: 18px; border-radius: 999px; background: #334155;
  padding: 2px; display: flex; align-items: center; transition: background 0.2s;
}
.sd-switch.on { background: #c59b52; justify-content: flex-end; }
.sd-switch-knob { width: 14px; height: 14px; border-radius: 50%; background: #ffffff; }
.sr-only { display: none; }

.sd-save-btn {
  display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px;
  border-radius: 9px; border: none; background: #c59b52; color: #111111;
  font-size: 12px; font-weight: 700; cursor: pointer; transition: all 0.15s;
}
.sd-save-btn:hover { background: #dfba73; }

.sd-stage-viewport {
  flex: 1;
  overflow: auto;
  padding: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.sd-canvas-board {
  position: relative;
  width: 800px;
  height: 430px;
  background-color: #161415;
  border: 1px solid rgba(223, 186, 115, 0.28);
  border-radius: 14px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
  overflow: hidden;
  transform-origin: center center;
  transition: transform 0.15s ease;
  flex-shrink: 0;
}
.sd-canvas-board.with-grid {
  background-image:
    linear-gradient(to right, rgba(255, 255, 255, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(255, 255, 255, 0.06) 1px, transparent 1px);
  background-size: 28px 28px;
}

.sd-empty-hint {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 10px; text-align: center; padding: 24px;
}
.sd-empty-icon { font-size: 28px; color: #dfba73; }
.sd-empty-hint p { margin: 0; font-size: 13px; color: #94a3b8; max-width: 320px; }
.sd-preset-btn {
  padding: 8px 16px; border-radius: 999px; border: 1px solid rgba(223, 186, 115, 0.45);
  background: rgba(223, 186, 115, 0.12); color: #dfba73; font-size: 12px; font-weight: 600; cursor: pointer;
}
.sd-preset-btn:hover { background: rgba(223, 186, 115, 0.22); }

.sd-canvas-item {
  position: absolute;
  cursor: move;
  user-select: none;
  border: 1.5px dashed transparent;
}
.sd-canvas-item.static { cursor: default; }
.sd-canvas-item.selected { border-color: #dfba73; }
.sd-item-visual { width: 100%; height: 100%; pointer-events: none; }
.sd-handle {
  position: absolute; width: 8px; height: 8px; border-radius: 2px;
  background: #ffffff; border: 1.5px solid #dfba73;
}
.sd-handle.tl { top: -4px; left: -4px; }
.sd-handle.tr { top: -4px; right: -4px; }
.sd-handle.bl { bottom: -4px; left: -4px; }
.sd-handle.br { bottom: -4px; right: -4px; }
.resize-cursor { cursor: nwse-resize; }
.sd-item-del {
  position: absolute; -top: 10px; top: -10px; right: -10px;
  width: 20px; height: 20px; border-radius: 50%; border: none;
  background: #ef4444; color: #ffffff; font-size: 10px; cursor: pointer;
}

/* RIGHT SIDEBAR */
.sd-right-panel {
  width: 300px;
  background: #171516;
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
}
.sd-right-header { padding: 16px 16px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.sd-right-header h3 { margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #ffffff; }
.sd-cat-tabs { display: flex; gap: 14px; }
.sd-cat-tab {
  padding: 7px 2px; border: none; background: transparent; color: #94a3b8;
  font-size: 12px; font-weight: 600; border-bottom: 2px solid transparent; cursor: pointer;
}
.sd-cat-tab.active { color: #dfba73; border-bottom-color: #dfba73; }

.sd-comp-grid {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  align-content: start;
}
.sd-comp-card {
  background: #201d1e;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: all 0.15s;
}
.sd-comp-card:hover { border-color: #dfba73; transform: translateY(-1px); }
.sd-comp-thumb { width: 100%; height: 64px; display: flex; align-items: center; justify-content: center; }
.sd-comp-name { font-size: 11px; font-weight: 600; color: #f1f5f9; text-align: center; }
.sd-comp-price { font-size: 10px; color: #dfba73; }

.sd-prop-empty { padding: 28px 18px; text-align: center; font-size: 12px; color: #94a3b8; display: flex; flex-direction: column; gap: 12px; align-items: center; }
.sd-prop-body { padding: 16px; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; }
.sd-prop-badge { font-size: 12px; font-weight: 700; color: #dfba73; background: rgba(223, 186, 115, 0.12); padding: 6px 10px; border-radius: 8px; }
.sd-prop-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.sd-prop-field { display: flex; flex-direction: column; gap: 4px; }
.sd-prop-field label { font-size: 11px; color: #94a3b8; }
.sd-prop-input {
  padding: 7px 9px; border-radius: 7px; border: 1px solid rgba(255, 255, 255, 0.14);
  background: #221f20; color: #ffffff; font-size: 12px;
}
.sd-range { width: 100%; }
.sd-tint-row { display: flex; gap: 8px; }
.sd-tint-dot { width: 22px; height: 22px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; }
.sd-tint-dot.active { border-color: #dfba73; }
.sd-prop-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.sd-prop-btn {
  padding: 7px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.14);
  background: #221f20; color: #e2e8f0; font-size: 11px; font-weight: 600; cursor: pointer;
}
.sd-prop-btn.danger { color: #fca5a5; border-color: rgba(239, 68, 68, 0.35); }

/* BOTTOM BAR */
.sd-bottom-bar {
  height: 58px;
  background: #171516;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}
.sd-bottom-info { display: flex; align-items: center; gap: 12px; font-size: 12px; color: #cbd5e1; }
.sd-detail-label { display: inline-flex; align-items: center; gap: 6px; color: #fff; }
.sd-info-icon {
  width: 15px; height: 15px; border-radius: 50%; border: 1px solid #94a3b8;
  display: grid; place-items: center; font-size: 10px; color: #94a3b8;
}
.sd-meta-sep { color: rgba(255, 255, 255, 0.15); }
.text-gold { color: #dfba73; }
.sd-bottom-actions { display: flex; align-items: center; gap: 10px; }
.sd-btn-outline {
  display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px;
  border-radius: 9px; border: 1px solid rgba(255, 255, 255, 0.16); background: transparent;
  color: #f1f5f9; font-size: 12px; font-weight: 600; cursor: pointer;
}
.sd-btn-primary {
  display: inline-flex; align-items: center; gap: 8px; padding: 9px 18px;
  border-radius: 9px; border: none; background: #c59b52; color: #111111;
  font-size: 12px; font-weight: 700; cursor: pointer;
}
.sd-btn-primary:hover { background: #dfba73; }

/* MODAL */
.sd-modal-backdrop {
  position: fixed; inset: 0; background: rgba(0, 0, 0, 0.78); z-index: 9000;
  display: grid; place-items: center; padding: 20px;
}
.sd-preview-modal {
  background: #171516; border: 1px solid rgba(223, 186, 115, 0.35); border-radius: 16px;
  padding: 18px; max-width: 860px; width: 100%;
}
.sd-modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.sd-modal-head h3 { margin: 0; font-size: 16px; color: #dfba73; }
.sd-modal-close { border: none; background: transparent; color: #94a3b8; font-size: 18px; cursor: pointer; }
.sd-preview-stage { position: relative; width: 800px; max-width: 100%; height: 430px; margin: 0 auto; background: #121011; border-radius: 12px; overflow: hidden; }
</style>
