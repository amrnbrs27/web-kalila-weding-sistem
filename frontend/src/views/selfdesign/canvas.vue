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

        <!-- Ukuran Total Backdrop Card (di bawah Reset Canvas) -->
        <div class="sd-sidebar-size-card">
          <span class="size-card-eyebrow">UKURAN TOTAL BACKDROP</span>
          <div class="size-metric-row">
            <span class="size-metric-label">Panjang Total</span>
            <strong class="size-metric-val">
              {{ totalDesignLengthCm }} cm
              <small v-if="totalDesignLengthCm > 0">({{ (totalDesignLengthCm / 100).toFixed(2) }} m)</small>
            </strong>
          </div>
          <div class="size-metric-row">
            <span class="size-metric-label">Tinggi Total</span>
            <strong class="size-metric-val">
              {{ totalDesignHeightCm }} cm
              <small v-if="totalDesignHeightCm > 0">({{ (totalDesignHeightCm / 100).toFixed(2) }} m)</small>
            </strong>
          </div>
        </div>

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
            <select v-model.number="zoomLevel" class="zoom-select" title="Tingkat Zoom">
              <option :value="25">25%</option>
              <option :value="50">50%</option>
              <option :value="75">75%</option>
              <option :value="100">100%</option>
              <option :value="125">125%</option>
              <option :value="150">150%</option>
              <option :value="200">200%</option>
            </select>

            <div class="zoom-btn-group">
              <button type="button" class="icon-ctrl-btn" title="Perbesar (Zoom In)" @click="adjustZoom(25)">+</button>
              <button type="button" class="icon-ctrl-btn" title="Perkecil (Zoom Out)" @click="adjustZoom(-25)">−</button>
            </div>

            <button
              type="button"
              :class="['tool-pill-btn', { active: isPanMode }]"
              title="Mode Pan / Gerak Tangan (atau tahan Spasi lalu seret)"
              @click="isPanMode = !isPanMode"
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />
                <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" />
                <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" />
                <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
              </svg>
              <span>{{ isPanMode ? 'Tangan Aktif' : 'Pan' }}</span>
            </button>

            <button
              type="button"
              class="icon-ctrl-btn"
              title="Reset Zoom & Posisi Kanvas"
              @click="resetViewport"
            >
              ⌖
            </button>

            <div class="toolbar-divider"></div>

            <div class="align-btn-group" title="Rata Posisi ke Objek Kedua (Tahan Shift + Klik 2 objek)">
              <button
                type="button"
                class="icon-ctrl-btn align-btn"
                :disabled="selectedElements.length < 2"
                title="Rata Kiri ke Objek Kedua (Shift+Klik)"
                @click="alignSelectedElement('left')"
              >
                ◧
              </button>
              <button
                type="button"
                class="icon-ctrl-btn align-btn"
                :disabled="selectedElements.length < 2"
                title="Rata Atas ke Objek Kedua (Shift+Klik)"
                @click="alignSelectedElement('top')"
              >
                ⬒
              </button>
              <button
                type="button"
                class="icon-ctrl-btn align-btn"
                :disabled="selectedElements.length < 2"
                title="Central / Tengah ke Objek Kedua (Shift+Klik)"
                @click="alignSelectedElement('center')"
              >
                ⊞
              </button>
              <button
                type="button"
                class="icon-ctrl-btn align-btn"
                :disabled="selectedElements.length < 2"
                title="Rata Bawah ke Objek Kedua (Shift+Klik)"
                @click="alignSelectedElement('bottom')"
              >
                ⬓
              </button>
              <button
                type="button"
                class="icon-ctrl-btn align-btn"
                :disabled="selectedElements.length < 2"
                title="Rata Kanan ke Objek Kedua (Shift+Klik)"
                @click="alignSelectedElement('right')"
              >
                ◨
              </button>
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
              <span>Grid</span>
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
        <div
          :class="['sd-canvas-viewport', { 'pan-ready': isPanMode || isSpacePressed, 'panning': isPanning }]"
          @mousedown="handleViewportMouseDown"
          @wheel.prevent="handleViewportWheel"
        >
          <div
            ref="canvasBoardRef"
            :class="['sd-canvas-board', { 'with-grid': showGrid, 'pan-blocking': isPanMode || isSpacePressed }]"
            :style="{
              transform: `translate(${panX}px, ${panY}px) scale(${zoomLevel / 100})`,
              transformOrigin: 'center center'
            }"
            @dragover.prevent
            @drop="handleDropOnCanvas"
            @mousedown.self="handleBoardMouseDown"
          >
            <!-- Empty State Hint -->
            <div v-if="elements.length === 0" class="canvas-empty-hint" @mousedown.self="selectedId = null">
              <p>Klik atau seret komponen dekorasi dari panel kanan ke area kanvas ini.</p>
            </div>

            <!-- Placed Elements -->
            <div
              v-for="el in elements"
              :key="el.uid"
              :class="['canvas-el', { selected: isElementSelected(el.uid), anchor: isAnchorElement(el.uid) }]"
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
              <template v-if="isElementSelected(el.uid)">
                <span :class="['el-label-tag', { 'anchor-tag': isAnchorElement(el.uid) }]">
                  {{ el.name }}{{ isAnchorElement(el.uid) ? ' (Acuan)' : '' }}
                </span>
                <template v-if="selectedIds.length === 1 && isElementResizable(el)">
                  <span class="handle tl" @mousedown.stop="startResize($event, el, 'tl')"></span>
                  <span class="handle tr" @mousedown.stop="startResize($event, el, 'tr')"></span>
                  <span class="handle bl" @mousedown.stop="startResize($event, el, 'bl')"></span>
                  <span class="handle br" @mousedown.stop="startResize($event, el, 'br')"></span>
                </template>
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
            <span class="info-meta">
              Panjang Total : <strong class="price-gold">{{ totalDesignLengthCm }} cm</strong>
              <span v-if="totalDesignLengthCm > 0">({{ (totalDesignLengthCm / 100).toFixed(2) }} m)</span>
            </span>
            <span class="info-sep">|</span>
            <span class="info-meta">Tinggi Total : <strong>{{ totalDesignHeightCm }} cm</strong></span>
          </div>

          <div class="bottom-cta-group">
            <button type="button" class="btn-preview-outline" @click="openPreviewModal">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>Preview Desain</span>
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
              :key="comp._id || comp.id || comp.type"
              :class="['comp-card', { 'limit-reached': isComponentLimitReached(comp) }]"
              :draggable="!isComponentLimitReached(comp)"
              @dragstart="handleDragStart($event, comp)"
              @click="addComponentToCanvas(comp)"
            >
              <img v-if="comp.customImage" :src="comp.customImage" :alt="comp.name" class="comp-thumb object-contain" />
              <div v-else class="comp-thumb" v-html="getComponentSvg(comp.type, comp.defaultColor)"></div>
              <div class="comp-meta">
                <span class="comp-name">{{ comp.name }}</span>
                <span class="comp-size-cm">{{ comp.width }} × {{ comp.height }} cm</span>
                <span :class="['comp-part-count', { full: isComponentLimitReached(comp) }]">
                  {{ getComponentUsageCount(comp) }}/{{ getComponentMaxParts(comp) }} part
                </span>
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
                <label>Lebar (cm)</label>
                <input
                  v-model.number="selectedElement.width"
                  type="number"
                  min="1"
                  max="2000"
                  class="prop-input"
                  :disabled="!isElementResizable(selectedElement)"
                  @change="commitHistory"
                />
              </div>
              <div class="prop-field">
                <label>Tinggi (cm)</label>
                <input
                  v-model.number="selectedElement.height"
                  type="number"
                  min="1"
                  max="2000"
                  class="prop-input"
                  :disabled="!isElementResizable(selectedElement)"
                  @change="commitHistory"
                />
              </div>
            </div>
            <p v-if="!isElementResizable(selectedElement)" class="prop-align-hint">
              Ukuran terkunci. Hanya komponen kategori <strong>Bunga</strong> yang dapat di-resize.
            </p>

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

            <div class="prop-field">
              <label>Perataan ke Objek Kedua (Shift + Klik)</label>
              <p class="prop-align-hint">
                {{
                  selectedElements.length >= 2
                    ? `${selectedElements.length} objek terhubung (Acuan: ${anchorElement?.name})`
                    : 'Tahan Shift lalu klik objek kedua di kanvas untuk meratakan posisi'
                }}
              </p>
              <div class="prop-align-grid">
                <button type="button" class="prop-act-btn" :disabled="selectedElements.length < 2" @click="alignSelectedElement('left')">◧ Rata Kiri</button>
                <button type="button" class="prop-act-btn" :disabled="selectedElements.length < 2" @click="alignSelectedElement('right')">◨ Rata Kanan</button>
                <button type="button" class="prop-act-btn" :disabled="selectedElements.length < 2" @click="alignSelectedElement('top')">⬒ Rata Atas</button>
                <button type="button" class="prop-act-btn" :disabled="selectedElements.length < 2" @click="alignSelectedElement('bottom')">⬓ Rata Bawah</button>
                <button type="button" class="prop-act-btn" :disabled="selectedElements.length < 2" @click="alignSelectedElement('centerX')">↔ Central H</button>
                <button type="button" class="prop-act-btn" :disabled="selectedElements.length < 2" @click="alignSelectedElement('centerY')">↕ Central V</button>
              </div>
              <button
                type="button"
                class="prop-act-btn prop-align-center-btn"
                :disabled="selectedElements.length < 2"
                @click="alignSelectedElement('center')"
              >
                ⊞ Central (Tengah-Tengah)
              </button>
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

    <!-- ==================== POPUP PERINGATAN AKSES SELF DESIGN ==================== -->
    <div v-if="showAccessGateModal" class="sd-modal-backdrop" @click.self="showAccessGateModal = false">
      <div class="sd-gate-modal">
        <div class="gate-icon-circle">🔒</div>
        <h3>{{ accessGateInfo.title }}</h3>
        <p>{{ accessGateInfo.message }}</p>
        <div class="gate-actions">
          <button type="button" class="btn-preview-outline" @click="showAccessGateModal = false">Tutup</button>
          <router-link :to="accessGateInfo.ctaTo" class="btn-confirm-gold">
            {{ accessGateInfo.ctaText }}
          </router-link>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL PREVIEW DESAIN ==================== -->
    <div v-if="showPreviewModal" class="sd-modal-backdrop" @click.self="showPreviewModal = false">
      <div class="sd-modal-card">
        <div class="sd-modal-header">
          <div>
            <h3>{{ currentDesignTitle || 'Preview Desain Pelaminan 2D' }}</h3>
            <p>
              {{ elements.length }} elemen • Panjang Total: {{ totalDesignLengthCm }} cm
              ({{ (totalDesignLengthCm / 100).toFixed(2) }} m) • Tinggi Total: {{ totalDesignHeightCm }} cm
            </p>
          </div>
          <button type="button" class="modal-close-btn" @click="showPreviewModal = false">✕</button>
        </div>

        <div class="sd-preview-stage">
          <div class="sd-preview-board">
            <div v-if="elements.length === 0" class="preview-empty-msg">
              Belum ada elemen pada desain ini.
            </div>
            <div
              v-else
              class="sd-preview-scale-layer"
              :style="previewScaleStyle"
            >
              <div
                v-for="el in elements"
                :key="'pv-' + el.uid"
                class="canvas-el preview-only"
                :style="{
                  left: `${el.x}px`,
                  top: `${el.y}px`,
                  width: `${el.width}px`,
                  height: `${el.height}px`,
                  zIndex: el.zIndex || 1,
                  transform: `rotate(${el.rotation || 0}deg)`
                }"
              >
                <img v-if="el.customImage" :src="el.customImage" :alt="el.name" class="el-svg-wrap object-contain" />
                <div v-else class="el-svg-wrap" v-html="getComponentSvg(el.type, el.color)"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="sd-modal-footer">
          <button type="button" class="btn-preview-outline" @click="showPreviewModal = false">Tutup</button>
          <button type="button" class="btn-confirm-gold" :disabled="isSavingDesign" @click="saveDesign">
            {{ isSavingDesign ? 'Menyimpan...' : 'Simpan Desain' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ==================== MODAL PREVIEW HASIL SIMPAN + SELESAI ==================== -->
    <div v-if="showSavedPreviewModal" class="sd-modal-backdrop" @click.self="showSavedPreviewModal = false">
      <div class="sd-modal-card">
        <div class="sd-modal-header">
          <div>
            <h3>✅ Desain Berhasil Disimpan</h3>
            <p>
              {{ currentDesignTitle || 'Preview Hasil Desain Pelaminan 2D' }} •
              {{ elements.length }} elemen • Panjang: {{ totalDesignLengthCm }} cm
            </p>
          </div>
          <button type="button" class="modal-close-btn" @click="showSavedPreviewModal = false">✕</button>
        </div>

        <div class="sd-preview-stage" style="align-items: center; min-height: 280px;">
          <img
            v-if="savedPreviewImageUrl"
            :src="savedPreviewImageUrl"
            alt="Preview Hasil Desain"
            style="max-width: 100%; max-height: 440px; object-fit: contain; border-radius: 12px; border: 1px solid rgba(223, 186, 115, 0.3);"
          />
          <div v-else class="preview-empty-msg" style="position: static;">
            Desain tersimpan ke pesanan Anda.
          </div>
        </div>

        <div class="sd-modal-footer">
          <button type="button" class="btn-preview-outline" @click="showSavedPreviewModal = false">
            Lanjut Edit
          </button>
          <button type="button" class="btn-confirm-gold" @click="finishAndExit">
            Selesai
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../../stores/auth';
import selfDesignService from '../../services/selfDesignService';
import { bookingApi } from '../../api/booking';
import logoImg from '../../assets/logo.png';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const isAdminMode = computed(() => route.query.mode === 'admin');
const editingDesignId = ref(route.query.designId || null);
const targetBookingCode = ref(route.query.bookingCode ? String(route.query.bookingCode) : '');
const currentDesignTitle = ref('');
const isSavingDesign = ref(false);
const showSavedPreviewModal = ref(false);
const savedPreviewImageUrl = ref('');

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
const panX = ref(0);
const panY = ref(0);
const isPanMode = ref(false);
const isPanning = ref(false);
const isSpacePressed = ref(false);
const showGrid = ref(true);
const showPreviewModal = ref(false);
const showAccessGateModal = ref(false);
const canvasBoardRef = ref(null);

const hasConfirmedDecorBooking = ref(false);
const accessGateInfo = ref({
  title: 'Login Diperlukan',
  message: 'Untuk menggunakan fitur dan komponen Self Design, Anda wajib login akun terlebih dahulu.',
  ctaText: 'Login Akun →',
  ctaTo: '/login',
});

const canUseSelfDesign = computed(
  () => isAdminMode.value || (authStore.isAuthenticated && hasConfirmedDecorBooking.value)
);

const ensureDesignAccess = () => {
  if (canUseSelfDesign.value) return true;
  showAccessGateModal.value = true;
  return false;
};

const catalogComponents = ref([]);

const filteredComponents = computed(() => {
  const activeOnly = catalogComponents.value.filter((c) => c.isActive !== false);
  if (activeCategory.value === 'Semua') return activeOnly;
  return activeOnly.filter((c) => c.category === activeCategory.value);
});

const elements = ref([]);
const selectedIds = ref([]);
const selectedId = computed({
  get: () => selectedIds.value[selectedIds.value.length - 1] || null,
  set: (val) => {
    selectedIds.value = val ? [val] : [];
  },
});
const selectedElements = computed(() =>
  selectedIds.value.map((id) => elements.value.find((e) => e.uid === id)).filter(Boolean)
);
const anchorElement = computed(() =>
  selectedElements.value.length >= 2 ? selectedElements.value[selectedElements.value.length - 1] : null
);
const isElementSelected = (uid) => selectedIds.value.includes(uid);
const isAnchorElement = (uid) => anchorElement.value?.uid === uid;
const selectedElement = computed(() => elements.value.find((e) => e.uid === selectedId.value) || null);

const isBackdropElement = (el) => {
  if (!el) return false;
  if (el.category) return el.category === 'Backdrop';
  const matched = catalogComponents.value.find((c) => {
    const cid = String(c?._id || c?.id || '');
    if (el.componentId && cid) return cid === String(el.componentId);
    return c.type === el.type && c.name === el.name;
  });
  if (matched?.category) return matched.category === 'Backdrop';
  return el.type === 'gunungan' || el.type === 'backdrop_panel' || el.type === 'tirai_emerald';
};

const backdropElements = computed(() => elements.value.filter(isBackdropElement));

const totalDesignLengthCm = computed(() => {
  if (!backdropElements.value.length) return 0;
  let minX = Infinity;
  let maxX = -Infinity;
  backdropElements.value.forEach((el) => {
    const x = Number(el.x) || 0;
    const w = Number(el.width) || 0;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x + w);
  });
  return Math.max(0, Math.round(maxX - minX));
});

const totalDesignHeightCm = computed(() => {
  if (!backdropElements.value.length) return 0;
  let minY = Infinity;
  let maxY = -Infinity;
  backdropElements.value.forEach((el) => {
    const y = Number(el.y) || 0;
    const h = Number(el.height) || 0;
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y + h);
  });
  return Math.max(0, Math.round(maxY - minY));
});

const isElementResizable = (el) => {
  if (!el) return false;
  if (el.category) return el.category === 'Bunga';
  const matched = catalogComponents.value.find((c) => {
    const cid = String(c?._id || c?.id || '');
    if (el.componentId && cid) return cid === String(el.componentId);
    return c.type === el.type && c.name === el.name;
  });
  if (matched?.category) return matched.category === 'Bunga';
  return el.type === 'bunga_tengah' || el.type === 'standing_flower';
};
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
  zoomLevel.value = Math.min(200, Math.max(25, zoomLevel.value + delta));
};

const resetViewport = () => {
  zoomLevel.value = 100;
  panX.value = 0;
  panY.value = 0;
  isPanMode.value = false;
};

const startPanDrag = (event) => {
  isPanning.value = true;
  const startX = event.clientX;
  const startY = event.clientY;
  const origPanX = panX.value;
  const origPanY = panY.value;

  const onMove = (moveEvent) => {
    panX.value = Math.round(origPanX + (moveEvent.clientX - startX));
    panY.value = Math.round(origPanY + (moveEvent.clientY - startY));
  };
  const onUp = () => {
    isPanning.value = false;
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
};

const handleViewportMouseDown = (event) => {
  if (isPanMode.value || isSpacePressed.value || event.button === 1) {
    event.preventDefault();
    startPanDrag(event);
    return;
  }
  if (event.target === event.currentTarget) {
    selectedId.value = null;
  }
};

const handleBoardMouseDown = (event) => {
  if (isPanMode.value || isSpacePressed.value || event.button === 1) {
    event.preventDefault();
    startPanDrag(event);
    return;
  }
  selectedId.value = null;
};

const handleViewportWheel = (event) => {
  const step = event.deltaY < 0 ? 10 : -10;
  zoomLevel.value = Math.min(200, Math.max(25, zoomLevel.value + step));
};

const alignSelectedElement = (direction) => {
  if (selectedElements.value.length < 2) {
    showToast('Tahan Shift lalu klik objek kedua untuk meratakan posisi antar objek.', 'warning');
    return;
  }
  const anchor = selectedElements.value[selectedElements.value.length - 1];
  const targets = selectedElements.value.slice(0, -1);
  const anchorX = Number(anchor.x) || 0;
  const anchorY = Number(anchor.y) || 0;
  const anchorW = Number(anchor.width) || 120;
  const anchorH = Number(anchor.height) || 100;

  targets.forEach((el) => {
    const elW = Number(el.width) || 120;
    const elH = Number(el.height) || 100;

    if (direction === 'left') {
      el.x = Math.round(anchorX);
    } else if (direction === 'right') {
      el.x = Math.round(anchorX + anchorW - elW);
    } else if (direction === 'top') {
      el.y = Math.round(anchorY);
    } else if (direction === 'bottom') {
      el.y = Math.round(anchorY + anchorH - elH);
    } else if (direction === 'centerX') {
      el.x = Math.round(anchorX + (anchorW - elW) / 2);
    } else if (direction === 'centerY') {
      el.y = Math.round(anchorY + (anchorH - elH) / 2);
    } else if (direction === 'center') {
      el.x = Math.round(anchorX + (anchorW - elW) / 2);
      el.y = Math.round(anchorY + (anchorH - elH) / 2);
    }
  });
  commitHistory();
};

const previewScaleStyle = computed(() => {
  const list = elements.value;
  const targetW = 820;
  const targetH = 460;
  if (!list.length) {
    return { width: `${targetW}px`, height: `${targetH}px`, transform: 'scale(1)' };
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
  const padding = 24;
  const contentW = Math.max(1, maxX - Math.min(0, minX) + padding * 2);
  const contentH = Math.max(1, maxY - Math.min(0, minY) + padding * 2);
  const scale = Math.min(1, (targetW - 24) / contentW, (targetH - 24) / contentH);
  const offsetX = Math.round((targetW - contentW * scale) / 2 - Math.min(0, minX) * scale + padding * scale);
  const offsetY = Math.round((targetH - contentH * scale) / 2 - Math.min(0, minY) * scale + padding * scale);
  return {
    transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
    transformOrigin: 'top left',
  };
});

const getComponentId = (comp) => String(comp?._id || comp?.id || '');
const getComponentMaxParts = (comp) => Math.max(1, Number(comp?.maxParts) || 1);

const getComponentUsageCount = (comp) => {
  const targetId = getComponentId(comp);
  return elements.value.filter((el) => {
    if (el.componentId && targetId) {
      return String(el.componentId) === targetId;
    }
    return el.type === comp.type && el.name === comp.name;
  }).length;
};

const isComponentLimitReached = (comp) => {
  return getComponentUsageCount(comp) >= getComponentMaxParts(comp);
};

const addComponentToCanvas = (comp, xPos = null, yPos = null) => {
  if (!ensureDesignAccess()) return;
  if (isComponentLimitReached(comp)) {
    showToast(
      `Batas maksimal "${comp.name}" (${getComponentMaxParts(comp)} part) sudah tercapai dalam project ini.`,
      'warning'
    );
    return;
  }
  const uid = `el-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const offset = (elements.value.length % 5) * 18;
  const newEl = {
    uid,
    componentId: getComponentId(comp),
    category: comp.category || '',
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
  if (isComponentLimitReached(comp)) {
    event.preventDefault();
    showToast(
      `Batas maksimal "${comp.name}" (${getComponentMaxParts(comp)} part) sudah tercapai dalam project ini.`,
      'warning'
    );
    return;
  }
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
  if (isPanMode.value || isSpacePressed.value || event.button === 1) {
    startPanDrag(event);
    return;
  }
  if (event.shiftKey) {
    if (selectedIds.value.includes(el.uid)) {
      selectedIds.value = selectedIds.value.filter((id) => id !== el.uid);
      return;
    }
    selectedIds.value = [...selectedIds.value, el.uid];
  } else if (!selectedIds.value.includes(el.uid)) {
    selectedIds.value = [el.uid];
  }

  const startX = event.clientX;
  const startY = event.clientY;
  const movingItems = selectedElements.value.map((item) => ({
    item,
    origX: item.x,
    origY: item.y,
  }));
  const scale = zoomLevel.value / 100;

  const onMove = (moveEvent) => {
    const dx = (moveEvent.clientX - startX) / scale;
    const dy = (moveEvent.clientY - startY) / scale;
    movingItems.forEach(({ item, origX, origY }) => {
      item.x = Math.round(origX + dx);
      item.y = Math.round(origY + dy);
    });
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
  if (!isElementResizable(el)) return;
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
  const matchedComp = catalogComponents.value.find((c) => {
    const cid = getComponentId(c);
    if (selectedElement.value.componentId && cid) {
      return cid === String(selectedElement.value.componentId);
    }
    return c.type === selectedElement.value.type && c.name === selectedElement.value.name;
  });
  if (matchedComp && isComponentLimitReached(matchedComp)) {
    showToast(
      `Tidak dapat menduplikat "${matchedComp.name}". Batas maksimal (${getComponentMaxParts(matchedComp)} part) sudah tercapai.`,
      'warning'
    );
    return;
  }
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
  if (selectedIds.value.length === 0) return;
  elements.value = elements.value.filter((e) => !selectedIds.value.includes(e.uid));
  selectedIds.value = [];
  commitHistory();
};

const resetCanvas = () => {
  if (elements.value.length === 0) return;
  elements.value = [];
  selectedId.value = null;
  commitHistory();
  showToast('Kanvas berhasil direset.', 'warning');
};

const renderDesignSnapshotDataUrl = async () => {
  try {
    const canvas = document.createElement('canvas');
    const w = 960;
    const h = 540;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Background panggung gelap elegan
    ctx.fillStyle = '#121822';
    ctx.fillRect(0, 0, w, h);

    // Lantai & bingkai panggung
    ctx.fillStyle = '#1e2736';
    ctx.fillRect(36, h - 56, w - 72, 28);
    ctx.strokeStyle = '#C5A265';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 28, w - 72, h - 56);

    const list = elements.value || [];
    if (!list.length) {
      return canvas.toDataURL('image/jpeg', 0.85);
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const el of list) {
      const ex = Number(el.x) || 0;
      const ey = Number(el.y) || 0;
      const ew = Number(el.width) || 120;
      const eh = Number(el.height) || 100;
      minX = Math.min(minX, ex);
      minY = Math.min(minY, ey);
      maxX = Math.max(maxX, ex + ew);
      maxY = Math.max(maxY, ey + eh);
    }

    const padX = 64;
    const padTop = 44;
    const padBottom = 64;
    const availW = w - padX * 2;
    const availH = h - padTop - padBottom;
    const contentW = Math.max(1, maxX - minX);
    const contentH = Math.max(1, maxY - minY);
    const scale = Math.min(availW / contentW, availH / contentH, 1.5);

    const offsetX = (w - contentW * scale) / 2 - minX * scale;
    const offsetY = padTop + (availH - contentH * scale) / 2 - minY * scale;

    const loadImg = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    const sorted = [...list].sort((a, b) => (a.zIndex || 1) - (b.zIndex || 1));
    for (const el of sorted) {
      const ex = Number(el.x) || 0;
      const ey = Number(el.y) || 0;
      const ew = Number(el.width) || 120;
      const eh = Number(el.height) || 100;
      const rot = ((Number(el.rotation) || 0) * Math.PI) / 180;

      const cx = offsetX + (ex + ew / 2) * scale;
      const cy = offsetY + (ey + eh / 2) * scale;
      const sw = ew * scale;
      const sh = eh * scale;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      let drewImg = false;
      if (el.customImage) {
        try {
          const img = await loadImg(el.customImage);
          ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
          drewImg = true;
        } catch {
          drewImg = false;
        }
      } else {
        const svgStr = getComponentSvg(el.type, el.color);
        if (svgStr) {
          try {
            const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}`;
            const img = await loadImg(svgDataUrl);
            ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
            drewImg = true;
          } catch {
            drewImg = false;
          }
        }
      }

      if (!drewImg) {
        ctx.fillStyle = el.color || '#D4AF6B';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
        if (el.name) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(el.name).slice(0, 22), 0, 4);
        }
      }
      ctx.restore();
    }

    return canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return '';
  }
};

const finishAndExit = () => {
  showSavedPreviewModal.value = false;
  router.push(isAdminMode.value ? '/admin' : '/');
};

const saveDesign = async () => {
  if (!ensureDesignAccess()) return;
  if (isSavingDesign.value) return;
  isSavingDesign.value = true;
  try {
    const previewImage = await renderDesignSnapshotDataUrl();
    const payload = {
      title: currentDesignTitle.value || (isAdminMode.value ? 'Desain Studio Admin' : `Desain ${userName.value}`),
      bookingCode: targetBookingCode.value || '',
      previewImage,
      elements: elements.value.map((el) => ({
        uid: el.uid,
        componentId: el.componentId || '',
        category: el.category || '',
        type: el.type,
        name: el.name || '',
        width: Number(el.width) || 120,
        height: Number(el.height) || 100,
        x: Number(el.x) || 0,
        y: Number(el.y) || 0,
        rotation: Number(el.rotation) || 0,
        color: el.color || '#D4AF6B',
        customImage: el.customImage || '',
        zIndex: Number(el.zIndex) || 1,
      })),
    };

    const isMongoId = editingDesignId.value && /^[a-f0-9]{24}$/i.test(String(editingDesignId.value));
    if (isMongoId) {
      await selfDesignService.updateDesign(editingDesignId.value, payload);
    } else {
      const res = await selfDesignService.createDesign(payload);
      if (res?.data?._id) {
        editingDesignId.value = res.data._id;
      }
    }
    savedPreviewImageUrl.value = previewImage;
    showPreviewModal.value = false;
    showSavedPreviewModal.value = true;
    showToast('Desain Self Design berhasil disimpan ke database!', 'success');
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menyimpan desain ke server.', 'warning');
  } finally {
    isSavingDesign.value = false;
  }
};

const openPreviewModal = () => {
  showPreviewModal.value = true;
};

const handleKeyDown = (e) => {
  const tag = document.activeElement?.tagName?.toLowerCase();
  const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';
  if (e.code === 'Space' && !isTyping) {
    e.preventDefault();
    isSpacePressed.value = true;
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    undo();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redo();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId.value) {
    if (!isTyping) {
      deleteSelected();
    }
  }
};

const handleKeyUp = (e) => {
  if (e.code === 'Space') {
    isSpacePressed.value = false;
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

onMounted(async () => {
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  localStorage.removeItem('kalila_selfdesign_components');
  localStorage.removeItem('kalila_saved_designs');
  localStorage.removeItem('kalila_self_design_draft');

  if (!isAdminMode.value) {
    if (!authStore.isAuthenticated) {
      hasConfirmedDecorBooking.value = false;
      accessGateInfo.value = {
        title: 'Login Diperlukan',
        message: 'Untuk menggunakan fitur Self Design, Anda wajib login akun terlebih dahulu.',
        ctaText: 'Login Akun →',
        ctaTo: '/login',
      };
      showAccessGateModal.value = true;
    } else {
      try {
        const res = await bookingApi.getMyBookings({ limit: 20 });
        const list =
          res?.data?.items ||
          res?.data?.bookings ||
          res?.items ||
          res?.bookings ||
          (Array.isArray(res?.data) ? res.data : []);
        const confirmedDecor = list.find(
          (b) => b.category === 'dekor' && ['terkonfirmasi', 'berlangsung'].includes(b.status)
        );
        if (confirmedDecor) {
          hasConfirmedDecorBooking.value = true;
          if (!targetBookingCode.value && confirmedDecor.bookingNumber) {
            targetBookingCode.value = confirmedDecor.bookingNumber;
          }
          if (!editingDesignId.value && confirmedDecor.formData?.selfDesignId) {
            editingDesignId.value = confirmedDecor.formData.selfDesignId;
          }
        } else {
          hasConfirmedDecorBooking.value = false;
          const pendingDecor = list.find(
            (b) => b.category === 'dekor' && ['menunggu_dp', 'menunggu_verifikasi'].includes(b.status)
          );
          if (pendingDecor) {
            accessGateInfo.value = {
              title: 'Menunggu Konfirmasi DP Admin',
              message:
                'Fitur Self Design baru dapat digunakan setelah pembayaran DP pesanan dekorasi Anda terkonfirmasi oleh admin.',
              ctaText: 'Cek Progress Pesanan →',
              ctaTo: '/progress',
            };
          } else {
            accessGateInfo.value = {
              title: 'Khusus Pemesan Paket Dekorasi',
              message:
                'Fitur Self Design hanya dapat digunakan oleh klien yang memesan paket Dekorasi (bukan Catering atau Wedding) dan DP-nya sudah terkonfirmasi oleh admin.',
              ctaText: 'Lihat Paket Dekorasi →',
              ctaTo: '/katalog',
            };
          }
          showAccessGateModal.value = true;
        }
      } catch {
        hasConfirmedDecorBooking.value = false;
        showAccessGateModal.value = true;
      }
    }
  }

  // Muat daftar komponen aktif dari backend MongoDB
  try {
    const compRes = await selfDesignService.getPublicComponents();
    if (Array.isArray(compRes?.data)) {
      catalogComponents.value = compRes.data;
    }
  } catch {
    catalogComponents.value = [];
  }

  // Jika belum ada designId tetapi ada bookingCode, cari desain terkait pesanan tsb
  if (!editingDesignId.value && targetBookingCode.value) {
    try {
      const listRes = await selfDesignService.getDesigns({ q: targetBookingCode.value });
      const list = Array.isArray(listRes?.data) ? listRes.data : [];
      const matched = list.find((d) => d.bookingCode === targetBookingCode.value);
      if (matched?._id) {
        editingDesignId.value = matched._id;
      }
    } catch {
      // Abaikan jika tidak ditemukan
    }
  }

  // Jika sedang mengedit desain spesifik (dari Progress, KelolaPesanan, atau KelolaSelfdesign)
  if (editingDesignId.value) {
    try {
      const dRes = await selfDesignService.getDesignById(editingDesignId.value);
      if (dRes?.data) {
        currentDesignTitle.value = dRes.data.title || '';
        if (!targetBookingCode.value && dRes.data.bookingCode) {
          targetBookingCode.value = dRes.data.bookingCode;
        }
        elements.value = JSON.parse(JSON.stringify(dRes.data.elements || []));
        commitHistory();
      }
    } catch {
      // Abaikan jika tidak ditemukan
    }
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown);
  window.removeEventListener('keyup', handleKeyUp);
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
.sd-sidebar-size-card {
  margin-top: 16px;
  padding: 12px;
  border-radius: 12px;
  background: rgba(223, 186, 115, 0.08);
  border: 1px solid rgba(223, 186, 115, 0.35);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.size-card-eyebrow {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.9px;
  color: #dfba73;
}
.size-metric-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 6px;
}
.size-metric-label { font-size: 11px; color: #d6d3d1; }
.size-metric-val { font-size: 13px; color: #ffffff; font-weight: 800; }
.size-metric-val small { font-size: 10px; color: #dfba73; font-weight: 600; margin-left: 2px; }
.size-card-note {
  margin: 2px 0 0;
  font-size: 10px;
  color: #a8a29e;
  line-height: 1.4;
}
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
.icon-ctrl-btn:hover:not(:disabled) { border-color: #dfba73; color: #dfba73; }
.icon-ctrl-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.align-btn-group { display: flex; gap: 4px; }
.align-btn { font-size: 13px; }
.tool-pill-btn {
  height: 32px; padding: 0 10px; border-radius: 8px;
  display: inline-flex; align-items: center; gap: 6px;
  background: #242128; border: 1px solid rgba(255, 255, 255, 0.12);
  color: #e7e5e4; font-size: 12px; font-weight: 600; cursor: pointer;
}
.tool-pill-btn:hover { border-color: #dfba73; color: #dfba73; }
.tool-pill-btn.active {
  background: rgba(223, 186, 115, 0.2);
  border-color: #dfba73;
  color: #fde68a;
}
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
  position: relative;
  overflow: hidden;
  padding: 0;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  background: #141316;
}
.sd-canvas-viewport.pan-ready { cursor: grab; }
.sd-canvas-viewport.panning { cursor: grabbing; }
.sd-canvas-board.pan-blocking .canvas-el { pointer-events: none; }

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
.canvas-el.anchor {
  outline: 2px dashed #38bdf8;
  outline-offset: 3px;
}
.el-svg-wrap { width: 100%; height: 100%; pointer-events: none; }
.el-label-tag {
  position: absolute; top: -22px; left: 0;
  background: #dfba73; color: #111; font-size: 10px; font-weight: 700;
  padding: 2px 7px; border-radius: 4px; white-space: nowrap; pointer-events: none;
}
.el-label-tag.anchor-tag {
  background: #38bdf8; color: #082f49;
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
.comp-card.limit-reached {
  opacity: 0.48;
  cursor: not-allowed;
}
.comp-card.limit-reached:hover {
  border-color: rgba(239, 68, 68, 0.45);
  transform: none;
  background: #221f26;
}
.comp-thumb { height: 64px; display: flex; align-items: center; justify-content: center; }
.comp-meta { display: flex; flex-direction: column; gap: 3px; }
.comp-name { font-size: 11px; font-weight: 600; color: #f5f5f4; line-height: 1.25; }
.comp-size-cm { font-size: 10px; color: #a8a29e; font-weight: 500; }
.comp-part-count { font-size: 10px; color: #dfba73; font-weight: 600; }
.comp-part-count.full { color: #fca5a5; }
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
.prop-input:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.prop-range { width: 100%; accent-color: #dfba73; }
.prop-color-row { display: flex; align-items: center; gap: 10px; }
.prop-color-input { width: 38px; height: 30px; border: none; background: transparent; cursor: pointer; }
.color-hex { font-size: 12px; font-family: monospace; color: #d6d3d1; }

.prop-align-hint { font-size: 10px; color: #a8a29e; margin: 0 0 4px; line-height: 1.35; }
.prop-align-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.prop-align-center-btn { width: 100%; margin-top: 6px; }
.prop-act-btn:disabled { opacity: 0.4; cursor: not-allowed; }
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
.sd-preview-board {
  position: relative;
  width: 820px;
  height: 460px;
  background: #17151a;
  background-image:
    linear-gradient(to right, rgba(223, 186, 115, 0.06) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(223, 186, 115, 0.06) 1px, transparent 1px);
  background-size: 28px 28px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow: hidden;
  flex-shrink: 0;
}
.sd-preview-scale-layer {
  position: relative;
  width: 100%;
  height: 100%;
}
.canvas-el.preview-only { cursor: default; pointer-events: none; }
.preview-empty-msg {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #a8a29e;
  font-size: 13px;
}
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
