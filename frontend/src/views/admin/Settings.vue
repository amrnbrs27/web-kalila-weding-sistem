<template>
  <div class="studio-root">
    <!-- Toast Notification -->
    <Transition name="fade">
      <div v-if="notification" :class="['studio-toast', notification.type]">
        <span class="toast-dot"></span>
        <span>{{ notification.message }}</span>
      </div>
    </Transition>

    <!-- ==================== TOP STUDIO BAR (MATCHING REFERENCE) ==================== -->
    <header class="studio-topbar">
      <div class="topbar-left">
        <div class="studio-brand-badge">K</div>
        <div class="page-meta">
          <div class="page-title-row">
            <span class="page-name">Home</span>
            <span :class="['status-pill', appearance.isPublished ? 'published' : 'draft']">
              <span class="status-dot"></span>
              {{ appearance.isPublished ? 'Published' : 'Draft' }}
            </span>
          </div>
          <span class="page-sub">Kalila Website Appearance &amp; System Studio</span>
        </div>
      </div>

      <div class="topbar-center">
        <div class="device-switcher">
          <button
            type="button"
            :class="['device-btn', { active: previewDevice === 'desktop' }]"
            title="Desktop View"
            @click="previewDevice = 'desktop'"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          </button>
          <button
            type="button"
            :class="['device-btn', { active: previewDevice === 'tablet' }]"
            title="Tablet View"
            @click="previewDevice = 'tablet'"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="4" y="2" width="16" height="20" rx="2" />
              <line x1="12" y1="18" x2="12.01" y2="18" />
            </svg>
          </button>
          <button
            type="button"
            :class="['device-btn', { active: previewDevice === 'mobile' }]"
            title="Mobile View"
            @click="previewDevice = 'mobile'"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <line x1="12" y1="18" x2="12.01" y2="18" />
            </svg>
          </button>
        </div>

        <div class="url-preview-bar">
          <span class="url-lock">🔒</span>
          <span class="url-text">https://kalilawedding.com/home</span>
          <button type="button" class="url-refresh" title="Muat ulang dari server" @click="fetchSettings">
            ↻
          </button>
        </div>
      </div>

      <div class="topbar-actions">
        <a href="/" target="_blank" class="btn-outline-sm" title="Buka Website Asli">
          Buka Website ↗
        </a>
        <button type="button" class="btn-outline-sm" @click="resetAppearance">
          Reset
        </button>
        <button type="button" class="btn-save-draft" :disabled="isSaving" @click="saveAll(false)">
          {{ isSaving ? 'Menyimpan...' : 'Save' }}
        </button>
        <button type="button" class="btn-publish" :disabled="isSaving" @click="saveAll(true)">
          {{ isSaving ? 'Proses...' : 'Publish' }}
        </button>
      </div>
    </header>

    <!-- ==================== 3-COLUMN STUDIO WORKSPACE ==================== -->
    <div class="studio-workspace">
      <!-- 1. LEFT VERTICAL TOOL RAIL -->
      <aside class="left-rail">
        <button
          type="button"
          :class="['rail-btn', { active: leftMode === 'sections' }]"
          @click="leftMode = 'sections'"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
          <span>Blocks</span>
        </button>

        <button
          type="button"
          :class="['rail-btn', { active: leftMode === 'layers' }]"
          @click="leftMode = 'layers'"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9">
            <polygon points="12 2 2 7 12 12 22 7 12 2" />
            <polyline points="2 17 12 22 22 17" />
            <polyline points="2 12 12 17 22 12" />
          </svg>
          <span>Layers</span>
        </button>

        <button
          type="button"
          :class="['rail-btn', { active: leftMode === 'style' }]"
          @click="openStyleInspector"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9">
            <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
            <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
            <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
            <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
          </svg>
          <span>Style</span>
        </button>

        <div class="rail-divider"></div>

        <button
          type="button"
          :class="['rail-btn', { active: leftMode === 'system' }]"
          @click="leftMode = 'system'"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          <span>Sistem</span>
        </button>
      </aside>

      <!-- 2. CENTER CANVAS (EITHER LIVE PREVIEW OR SYSTEM SETTINGS) -->
      <main class="center-canvas">
        <!-- SYSTEM SETTINGS MODE -->
        <div v-if="leftMode === 'system'" class="system-settings-panel">
          <div class="system-header">
            <div>
              <h2>Pengaturan Sistem &amp; Operasional</h2>
              <p>Kelola identitas bisnis, nomor WhatsApp otomatis, aturan DP, kuota harian, kontak, &amp; notifikasi.</p>
            </div>
            <button type="button" class="btn-outline-sm" @click="leftMode = 'sections'">
              ← Kembali ke Visual Editor
            </button>
          </div>

          <div class="system-tabs">
            <button
              v-for="tab in systemTabs"
              :key="tab.id"
              type="button"
              :class="['sys-tab-btn', { active: activeSystemTab === tab.id }]"
              @click="activeSystemTab = tab.id"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="system-card">
            <!-- Profil Usaha -->
            <div v-if="activeSystemTab === 'general'" class="sys-grid">
              <div class="form-group">
                <label class="field-label">Nama Bisnis / Vendor</label>
                <input v-model="settings.businessName" type="text" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">Nomor WhatsApp Admin (628xxx)</label>
                <input v-model="settings.adminWhatsapp" type="text" class="studio-input" />
              </div>
              <div class="form-group full">
                <label class="field-label">Alamat Studio / Kantor</label>
                <input v-model="settings.businessAddress" type="text" class="studio-input" />
              </div>
            </div>

            <!-- Pembayaran & DP -->
            <div v-else-if="activeSystemTab === 'booking'" class="sys-grid">
              <div class="form-group">
                <label class="field-label">Nominal Minimal DP (Rp)</label>
                <input v-model.number="settings.downPaymentNominal" type="number" min="0" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">Batas Waktu Pembayaran DP (Jam)</label>
                <input v-model.number="settings.paymentDeadlineHours" type="number" min="1" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">Nama Bank Transfer</label>
                <input v-model="settings.bankName" type="text" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">Nomor Rekening</label>
                <input v-model="settings.accountNumber" type="text" class="studio-input" />
              </div>
              <div class="form-group full">
                <label class="field-label">Nama Pemilik Rekening</label>
                <input v-model="settings.accountHolder" type="text" class="studio-input" />
              </div>
            </div>

            <!-- Kuota Acara -->
            <div v-else-if="activeSystemTab === 'capacity'" class="sys-grid">
              <div class="form-group full">
                <label class="checkbox-row">
                  <input v-model="settings.enableCapacityLimit" type="checkbox" />
                  <span>Aktifkan batas maksimal acara per tanggal</span>
                </label>
              </div>
              <div class="form-group">
                <label class="field-label">Maks. Dekorasi / Hari</label>
                <input v-model.number="settings.maxDecorPerDay" type="number" min="1" class="studio-input" :disabled="!settings.enableCapacityLimit" />
              </div>
              <div class="form-group">
                <label class="field-label">Maks. Catering / Hari</label>
                <input v-model.number="settings.maxCateringPerDay" type="number" min="1" class="studio-input" :disabled="!settings.enableCapacityLimit" />
              </div>
              <div class="form-group">
                <label class="field-label">Maks. Wedding / Hari</label>
                <input v-model.number="settings.maxWeddingPerDay" type="number" min="1" class="studio-input" :disabled="!settings.enableCapacityLimit" />
              </div>
            </div>

            <!-- Kontak & Medsos -->
            <div v-else-if="activeSystemTab === 'contacts'" class="sys-grid">
              <div class="form-group">
                <label class="field-label">Email Resmi</label>
                <input v-model="settings.officialEmail" type="email" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">Telepon Kantor</label>
                <input v-model="settings.officialPhone" type="text" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">Instagram</label>
                <input v-model="settings.instagram" type="text" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">TikTok</label>
                <input v-model="settings.tiktok" type="text" class="studio-input" />
              </div>
            </div>
          </div>
        </div>

        <!-- LIVE WEBSITE PREVIEW CANVAS -->
        <div v-else class="preview-scroll-wrap">
          <div
            :class="['preview-frame', previewDevice]"
            :style="{ '--accent-color': appearance.style.accentColor || '#D4AF6B' }"
          >
            <!-- Fake Mini Navbar inside preview -->
            <div class="pv-navbar">
              <div class="pv-logo">{{ settings.businessName || 'Kalila' }}</div>
              <div class="pv-nav-links">
                <span>Beranda</span>
                <span>Katalog</span>
                <span>Portofolio</span>
                <span>Kontak</span>
              </div>
            </div>

            <!-- SECTION 1: HERO SECTION -->
            <section
              :class="['pv-hero', { selected: selectedSection === 'hero' }]"
              @click="selectSection('hero')"
            >
              <span class="section-tag">Hero Section</span>
              <img
                :src="appearance.hero.backgroundImage || defaultHeroBg"
                alt="Hero Preview"
                class="pv-hero-bg"
              />
              <div
                class="pv-hero-overlay"
                :style="{
                  background: `linear-gradient(to bottom, rgba(0,0,0,${(appearance.style.heroOverlayOpacity ?? 45) / 100}), rgba(21,19,20,0.65))`
                }"
              ></div>

              <div class="pv-hero-content">
                <div class="pv-eyebrow-row">
                  <span class="pv-line" :style="{ background: appearance.style.accentColor }"></span>
                  <span class="pv-eyebrow" :style="{ color: appearance.style.accentColor }">
                    {{ appearance.hero.label || 'WEDDING PLANNER & DECORATION' }}
                  </span>
                  <span class="pv-line" :style="{ background: appearance.style.accentColor }"></span>
                </div>

                <h1 :class="['pv-headline', appearance.style.headlineFont === 'sans' ? 'sans' : 'serif']">
                  {{ appearance.hero.headlineMain || 'Create Your Dream' }}
                  <span v-if="appearance.hero.headlineAccent" :style="{ color: appearance.style.accentColor }">
                    {{ ' ' + appearance.hero.headlineAccent }}
                  </span>
                </h1>

                <p class="pv-hero-desc">{{ appearance.hero.description }}</p>

                <div class="pv-hero-btns">
                  <span
                    :class="['pv-btn-primary', appearance.style.buttonRadius === 'rounded' ? 'rounded' : 'pill']"
                    :style="{ backgroundColor: appearance.style.accentColor }"
                  >
                    {{ appearance.hero.primaryBtnText || 'Konsultasi Sekarang' }} →
                  </span>
                  <span
                    :class="['pv-btn-secondary', appearance.style.buttonRadius === 'rounded' ? 'rounded' : 'pill']"
                  >
                    {{ appearance.hero.secondaryBtnText || 'Lihat Portofolio' }} →
                  </span>
                </div>
              </div>

              <!-- SECTION 2: FEATURES STRIP -->
              <div
                v-if="appearance.style.showFeaturesStrip"
                :class="['pv-features-strip', { selected: selectedSection === 'features' }]"
                @click.stop="selectSection('features')"
              >
                <span class="section-tag">Fitur Unggulan</span>
                <div class="pv-features-grid">
                  <div v-for="(feat, i) in appearance.features" :key="i" class="pv-feat-item">
                    <img :src="featureIcons[i % featureIcons.length]" alt="" class="pv-feat-icon" />
                    <div>
                      <div class="pv-feat-title">{{ feat.title }}</div>
                      <div class="pv-feat-desc">{{ feat.description }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- SECTION 3: STATS BAR -->
            <section
              v-if="appearance.style.showStatsBar"
              :class="['pv-stats-section', { selected: selectedSection === 'stats' }]"
              @click="selectSection('stats')"
            >
              <span class="section-tag">Statistik</span>
              <div class="pv-stats-card">
                <div class="pv-stat-box">
                  <div class="pv-stat-num">
                    <span :style="{ color: appearance.style.accentColor }">+</span>{{ appearance.stats.vendor }}
                  </div>
                  <div class="pv-stat-label">Mitra Vendor</div>
                </div>
                <div class="pv-stat-box">
                  <div class="pv-stat-num">
                    <span :style="{ color: appearance.style.accentColor }">+</span>{{ appearance.stats.pelanggan }}
                  </div>
                  <div class="pv-stat-label">Pelanggan</div>
                </div>
                <div class="pv-stat-box">
                  <div class="pv-stat-num">
                    <span :style="{ color: appearance.style.accentColor }">+</span>{{ appearance.stats.acara }}
                  </div>
                  <div class="pv-stat-label">Acara Terselenggara</div>
                </div>
                <div class="pv-stat-box">
                  <div class="pv-stat-num">
                    {{ appearance.stats.pengalaman }}<span :style="{ color: appearance.style.accentColor }">+</span>
                  </div>
                  <div class="pv-stat-label">Tahun Pengalaman</div>
                </div>
              </div>
            </section>

            <!-- SECTION 4: ABOUT US -->
            <section
              v-if="appearance.style.showAboutSection"
              :class="['pv-about-section', { selected: selectedSection === 'about' }]"
              @click="selectSection('about')"
            >
              <span class="section-tag">Tentang Kami</span>
              <div class="pv-about-grid">
                <div class="pv-about-text">
                  <h2
                    :class="['pv-about-title', appearance.style.headlineFont === 'sans' ? 'sans' : 'serif']"
                    :style="{ color: appearance.style.accentColor }"
                  >
                    {{ appearance.about.title }}
                  </h2>
                  <p class="pv-about-p">{{ appearance.about.paragraph1 }}</p>
                  <p class="pv-about-p">{{ appearance.about.paragraph2 }}</p>
                  <span
                    :class="['pv-btn-primary', appearance.style.buttonRadius === 'rounded' ? 'rounded' : 'pill']"
                    :style="{ backgroundColor: appearance.style.accentColor }"
                  >
                    {{ appearance.about.buttonText || 'Tentang Kami' }} →
                  </span>
                </div>
                <div class="pv-about-img-wrap">
                  <img
                    :src="appearance.about.imageUrl || defaultAboutImg"
                    alt="Tentang Kalila"
                    class="pv-about-img"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <!-- 3. RIGHT INSPECTOR SIDEBAR (MATCHING REFERENCE) -->
      <aside v-if="leftMode !== 'system'" class="right-inspector">
        <!-- Layers Quick Panel when leftMode === 'layers' -->
        <div v-if="leftMode === 'layers'" class="inspector-section-list">
          <div class="inspector-breadcrumb">Default Page &gt; Layers</div>
          <h3 class="inspector-title">Struktur Halaman</h3>

          <div
            v-for="sec in sectionList"
            :key="sec.id"
            :class="['layer-item', { active: selectedSection === sec.id }]"
            @click="selectSection(sec.id)"
          >
            <div class="layer-left">
              <span class="layer-icon">{{ sec.icon }}</span>
              <span>{{ sec.label }}</span>
            </div>
            <input
              v-if="sec.toggleKey"
              v-model="appearance.style[sec.toggleKey]"
              type="checkbox"
              title="Tampilkan / Sembunyikan"
              @click.stop
            />
          </div>
        </div>

        <!-- Default Inspector -->
        <template v-else>
          <div class="inspector-header">
            <div class="inspector-breadcrumb">Default Page &gt;</div>
            <div class="inspector-title-row">
              <h3 class="inspector-title">{{ currentSectionTitle }}</h3>
              <select v-model="selectedSection" class="section-jump-select">
                <option value="hero">Hero Section</option>
                <option value="features">Fitur Unggulan</option>
                <option value="stats">Statistik</option>
                <option value="about">Tentang Kami</option>
              </select>
            </div>

            <div class="inspector-tabs">
              <button
                type="button"
                :class="['insp-tab', { active: inspectorTab === 'general' }]"
                @click="inspectorTab = 'general'"
              >
                General
              </button>
              <button
                type="button"
                :class="['insp-tab', { active: inspectorTab === 'style' }]"
                @click="inspectorTab = 'style'"
              >
                Style
              </button>
            </div>
          </div>

          <div class="inspector-body">
            <!-- GENERAL TAB -->
            <template v-if="inspectorTab === 'general'">
              <!-- HERO INSPECTOR -->
              <template v-if="selectedSection === 'hero'">
                <div class="insp-group">
                  <label class="insp-label">Label <span class="req">*</span></label>
                  <input v-model="appearance.hero.label" type="text" class="insp-input highlight-focus" />
                </div>

                <div class="insp-group">
                  <label class="insp-label">Headline</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <span class="sub-tag">Headline Segment 1</span>
                      <input v-model="appearance.hero.headlineMain" type="text" class="insp-input-sm" />
                    </div>
                    <div class="insp-sub-item">
                      <span class="sub-tag">Headline Segment 2 (Aksen)</span>
                      <input v-model="appearance.hero.headlineAccent" type="text" class="insp-input-sm" />
                    </div>
                  </div>
                </div>

                <div class="insp-group">
                  <label class="insp-label">Text</label>
                  <div class="rich-box">
                    <div class="rich-toolbar">
                      <span class="tb-pill">Text ⌄</span>
                      <span class="tb-sep"></span>
                      <button type="button" class="tb-btn" @click="appearance.hero.description = 'Wujudkan pernikahan impian Anda dengan dekorasi yang elegan dan layanan profesional dari Kalila Catering & Dekorasi.'">↺ Default</button>
                    </div>
                    <textarea v-model="appearance.hero.description" rows="3" class="rich-textarea"></textarea>
                  </div>
                </div>

                <div class="insp-group">
                  <label class="insp-label">Buttons</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <span class="sub-tag">Button 1 (Utama)</span>
                      <input v-model="appearance.hero.primaryBtnText" type="text" class="insp-input-sm" placeholder="Label tombol" />
                      <input v-model="appearance.hero.primaryBtnLink" type="text" class="insp-input-sm mt-1" placeholder="Link (kosong = WhatsApp otomatis)" />
                    </div>
                    <div class="insp-sub-item">
                      <span class="sub-tag">Button 2 (Sekunder)</span>
                      <input v-model="appearance.hero.secondaryBtnText" type="text" class="insp-input-sm" placeholder="Label tombol" />
                      <input v-model="appearance.hero.secondaryBtnLink" type="text" class="insp-input-sm mt-1" placeholder="/portofolio" />
                    </div>
                  </div>
                </div>

                <div class="insp-group">
                  <label class="insp-label">Background Image</label>
                  <div class="img-picker-box">
                    <img :src="appearance.hero.backgroundImage || defaultHeroBg" alt="Hero Thumb" class="img-thumb" />
                    <div class="img-picker-fields">
                      <input
                        v-model="appearance.hero.backgroundImage"
                        type="text"
                        class="insp-input-sm"
                        placeholder="URL gambar (kosong = bawaan)"
                      />
                      <button
                        v-if="appearance.hero.backgroundImage"
                        type="button"
                        class="btn-link-xs"
                        @click="appearance.hero.backgroundImage = ''"
                      >
                        Pakai Gambar Bawaan
                      </button>
                    </div>
                  </div>
                </div>
              </template>

              <!-- FEATURES INSPECTOR -->
              <template v-else-if="selectedSection === 'features'">
                <div v-for="(feat, idx) in appearance.features" :key="idx" class="insp-group">
                  <label class="insp-label">Fitur {{ idx + 1 }}</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <span class="sub-tag">Judul</span>
                      <input v-model="feat.title" type="text" class="insp-input-sm" />
                      <span class="sub-tag mt-2">Deskripsi</span>
                      <input v-model="feat.description" type="text" class="insp-input-sm" />
                    </div>
                  </div>
                </div>
              </template>

              <!-- STATS INSPECTOR -->
              <template v-else-if="selectedSection === 'stats'">
                <div class="insp-group">
                  <label class="insp-label">Angka Statistik Beranda</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <span class="sub-tag">Mitra Vendor</span>
                      <input v-model.number="appearance.stats.vendor" type="number" class="insp-input-sm" />
                    </div>
                    <div class="insp-sub-item">
                      <span class="sub-tag">Pelanggan</span>
                      <input v-model.number="appearance.stats.pelanggan" type="number" class="insp-input-sm" />
                    </div>
                    <div class="insp-sub-item">
                      <span class="sub-tag">Acara Terselenggara</span>
                      <input v-model.number="appearance.stats.acara" type="number" class="insp-input-sm" />
                    </div>
                    <div class="insp-sub-item">
                      <span class="sub-tag">Tahun Pengalaman</span>
                      <input v-model.number="appearance.stats.pengalaman" type="number" class="insp-input-sm" />
                    </div>
                  </div>
                </div>
              </template>

              <!-- ABOUT INSPECTOR -->
              <template v-else-if="selectedSection === 'about'">
                <div class="insp-group">
                  <label class="insp-label">Judul Bagian</label>
                  <input v-model="appearance.about.title" type="text" class="insp-input" />
                </div>
                <div class="insp-group">
                  <label class="insp-label">Paragraf 1</label>
                  <textarea v-model="appearance.about.paragraph1" rows="3" class="insp-textarea"></textarea>
                </div>
                <div class="insp-group">
                  <label class="insp-label">Paragraf 2</label>
                  <textarea v-model="appearance.about.paragraph2" rows="3" class="insp-textarea"></textarea>
                </div>
                <div class="insp-group">
                  <label class="insp-label">Tombol Aksi</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <input v-model="appearance.about.buttonText" type="text" class="insp-input-sm" placeholder="Tentang Kami" />
                      <input v-model="appearance.about.buttonLink" type="text" class="insp-input-sm mt-1" placeholder="/kontak" />
                    </div>
                  </div>
                </div>
                <div class="insp-group">
                  <label class="insp-label">Gambar Bagian Tentang</label>
                  <div class="img-picker-box">
                    <img :src="appearance.about.imageUrl || defaultAboutImg" alt="About Thumb" class="img-thumb" />
                    <div class="img-picker-fields">
                      <input
                        v-model="appearance.about.imageUrl"
                        type="text"
                        class="insp-input-sm"
                        placeholder="URL gambar (kosong = bawaan)"
                      />
                      <button
                        v-if="appearance.about.imageUrl"
                        type="button"
                        class="btn-link-xs"
                        @click="appearance.about.imageUrl = ''"
                      >
                        Pakai Gambar Bawaan
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </template>

            <!-- STYLE TAB -->
            <template v-else>
              <div class="insp-group">
                <label class="insp-label">Warna Aksen Website</label>
                <div class="color-picker-row">
                  <input v-model="appearance.style.accentColor" type="color" class="color-native" />
                  <input v-model="appearance.style.accentColor" type="text" class="insp-input-sm" />
                </div>
                <div class="swatch-row">
                  <button
                    v-for="sw in ['#D4AF6B', '#DFBA73', '#E11D48', '#6366F1', '#10B981']"
                    :key="sw"
                    type="button"
                    class="swatch-dot"
                    :style="{ backgroundColor: sw }"
                    @click="appearance.style.accentColor = sw"
                  ></button>
                </div>
              </div>

              <div class="insp-group">
                <label class="insp-label">
                  Gelap Overlay Hero ({{ appearance.style.heroOverlayOpacity }}%)
                </label>
                <input
                  v-model.number="appearance.style.heroOverlayOpacity"
                  type="range"
                  min="0"
                  max="85"
                  class="range-slider"
                />
              </div>

              <div class="insp-group">
                <label class="insp-label">Gaya Font Judul</label>
                <div class="segmented-row">
                  <button
                    type="button"
                    :class="['seg-btn', { active: appearance.style.headlineFont === 'serif' }]"
                    @click="appearance.style.headlineFont = 'serif'"
                  >
                    Serif Elegan
                  </button>
                  <button
                    type="button"
                    :class="['seg-btn', { active: appearance.style.headlineFont === 'sans' }]"
                    @click="appearance.style.headlineFont = 'sans'"
                  >
                    Sans Modern
                  </button>
                </div>
              </div>

              <div class="insp-group">
                <label class="insp-label">Bentuk Tombol</label>
                <div class="segmented-row">
                  <button
                    type="button"
                    :class="['seg-btn', { active: appearance.style.buttonRadius === 'pill' }]"
                    @click="appearance.style.buttonRadius = 'pill'"
                  >
                    Pill (Bulat)
                  </button>
                  <button
                    type="button"
                    :class="['seg-btn', { active: appearance.style.buttonRadius === 'rounded' }]"
                    @click="appearance.style.buttonRadius = 'rounded'"
                  >
                    Rounded
                  </button>
                </div>
              </div>

              <div class="insp-group">
                <label class="insp-label">Tampilkan Bagian</label>
                <div class="toggle-stack">
                  <label class="checkbox-row">
                    <input v-model="appearance.style.showFeaturesStrip" type="checkbox" />
                    <span>Strip 3 Fitur Unggulan</span>
                  </label>
                  <label class="checkbox-row">
                    <input v-model="appearance.style.showStatsBar" type="checkbox" />
                    <span>Bar Statistik Counter</span>
                  </label>
                  <label class="checkbox-row">
                    <input v-model="appearance.style.showAboutSection" type="checkbox" />
                    <span>Bagian Tentang Kami</span>
                  </label>
                </div>
              </div>
            </template>
          </div>
        </template>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import settingService from '../../services/settingService';
import defaultHeroBg from '../../assets/hero-bg.jpg';
import defaultAboutImg from '../../assets/about-wedding.jpg';
import iconDekorasi from '../../assets/icon-dekorasi.png';
import iconTim from '../../assets/icon-tim.png';
import iconLayanan from '../../assets/icon-layanan.png';

const featureIcons = [iconDekorasi, iconTim, iconLayanan];

const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 3800);
};

const previewDevice = ref('desktop'); // 'desktop' | 'tablet' | 'mobile'
const leftMode = ref('sections'); // 'sections' | 'layers' | 'style' | 'system'
const selectedSection = ref('hero'); // 'hero' | 'features' | 'stats' | 'about'
const inspectorTab = ref('general'); // 'general' | 'style'
const activeSystemTab = ref('general');
const isSaving = ref(false);

const systemTabs = [
  { id: 'general', label: 'Profil & WhatsApp' },
  { id: 'booking', label: 'Pembayaran & DP' },
  { id: 'capacity', label: 'Kuota Acara' },
  { id: 'contacts', label: 'Kontak & Medsos' },
];

const sectionList = [
  { id: 'hero', label: 'Hero Section', icon: '✦', toggleKey: null },
  { id: 'features', label: 'Fitur Unggulan', icon: '◈', toggleKey: 'showFeaturesStrip' },
  { id: 'stats', label: 'Bar Statistik', icon: '▤', toggleKey: 'showStatsBar' },
  { id: 'about', label: 'Tentang Kami', icon: '◉', toggleKey: 'showAboutSection' },
];

const currentSectionTitle = computed(() => {
  const found = sectionList.find((s) => s.id === selectedSection.value);
  return found ? found.label : 'Hero Section';
});

const selectSection = (id) => {
  selectedSection.value = id;
  if (leftMode.value === 'system') leftMode.value = 'sections';
};

const openStyleInspector = () => {
  leftMode.value = 'style';
  inspectorTab.value = 'style';
};

const createDefaultAppearance = () => ({
  hero: {
    label: 'WEDDING PLANNER & DECORATION',
    headlineMain: 'Create Your Dream',
    headlineAccent: 'Wedding',
    description:
      'Wujudkan pernikahan impian Anda dengan dekorasi yang elegan dan layanan profesional dari Kalila Catering & Dekorasi.',
    primaryBtnText: 'Konsultasi Sekarang',
    primaryBtnLink: '',
    secondaryBtnText: 'Lihat Portofolio',
    secondaryBtnLink: '/portofolio',
    backgroundImage: '',
  },
  features: [
    { title: 'Dekorasi Elegan', description: 'Desain sesuai tema impian Anda' },
    { title: 'Tim Profesional', description: 'Berpengalaman & terpercaya' },
    { title: 'Layanan Lengkap', description: 'Catering, dekorasi, dokumentasi, dll.' },
  ],
  stats: {
    vendor: 298,
    pelanggan: 4080,
    acara: 3890,
    pengalaman: 20,
  },
  about: {
    title: 'Kalila Catering & Dekorasi',
    paragraph1:
      'Kalila Catering & Dekorasi didirikan pada tahun 2005, dengan pengalaman yang hampir 17 tahun, kami berkomitmen untuk memberikan pelayanan terbaik di setiap momen spesial Anda.',
    paragraph2:
      'kami menyediakan layanan lengkap mulai dari catering, dekorasi, dokumentasi, hingga wedding organizer dengan tim profesional yang siap membantu mewujudkan pernikahan impian Anda.',
    buttonText: 'Tentang Kami',
    buttonLink: '/kontak',
    imageUrl: '',
  },
  style: {
    accentColor: '#D4AF6B',
    heroOverlayOpacity: 45,
    headlineFont: 'serif',
    buttonRadius: 'pill',
    showFeaturesStrip: true,
    showStatsBar: true,
    showAboutSection: true,
  },
  isPublished: true,
  lastPublishedAt: null,
});

const appearance = ref(createDefaultAppearance());

const settings = ref({
  businessName: 'Kalila Catering & Dekorasi',
  businessAddress: 'Jl. Slamet Riyadi No. 128, Surakarta, Jawa Tengah 57141',
  adminWhatsapp: '081234567890',
  downPaymentNominal: 1000000,
  paymentDeadlineHours: 24,
  bankName: 'Bank Central Asia (BCA)',
  accountNumber: '1234567890',
  accountHolder: 'Kalila Wedding & Event',
  enableCapacityLimit: true,
  maxDecorPerDay: 2,
  maxCateringPerDay: 3,
  maxWeddingPerDay: 1,
  officialEmail: 'info@kalilawedding.com',
  officialPhone: '0271-7654321',
  instagram: '@kalilawedding',
  tiktok: '@kalilawedding.official',
});

const resetAppearance = () => {
  appearance.value = createDefaultAppearance();
  showToast('Tampilan dikembalikan ke default. Klik Publish untuk menerapkan ke website.', 'warning');
};

const saveAll = async (publishNow = true) => {
  isSaving.value = true;
  try {
    appearance.value.isPublished = publishNow;
    if (publishNow) {
      appearance.value.lastPublishedAt = new Date().toISOString();
    }

    const payload = {
      businessName: settings.value.businessName,
      adminWhatsapp: settings.value.adminWhatsapp,
      dpAmount: Number(settings.value.downPaymentNominal) || 0,
      paymentDeadlineHours: Number(settings.value.paymentDeadlineHours) || 24,
      bankName: settings.value.bankName,
      accountNumber: settings.value.accountNumber,
      accountHolder: settings.value.accountHolder,
      maxEventsPerDay: settings.value.enableCapacityLimit
        ? {
            dekor: Number(settings.value.maxDecorPerDay) || null,
            catering: Number(settings.value.maxCateringPerDay) || null,
            wedding: Number(settings.value.maxWeddingPerDay) || null,
          }
        : { dekor: null, catering: null, wedding: null },
      kontak: {
        email: settings.value.officialEmail || '',
        phone: settings.value.officialPhone || '',
        address: settings.value.businessAddress || '',
        instagram: settings.value.instagram || '',
        tiktok: settings.value.tiktok || '',
      },
      websiteAppearance: appearance.value,
    };

    await settingService.updateSettings(payload);
    showToast(
      publishNow
        ? 'Tampilan website & pengaturan sistem berhasil dipublikasikan!'
        : 'Draft tampilan berhasil disimpan!',
      'success'
    );
  } catch (err) {
    showToast(err?.response?.data?.message || err?.message || 'Gagal menyimpan pengaturan.', 'error');
  } finally {
    isSaving.value = false;
  }
};

const fetchSettings = async () => {
  try {
    const res = await settingService.getSettings();
    const s = res?.data;
    if (!s) return;

    if (s.businessName) settings.value.businessName = s.businessName;
    if (s.adminWhatsapp) settings.value.adminWhatsapp = s.adminWhatsapp;
    if (s.dpAmount !== undefined) settings.value.downPaymentNominal = s.dpAmount;
    if (s.paymentDeadlineHours !== undefined) settings.value.paymentDeadlineHours = s.paymentDeadlineHours;
    if (s.bankName) settings.value.bankName = s.bankName;
    if (s.accountNumber) settings.value.accountNumber = s.accountNumber;
    if (s.accountHolder) settings.value.accountHolder = s.accountHolder;
    if (s.maxEventsPerDay) {
      settings.value.maxDecorPerDay = s.maxEventsPerDay.dekor || 2;
      settings.value.maxCateringPerDay = s.maxEventsPerDay.catering || 3;
      settings.value.maxWeddingPerDay = s.maxEventsPerDay.wedding || 1;
      settings.value.enableCapacityLimit = Boolean(
        s.maxEventsPerDay.dekor || s.maxEventsPerDay.catering || s.maxEventsPerDay.wedding
      );
    }
    if (s.kontak) {
      if (s.kontak.email) settings.value.officialEmail = s.kontak.email;
      if (s.kontak.phone) settings.value.officialPhone = s.kontak.phone;
      if (s.kontak.address) settings.value.businessAddress = s.kontak.address;
      if (s.kontak.instagram) settings.value.instagram = s.kontak.instagram;
      if (s.kontak.tiktok) settings.value.tiktok = s.kontak.tiktok;
    }
    if (s.websiteAppearance) {
      const def = createDefaultAppearance();
      const web = s.websiteAppearance;
      appearance.value = {
        hero: { ...def.hero, ...(web.hero || {}) },
        features: Array.isArray(web.features) && web.features.length > 0 ? web.features : def.features,
        stats: { ...def.stats, ...(web.stats || {}) },
        about: { ...def.about, ...(web.about || {}) },
        style: { ...def.style, ...(web.style || {}) },
        isPublished: web.isPublished !== false,
        lastPublishedAt: web.lastPublishedAt || null,
      };
    }
  } catch (err) {
    console.warn('[Settings] Gagal memuat dari backend:', err?.message);
  }
};

onMounted(() => {
  fetchSettings();
});
</script>

<style scoped>
.studio-root {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 108px);
  min-height: 680px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
  color: #0f172a;
}

.studio-toast {
  position: fixed;
  top: 24px;
  right: 24px;
  z-index: 9999;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
}
.studio-toast.success { background: #f0fdf4; color: #166534; border: 1px solid #bbf7d0; }
.studio-toast.warning { background: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
.studio-toast.error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
.toast-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }

/* TOP STUDIO BAR */
.studio-topbar {
  height: 58px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.studio-brand-badge {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: #0f172a;
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 14px;
}

.page-meta { display: flex; flex-direction: column; }
.page-title-row { display: flex; align-items: center; gap: 8px; }
.page-name { font-size: 13px; font-weight: 700; color: #0f172a; }
.page-sub { font-size: 11px; color: #64748b; }

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.status-pill.published { background: #ecfdf5; color: #059669; }
.status-pill.draft { background: #fef3c7; color: #b45309; }
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

.topbar-center {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  max-width: 520px;
}

.device-switcher {
  display: flex;
  align-items: center;
  gap: 2px;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 8px;
}

.device-btn {
  width: 30px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: 6px;
  color: #64748b;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.device-btn.active { background: #ffffff; color: #0f172a; box-shadow: 0 1px 2px rgba(0,0,0,0.08); }

.url-preview-bar {
  flex: 1;
  height: 32px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
}
.url-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.url-refresh { border: none; background: transparent; color: #64748b; cursor: pointer; font-size: 14px; }

.topbar-actions { display: flex; align-items: center; gap: 8px; }

.btn-outline-sm {
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #334155;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.btn-outline-sm:hover { background: #f8fafc; }

.btn-save-draft {
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.btn-publish {
  padding: 7px 16px;
  border-radius: 8px;
  border: none;
  background: #0f172a;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.btn-publish:hover { background: #1e293b; }

/* WORKSPACE */
.studio-workspace {
  display: flex;
  flex: 1;
  min-height: 0;
}

/* LEFT RAIL */
.left-rail {
  width: 68px;
  background: #ffffff;
  border-right: 1px solid #e2e8f0;
  padding: 12px 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.rail-btn {
  width: 54px;
  padding: 9px 4px;
  border: none;
  background: transparent;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
}
.rail-btn:hover { background: #f8fafc; color: #0f172a; }
.rail-btn.active { background: #eef2ff; color: #4f46e5; }
.rail-divider { width: 32px; height: 1px; background: #e2e8f0; margin: 6px 0; }

/* CENTER CANVAS */
.center-canvas {
  flex: 1;
  background: #f1f5f9;
  overflow: auto;
  padding: 20px;
  display: flex;
  justify-content: center;
}

.preview-scroll-wrap {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.preview-frame {
  background: #151314;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.16);
  border: 1px solid #cbd5e1;
  transition: width 0.25s ease;
}
.preview-frame.desktop { width: 100%; max-width: 980px; }
.preview-frame.tablet { width: 720px; max-width: 100%; }
.preview-frame.mobile { width: 380px; max-width: 100%; }

.pv-navbar {
  height: 48px;
  padding: 0 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(17, 17, 17, 0.85);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  color: #ffffff;
}
.pv-logo { font-weight: 700; font-size: 13px; color: var(--accent-color); }
.pv-nav-links { display: flex; gap: 14px; font-size: 11px; color: #cbd5e1; }

.pv-hero,
.pv-features-strip,
.pv-stats-section,
.pv-about-section {
  position: relative;
  cursor: pointer;
  outline: 2px solid transparent;
  outline-offset: -2px;
  transition: outline-color 0.15s;
}
.pv-hero:hover,
.pv-features-strip:hover,
.pv-stats-section:hover,
.pv-about-section:hover {
  outline-color: rgba(99, 102, 241, 0.5);
}
.pv-hero.selected,
.pv-features-strip.selected,
.pv-stats-section.selected,
.pv-about-section.selected {
  outline: 2px solid #6366f1;
}

.section-tag {
  position: absolute;
  top: 8px;
  left: 8px;
  z-index: 20;
  background: #4f46e5;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.15s;
}
.selected > .section-tag,
.pv-hero:hover > .section-tag,
.pv-features-strip:hover > .section-tag,
.pv-stats-section:hover > .section-tag,
.pv-about-section:hover > .section-tag {
  opacity: 1;
}

.pv-hero {
  min-height: 410px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 40px 24px 20px;
  overflow: hidden;
}
.pv-hero-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.pv-hero-overlay { position: absolute; inset: 0; }
.pv-hero-content {
  position: relative;
  z-index: 2;
  max-width: 600px;
  margin: 24px auto;
  text-align: center;
}
.pv-eyebrow-row {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.pv-line { width: 24px; height: 1.5px; }
.pv-eyebrow { font-size: 10px; letter-spacing: 2px; font-weight: 700; }
.pv-headline {
  font-size: 32px;
  color: #ffffff;
  margin: 0 0 10px;
  line-height: 1.15;
}
.pv-headline.serif { font-family: Georgia, serif; font-weight: 400; }
.pv-headline.sans { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; }
.pv-hero-desc { font-size: 12px; color: rgba(255,255,255,0.9); line-height: 1.6; margin: 0 0 18px; }
.pv-hero-btns { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
.pv-btn-primary {
  padding: 8px 18px;
  color: #111111;
  font-size: 11px;
  font-weight: 700;
  display: inline-block;
}
.pv-btn-secondary {
  padding: 8px 18px;
  background: rgba(0,0,0,0.4);
  border: 1px solid rgba(255,255,255,0.7);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
}
.pill { border-radius: 999px; }
.rounded { border-radius: 8px; }

.pv-features-strip {
  position: relative;
  z-index: 3;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 12px;
  padding: 14px 18px;
  margin-top: 12px;
}
.pv-features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}
.pv-feat-item { display: flex; align-items: center; gap: 10px; }
.pv-feat-icon { width: 32px; height: 32px; object-fit: contain; }
.pv-feat-title { font-size: 12px; font-weight: 700; color: #ffffff; }
.pv-feat-desc { font-size: 10px; color: #cbd5e1; }

.pv-stats-section { padding: 18px 24px; background: #151314; }
.pv-stats-card {
  background: #000000;
  border-radius: 12px;
  padding: 18px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 12px;
  text-align: center;
}
.pv-stat-num { font-family: Georgia, serif; font-size: 22px; color: #ffffff; }
.pv-stat-label { font-size: 10px; color: #94a3b8; margin-top: 2px; }

.pv-about-section { padding: 24px; background: #151314; }
.pv-about-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  align-items: center;
}
.pv-about-title { font-size: 22px; margin: 0 0 10px; }
.pv-about-title.serif { font-family: Georgia, serif; font-style: italic; }
.pv-about-title.sans { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; }
.pv-about-p { font-size: 11px; color: #cbd5e1; line-height: 1.6; margin: 0 0 10px; }
.pv-about-img-wrap { border-radius: 14px; overflow: hidden; height: 190px; }
.pv-about-img { width: 100%; height: 100%; object-fit: cover; }

/* RIGHT INSPECTOR */
.right-inspector {
  width: 340px;
  background: #ffffff;
  border-left: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  overflow: hidden;
}

.inspector-header {
  padding: 14px 16px 0;
  border-bottom: 1px solid #e2e8f0;
}
.inspector-breadcrumb { font-size: 11px; color: #64748b; margin-bottom: 4px; }
.inspector-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
.inspector-title { font-size: 16px; font-weight: 800; color: #0f172a; margin: 0; }
.section-jump-select {
  font-size: 11px;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
}

.inspector-tabs { display: flex; gap: 18px; }
.insp-tab {
  padding: 8px 2px;
  border: none;
  background: transparent;
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  border-bottom: 2px solid transparent;
  cursor: pointer;
}
.insp-tab.active { color: #0f172a; border-bottom-color: #10b981; }

.inspector-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.insp-group { display: flex; flex-direction: column; gap: 6px; }
.insp-label { font-size: 12px; font-weight: 700; color: #1e293b; }
.req { color: #ef4444; }

.insp-input,
.insp-textarea {
  width: 100%;
  padding: 9px 11px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 12px;
  color: #0f172a;
  font-family: inherit;
}
.insp-input.highlight-focus:focus {
  outline: none;
  border-color: #10b981;
  box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.15);
}

.insp-card-list {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  overflow: hidden;
  background: #f8fafc;
}
.insp-sub-item {
  padding: 10px 12px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.insp-sub-item:last-child { border-bottom: none; }
.sub-tag { font-size: 11px; font-weight: 600; color: #64748b; }
.insp-input-sm {
  width: 100%;
  padding: 7px 9px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 12px;
  background: #ffffff;
}
.mt-1 { margin-top: 4px; }
.mt-2 { margin-top: 6px; }

.rich-box {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
}
.rich-toolbar {
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  padding: 6px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
}
.tb-pill { font-weight: 600; color: #334155; }
.tb-btn { border: none; background: transparent; color: #4f46e5; font-size: 11px; font-weight: 600; cursor: pointer; }
.rich-textarea {
  width: 100%;
  padding: 10px;
  border: none;
  font-size: 12px;
  font-family: inherit;
  resize: vertical;
}
.rich-textarea:focus { outline: none; }

.img-picker-box {
  display: flex;
  align-items: center;
  gap: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px;
}
.img-thumb { width: 52px; height: 52px; border-radius: 6px; object-fit: cover; flex-shrink: 0; }
.img-picker-fields { flex: 1; display: flex; flex-direction: column; gap: 4px; }
.btn-link-xs { align-self: flex-start; border: none; background: transparent; color: #4f46e5; font-size: 11px; cursor: pointer; padding: 0; }

.inspector-section-list { padding: 16px; display: flex; flex-direction: column; gap: 10px; }
.layer-item {
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.layer-item.active { border-color: #6366f1; background: #eef2ff; color: #4338ca; }
.layer-left { display: flex; align-items: center; gap: 8px; }

/* STYLE TAB */
.color-picker-row { display: flex; align-items: center; gap: 8px; }
.color-native { width: 38px; height: 32px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 2px; cursor: pointer; }
.swatch-row { display: flex; gap: 8px; margin-top: 4px; }
.swatch-dot { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #ffffff; box-shadow: 0 0 0 1px #cbd5e1; cursor: pointer; }
.range-slider { width: 100%; }
.segmented-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.seg-btn {
  padding: 7px 10px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.seg-btn.active { background: #0f172a; color: #ffffff; border-color: #0f172a; }
.toggle-stack { display: flex; flex-direction: column; gap: 8px; }
.checkbox-row { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500; cursor: pointer; }

/* SYSTEM SETTINGS MODE */
.system-settings-panel {
  width: 100%;
  max-width: 900px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.system-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.system-header h2 { margin: 0 0 4px; font-size: 18px; }
.system-header p { margin: 0; font-size: 12px; color: #64748b; }
.system-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
.sys-tab-btn {
  padding: 8px 14px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.sys-tab-btn.active { background: #0f172a; color: #ffffff; border-color: #0f172a; }
.system-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
}
.sys-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.form-group { display: flex; flex-direction: column; gap: 6px; }
.form-group.full { grid-column: 1 / -1; }
.field-label { font-size: 12px; font-weight: 700; color: #334155; }
.studio-input {
  padding: 9px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 13px;
}

@media (max-width: 1100px) {
  .studio-root { height: auto; }
  .studio-workspace { flex-direction: column; }
  .left-rail { width: 100%; flex-direction: row; justify-content: center; border-right: none; border-bottom: 1px solid #e2e8f0; }
  .right-inspector { width: 100%; border-left: none; border-top: 1px solid #e2e8f0; }
  .topbar-center { display: none; }
}
</style>
