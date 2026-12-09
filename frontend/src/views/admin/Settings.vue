<template>
  <div class="studio-root">
    <!-- Toast Notification -->
    <Transition name="fade">
      <div v-if="notification" :class="['studio-toast', notification.type]">
        <span class="toast-dot"></span>
        <span>{{ notification.message }}</span>
      </div>
    </Transition>

    <!-- ==================== TOP STUDIO BAR ==================== -->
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
            <span v-if="isDirty" class="dirty-pill">Belum disimpan</span>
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
        <button
          v-if="leftMode === 'sections'"
          type="button"
          class="btn-outline-sm"
          @click="resetAppearance"
        >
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

      <!-- 2. CENTER CANVAS (SYSTEM SETTINGS OR FULL TOP-TO-BOTTOM LIVE PREVIEW) -->
      <main class="center-canvas">
        <!-- SYSTEM SETTINGS MODE -->
        <div v-if="leftMode === 'system'" class="system-settings-panel">
          <div class="system-header">
            <div>
              <h2>Pengaturan Sistem &amp; Operasional</h2>
              <p>Kelola identitas bisnis, WhatsApp admin, pembayaran DP &amp; QRIS, kuota acara, kontak, &amp; notifikasi.</p>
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
            <!-- Profil Usaha & WhatsApp -->
            <div v-if="activeSystemTab === 'general'" class="sys-grid">
              <div class="form-group full">
                <label class="field-label">Nama Bisnis / Vendor</label>
                <input v-model="settings.businessName" type="text" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">WhatsApp Admin Dekorasi (628xxx)</label>
                <input v-model="settings.adminWhatsapp" type="text" class="studio-input" placeholder="6281234567890" />
              </div>
              <div class="form-group">
                <label class="field-label">WhatsApp Admin Catering (628xxx)</label>
                <input v-model="settings.cateringWhatsapp" type="text" class="studio-input" placeholder="628156870982" />
              </div>
              <div class="form-group full">
                <label class="field-label">Alamat Studio / Kantor</label>
                <input v-model="settings.businessAddress" type="text" class="studio-input" />
              </div>
              <div class="form-group full">
                <label class="field-label">Link Google Maps Kantor (terhubung ke Contact Us)</label>
                <input
                  v-model="settings.mapsUrl"
                  type="url"
                  class="studio-input"
                  placeholder="https://maps.google.com/?q=..."
                />
              </div>
            </div>

            <!-- Pembayaran & DP + QRIS -->
            <div v-else-if="activeSystemTab === 'booking'" class="sys-grid">
              <div class="form-group">
                <label class="field-label">Nominal Minimal DP (Rp)</label>
                <input v-model.number="settings.downPaymentNominal" type="number" min="0" class="studio-input" />
              </div>
              <div class="form-group">
                <label class="field-label">Batas Waktu Pembayaran DP (Jam)</label>
                <input v-model.number="settings.paymentDeadlineHours" type="number" min="1" class="studio-input" />
              </div>

              <div class="form-group full" style="margin-top: 6px; padding-top: 12px; border-top: 1px dashed #e2e8f0;">
                <strong style="font-size: 12.5px; color: #0f172a;">🏦 Rekening 1 — Dekorasi / Wedding</strong>
              </div>
              <div class="form-group">
                <label class="field-label">Nama Bank (Dekorasi)</label>
                <input v-model="settings.bankName" type="text" class="studio-input" placeholder="Contoh: BCA" />
              </div>
              <div class="form-group">
                <label class="field-label">Nomor Rekening (Dekorasi)</label>
                <input v-model="settings.accountNumber" type="text" class="studio-input" placeholder="8023002530" />
              </div>
              <div class="form-group full">
                <label class="field-label">Nama / Label Rekening (Dekorasi)</label>
                <input v-model="settings.accountHolder" type="text" class="studio-input" placeholder="Decoration BCA" />
              </div>

              <div class="form-group full" style="margin-top: 6px; padding-top: 12px; border-top: 1px dashed #e2e8f0;">
                <strong style="font-size: 12.5px; color: #0f172a;">🍽️ Rekening 2 — Catering</strong>
              </div>
              <div class="form-group">
                <label class="field-label">Nama Bank (Catering)</label>
                <input v-model="settings.cateringBankName" type="text" class="studio-input" placeholder="Contoh: Mandiri" />
              </div>
              <div class="form-group">
                <label class="field-label">Nomor Rekening (Catering)</label>
                <input v-model="settings.cateringAccountNumber" type="text" class="studio-input" placeholder="8023002530" />
              </div>
              <div class="form-group full">
                <label class="field-label">Nama / Label Rekening (Catering)</label>
                <input v-model="settings.cateringAccountHolder" type="text" class="studio-input" placeholder="Catering Mandiri" />
              </div>

              <div class="form-group full">
                <label class="field-label">Gambar QRIS Pembayaran</label>
                <div class="qris-box">
                  <img v-if="settings.qrisUrl" :src="settings.qrisUrl" alt="QRIS" class="qris-preview" />
                  <div v-else class="qris-empty">Belum ada QRIS terunggah</div>
                  <div class="qris-actions">
                    <label class="btn-outline-sm cursor-pointer">
                      <span>{{ isUploadingQris ? 'Mengunggah...' : 'Upload QRIS' }}</span>
                      <input type="file" accept="image/*" class="hidden-file" @change="handleQrisUpload" />
                    </label>
                    <button v-if="settings.qrisUrl" type="button" class="btn-outline-sm text-red" @click="handleQrisDelete">
                      Hapus QRIS
                    </button>
                  </div>
                </div>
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
                <label class="field-label">Instagram (@username atau URL)</label>
                <input v-model="settings.instagram" type="text" class="studio-input" placeholder="@kalilacateringdekorasi" />
              </div>
              <div class="form-group">
                <label class="field-label">TikTok (@username atau URL)</label>
                <input v-model="settings.tiktok" type="text" class="studio-input" placeholder="@kalilacateringdekorasi" />
              </div>
              <div class="form-group">
                <label class="field-label">YouTube (@channel atau URL)</label>
                <input v-model="settings.youtube" type="text" class="studio-input" placeholder="https://youtube.com/@kalila" />
              </div>
              <div class="form-group full">
                <label class="field-label">Facebook (username atau URL)</label>
                <input v-model="settings.facebook" type="text" class="studio-input" placeholder="https://facebook.com/kalila" />
              </div>
            </div>

            <!-- Notifikasi Email -->
            <div v-else-if="activeSystemTab === 'notifications'" class="sys-grid">
              <div class="form-group full">
                <label class="field-label">Email Penerima Notifikasi Admin (pisahkan dengan koma, maks 5)</label>
                <input v-model="settings.adminEmailsText" type="text" class="studio-input" placeholder="admin1@kalila.com, admin2@kalila.com" />
              </div>
              <div class="form-group full">
                <label class="field-label">Email Penerima Notifikasi Owner (pisahkan dengan koma, maks 5)</label>
                <input v-model="settings.ownerEmailsText" type="text" class="studio-input" placeholder="owner@kalila.com" />
              </div>
            </div>
          </div>
        </div>

        <!-- FULL TOP-TO-BOTTOM LIVE WEBSITE PREVIEW CANVAS -->
        <div v-else class="preview-scroll-wrap">
          <div
            :class="['preview-frame', previewDevice]"
            :style="{
              '--accent-color': appearance.style.accentColor || '#D4AF6B',
              '--secondary-color': appearance.style.secondaryAccentColor || '#8B1E2F'
            }"
          >
            <!-- Fake Mini Navbar -->
            <div class="pv-navbar">
              <div class="pv-logo">{{ settings.businessName || 'Kalila' }}</div>
              <div class="pv-nav-links">
                <span>Beranda</span>
                <span>Katalog</span>
                <span>Portofolio</span>
                <span>Blog</span>
                <span>Kontak</span>
              </div>
            </div>

            <!-- 1. HERO SECTION -->
            <section
              :class="['pv-hero', { selected: selectedSection === 'hero' }]"
              @click="selectSection('hero')"
            >
              <span class="section-tag">1. Hero Section</span>
              <img :src="appearance.hero.backgroundImage || defaultHeroBg" alt="Hero Preview" class="pv-hero-bg" />
              <div
                class="pv-hero-overlay"
                :style="{ background: `linear-gradient(to bottom, rgba(0,0,0,${(appearance.style.heroOverlayOpacity ?? 45) / 100}), rgba(21,19,20,0.65))` }"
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
                  <span :class="['pv-btn-secondary', appearance.style.buttonRadius === 'rounded' ? 'rounded' : 'pill']">
                    {{ appearance.hero.secondaryBtnText || 'Lihat Portofolio' }} →
                  </span>
                </div>
              </div>

              <!-- 2. FEATURES STRIP -->
              <div
                v-if="appearance.style.showFeaturesStrip"
                :class="['pv-features-strip', { selected: selectedSection === 'features' }]"
                @click.stop="selectSection('features')"
              >
                <span class="section-tag">2. Fitur Unggulan</span>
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

            <!-- 3. STATS BAR -->
            <section
              v-if="appearance.style.showStatsBar"
              :class="['pv-stats-section', { selected: selectedSection === 'stats' }]"
              @click="selectSection('stats')"
            >
              <span class="section-tag">3. Statistik</span>
              <div class="pv-stats-card">
                <div class="pv-stat-box">
                  <div class="pv-stat-num"><span :style="{ color: appearance.style.accentColor }">+</span>{{ appearance.stats.vendor }}</div>
                  <div class="pv-stat-label">Mitra Vendor</div>
                </div>
                <div class="pv-stat-box">
                  <div class="pv-stat-num"><span :style="{ color: appearance.style.accentColor }">+</span>{{ appearance.stats.pelanggan }}</div>
                  <div class="pv-stat-label">Pelanggan</div>
                </div>
                <div class="pv-stat-box">
                  <div class="pv-stat-num"><span :style="{ color: appearance.style.accentColor }">+</span>{{ appearance.stats.acara }}</div>
                  <div class="pv-stat-label">Acara Terselenggara</div>
                </div>
                <div class="pv-stat-box">
                  <div class="pv-stat-num">{{ appearance.stats.pengalaman }}<span :style="{ color: appearance.style.accentColor }">+</span></div>
                  <div class="pv-stat-label">Tahun Pengalaman</div>
                </div>
              </div>
            </section>

            <!-- 4. ABOUT US -->
            <section
              v-if="appearance.style.showAboutSection"
              :class="['pv-about-section', { selected: selectedSection === 'about' }]"
              @click="selectSection('about')"
            >
              <span class="section-tag">4. Tentang Kami</span>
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
                  <img :src="appearance.about.imageUrl || defaultAboutImg" alt="Tentang Kalila" class="pv-about-img" />
                </div>
              </div>
            </section>

            <!-- 5. WEDDING PACKAGE BANNER -->
            <section
              v-if="appearance.style.showWeddingPackage"
              :class="['pv-package-section', { selected: selectedSection === 'weddingPackage' }]"
              @click="selectSection('weddingPackage')"
            >
              <span class="section-tag">5. Paket Pernikahan</span>
              <img :src="appearance.weddingPackage.backgroundImage || defaultPackageBg" alt="Paket" class="pv-pkg-bg" />
              <div class="pv-pkg-overlay"></div>
              <div class="pv-pkg-content">
                <span class="pv-eyebrow" :style="{ color: appearance.style.accentColor }">{{ appearance.weddingPackage.kicker }}</span>
                <h2 :class="['pv-section-h2', appearance.style.headlineFont === 'sans' ? 'sans' : 'serif']">{{ appearance.weddingPackage.title }}</h2>
                <p class="pv-hero-desc left">{{ appearance.weddingPackage.description }}</p>
                <div class="pv-checklist">
                  <div v-for="(item, idx) in appearance.weddingPackage.items" :key="idx" class="pv-check-item">
                    <span class="pv-check-dot" :style="{ backgroundColor: appearance.style.secondaryAccentColor }">✓</span>
                    <span>{{ item }}</span>
                  </div>
                </div>
                <span
                  :class="['pv-btn-white-text', appearance.style.buttonRadius === 'rounded' ? 'rounded' : 'pill']"
                  :style="{ backgroundColor: appearance.style.secondaryAccentColor }"
                >
                  {{ appearance.weddingPackage.buttonText }} →
                </span>
              </div>
            </section>

            <!-- 6. WHY CHOOSE US -->
            <section
              v-if="appearance.style.showWhyUs"
              :class="['pv-why-section', { selected: selectedSection === 'whyUs' }]"
              @click="selectSection('whyUs')"
            >
              <span class="section-tag">6. Kenapa Harus Kalila</span>
              <div class="pv-center-hdr">
                <span class="pv-eyebrow" :style="{ color: appearance.style.accentColor }">{{ appearance.whyUs.kicker }}</span>
                <h2 :class="['pv-section-h2', appearance.style.headlineFont === 'sans' ? 'sans' : 'serif']">{{ appearance.whyUs.title }}</h2>
              </div>
              <div class="pv-why-grid">
                <div v-for="(card, cIdx) in appearance.whyUs.cards" :key="cIdx" class="pv-why-card">
                  <img :src="card.imageUrl || defaultReasonImgs[cIdx % defaultReasonImgs.length]" alt="" class="pv-why-img" />
                  <div class="pv-why-body">
                    <div class="pv-why-badge" :style="{ backgroundColor: appearance.style.secondaryAccentColor }">★</div>
                    <h4>{{ card.title }}</h4>
                    <p>{{ card.description }}</p>
                  </div>
                </div>
              </div>
            </section>

            <!-- 7. TESTIMONIALS -->
            <section
              v-if="appearance.style.showTestimonials"
              :class="['pv-testi-section', { selected: selectedSection === 'testimonials' }]"
              @click="selectSection('testimonials')"
            >
              <span class="section-tag">7. Testimoni</span>
              <div class="pv-center-hdr">
                <span class="pv-eyebrow" :style="{ color: appearance.style.accentColor }">{{ appearance.testimonials.kicker }}</span>
                <h2 :class="['pv-section-h2', appearance.style.headlineFont === 'sans' ? 'sans' : 'serif']">{{ appearance.testimonials.title }}</h2>
              </div>
              <div class="pv-testi-grid">
                <div v-for="(t, tIdx) in appearance.testimonials.items" :key="tIdx" class="pv-testi-card">
                  <img :src="avatarImgs[tIdx % avatarImgs.length]" alt="" class="pv-testi-avatar" />
                  <p class="pv-testi-quote">"{{ t.quote }}"</p>
                  <strong class="pv-testi-name">{{ t.name }}</strong>
                  <span class="pv-testi-event">{{ t.event }}</span>
                </div>
              </div>
            </section>

            <!-- 8. BLOG UPDATES -->
            <section
              v-if="appearance.style.showBlog"
              :class="['pv-blog-section', { selected: selectedSection === 'blog' }]"
              @click="selectSection('blog')"
            >
              <span class="section-tag">8. Blog Updates</span>
              <div class="pv-blog-hdr">
                <div>
                  <span class="pv-eyebrow" :style="{ color: appearance.style.accentColor }">{{ appearance.blog.kicker }}</span>
                  <h2 :class="['pv-section-h2', appearance.style.headlineFont === 'sans' ? 'sans' : 'serif']">{{ appearance.blog.title }}</h2>
                </div>
                <span class="pv-blog-link" :style="{ color: appearance.style.accentColor }">{{ appearance.blog.ctaText }} →</span>
              </div>
              <div class="pv-blog-grid">
                <div v-for="(b, bIdx) in appearance.blog.cards" :key="bIdx" class="pv-blog-card">
                  <img :src="b.imageUrl || defaultBlogImgs[bIdx % defaultBlogImgs.length]" alt="" class="pv-blog-img" />
                  <div class="pv-blog-body">
                    <span class="pv-blog-date" :style="{ color: appearance.style.accentColor }">{{ b.date }}</span>
                    <h4>{{ b.title }}</h4>
                    <p>{{ b.excerpt }}</p>
                  </div>
                </div>
              </div>
            </section>

            <!-- 9. FOOTER -->
            <footer
              v-if="appearance.style.showFooter"
              :class="['pv-footer', { selected: selectedSection === 'footer' }]"
              @click="selectSection('footer')"
            >
              <span class="section-tag">9. Footer &amp; Kontak</span>
              <div class="pv-footer-grid">
                <div>
                  <strong class="pv-footer-brand" :style="{ color: appearance.style.accentColor }">{{ settings.businessName }}</strong>
                  <p class="pv-footer-text">{{ settings.businessAddress }}</p>
                </div>
                <div>
                  <strong class="pv-footer-col-title" :style="{ color: appearance.style.accentColor }">Hubungi Kami</strong>
                  <p class="pv-footer-text">{{ settings.officialPhone }} · {{ settings.officialEmail }}</p>
                  <p class="pv-footer-text">IG: {{ settings.instagram }} · TikTok: {{ settings.tiktok }}</p>
                </div>
              </div>
              <div class="pv-footer-copy">{{ appearance.footer.copyright }}</div>
            </footer>
          </div>
        </div>
      </main>

      <!-- 3. RIGHT INSPECTOR SIDEBAR -->
      <aside v-if="leftMode !== 'system'" class="right-inspector">
        <!-- Layers Quick Panel -->
        <div v-if="leftMode === 'layers'" class="inspector-section-list">
          <div class="inspector-breadcrumb">Default Page &gt; Layers</div>
          <h3 class="inspector-title">Struktur Halaman</h3>
          <div class="layers-scroll">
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
        </div>

        <!-- Default Inspector -->
        <template v-else>
          <div class="inspector-header">
            <div class="inspector-breadcrumb">Default Page &gt;</div>
            <div class="inspector-title-row">
              <h3 class="inspector-title">{{ currentSectionTitle }}</h3>
              <select v-model="selectedSection" class="section-jump-select">
                <option v-for="sec in sectionList" :key="sec.id" :value="sec.id">{{ sec.label }}</option>
              </select>
            </div>

            <div class="inspector-tabs">
              <button type="button" :class="['insp-tab', { active: inspectorTab === 'general' }]" @click="inspectorTab = 'general'">
                General
              </button>
              <button type="button" :class="['insp-tab', { active: inspectorTab === 'style' }]" @click="inspectorTab = 'style'">
                Style
              </button>
            </div>
          </div>

          <div class="inspector-body">
            <!-- GENERAL TAB -->
            <template v-if="inspectorTab === 'general'">
              <!-- 1. HERO -->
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
                      <button type="button" class="tb-btn" @click="appearance.hero.description = createDefaultAppearance().hero.description">↺ Default</button>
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
                      <input v-model="appearance.hero.primaryBtnLink" type="text" class="insp-input-sm mt-1" placeholder="Link (kosong = WhatsApp)" />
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
                    <img :src="appearance.hero.backgroundImage || defaultHeroBg" alt="Hero" class="img-thumb" />
                    <div class="img-picker-fields">
                      <span class="img-status-text">
                        {{ appearance.hero.backgroundImage ? 'Gambar kustom terpasang' : 'Menggunakan gambar bawaan' }}
                      </span>
                      <div class="img-action-row">
                        <label class="btn-upload-img">
                          Upload Gambar
                          <input type="file" accept="image/*" class="hidden-file" @change="(e) => handleImageFile(e, (val) => (appearance.hero.backgroundImage = val))" />
                        </label>
                        <button v-if="appearance.hero.backgroundImage" type="button" class="btn-link-xs text-red-link" @click="appearance.hero.backgroundImage = ''">Reset</button>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 2. FEATURES -->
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

              <!-- 3. STATS -->
              <template v-else-if="selectedSection === 'stats'">
                <div class="insp-group">
                  <label class="insp-label">Angka Statistik Beranda</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item"><span class="sub-tag">Mitra Vendor</span><input v-model.number="appearance.stats.vendor" type="number" class="insp-input-sm" /></div>
                    <div class="insp-sub-item"><span class="sub-tag">Pelanggan</span><input v-model.number="appearance.stats.pelanggan" type="number" class="insp-input-sm" /></div>
                    <div class="insp-sub-item"><span class="sub-tag">Acara Terselenggara</span><input v-model.number="appearance.stats.acara" type="number" class="insp-input-sm" /></div>
                    <div class="insp-sub-item"><span class="sub-tag">Tahun Pengalaman</span><input v-model.number="appearance.stats.pengalaman" type="number" class="insp-input-sm" /></div>
                  </div>
                </div>
              </template>

              <!-- 4. ABOUT -->
              <template v-else-if="selectedSection === 'about'">
                <div class="insp-group"><label class="insp-label">Judul Bagian</label><input v-model="appearance.about.title" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Paragraf 1</label><textarea v-model="appearance.about.paragraph1" rows="3" class="insp-textarea"></textarea></div>
                <div class="insp-group"><label class="insp-label">Paragraf 2</label><textarea v-model="appearance.about.paragraph2" rows="3" class="insp-textarea"></textarea></div>
                <div class="insp-group">
                  <label class="insp-label">Tombol</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <input v-model="appearance.about.buttonText" type="text" class="insp-input-sm" />
                      <input v-model="appearance.about.buttonLink" type="text" class="insp-input-sm mt-1" />
                    </div>
                  </div>
                </div>
                <div class="insp-group">
                  <label class="insp-label">Gambar Bagian Tentang</label>
                  <div class="img-picker-box">
                    <img :src="appearance.about.imageUrl || defaultAboutImg" alt="About" class="img-thumb" />
                    <div class="img-picker-fields">
                      <span class="img-status-text">
                        {{ appearance.about.imageUrl ? 'Gambar kustom terpasang' : 'Menggunakan gambar bawaan' }}
                      </span>
                      <div class="img-action-row">
                        <label class="btn-upload-img">
                          Upload Gambar
                          <input type="file" accept="image/*" class="hidden-file" @change="(e) => handleImageFile(e, (val) => (appearance.about.imageUrl = val))" />
                        </label>
                        <button v-if="appearance.about.imageUrl" type="button" class="btn-link-xs text-red-link" @click="appearance.about.imageUrl = ''">Reset</button>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 5. WEDDING PACKAGE BANNER -->
              <template v-else-if="selectedSection === 'weddingPackage'">
                <div class="insp-group"><label class="insp-label">Kicker / Label</label><input v-model="appearance.weddingPackage.kicker" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Judul</label><input v-model="appearance.weddingPackage.title" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Deskripsi</label><textarea v-model="appearance.weddingPackage.description" rows="2" class="insp-textarea"></textarea></div>
                <div class="insp-group">
                  <label class="insp-label">Daftar Item Paket</label>
                  <div class="insp-card-list">
                    <div v-for="(_, idx) in appearance.weddingPackage.items" :key="idx" class="insp-sub-item row-item">
                      <input v-model="appearance.weddingPackage.items[idx]" type="text" class="insp-input-sm" />
                      <button type="button" class="btn-icon-del" @click="appearance.weddingPackage.items.splice(idx, 1)">✕</button>
                    </div>
                    <div class="insp-sub-item">
                      <button type="button" class="btn-link-xs" @click="appearance.weddingPackage.items.push('Layanan Baru')">+ Tambah Item</button>
                    </div>
                  </div>
                </div>
                <div class="insp-group">
                  <label class="insp-label">Tombol</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <input v-model="appearance.weddingPackage.buttonText" type="text" class="insp-input-sm" />
                      <input v-model="appearance.weddingPackage.buttonLink" type="text" class="insp-input-sm mt-1" />
                    </div>
                  </div>
                </div>
                <div class="insp-group">
                  <label class="insp-label">Gambar Latar</label>
                  <div class="img-picker-box">
                    <img :src="appearance.weddingPackage.backgroundImage || defaultPackageBg" alt="Pkg" class="img-thumb" />
                    <div class="img-picker-fields">
                      <span class="img-status-text">
                        {{ appearance.weddingPackage.backgroundImage ? 'Gambar kustom terpasang' : 'Menggunakan gambar bawaan' }}
                      </span>
                      <div class="img-action-row">
                        <label class="btn-upload-img">
                          Upload Gambar
                          <input type="file" accept="image/*" class="hidden-file" @change="(e) => handleImageFile(e, (val) => (appearance.weddingPackage.backgroundImage = val))" />
                        </label>
                        <button v-if="appearance.weddingPackage.backgroundImage" type="button" class="btn-link-xs text-red-link" @click="appearance.weddingPackage.backgroundImage = ''">Reset</button>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 6. WHY CHOOSE US -->
              <template v-else-if="selectedSection === 'whyUs'">
                <div class="insp-group"><label class="insp-label">Kicker / Label</label><input v-model="appearance.whyUs.kicker" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Judul Bagian</label><input v-model="appearance.whyUs.title" type="text" class="insp-input" /></div>
                <div v-for="(card, cIdx) in appearance.whyUs.cards" :key="cIdx" class="insp-group">
                  <label class="insp-label">Kartu {{ cIdx + 1 }}</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <span class="sub-tag">Judul</span>
                      <input v-model="card.title" type="text" class="insp-input-sm" />
                      <span class="sub-tag mt-2">Deskripsi</span>
                      <textarea v-model="card.description" rows="2" class="insp-input-sm"></textarea>
                      <span class="sub-tag mt-2">Foto Kartu</span>
                      <div class="img-picker-box mt-1">
                        <img :src="card.imageUrl || defaultReasonImgs[cIdx % defaultReasonImgs.length]" alt="Card" class="img-thumb" />
                        <div class="img-picker-fields">
                          <span class="img-status-text">{{ card.imageUrl ? 'Foto kustom' : 'Foto bawaan' }}</span>
                          <div class="img-action-row">
                            <label class="btn-upload-img">
                              Upload Gambar
                              <input type="file" accept="image/*" class="hidden-file" @change="(e) => handleImageFile(e, (val) => (card.imageUrl = val))" />
                            </label>
                            <button v-if="card.imageUrl" type="button" class="btn-link-xs text-red-link" @click="card.imageUrl = ''">Reset</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 7. TESTIMONIALS -->
              <template v-else-if="selectedSection === 'testimonials'">
                <div class="insp-group"><label class="insp-label">Kicker / Label</label><input v-model="appearance.testimonials.kicker" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Judul Bagian</label><input v-model="appearance.testimonials.title" type="text" class="insp-input" /></div>
                <div v-for="(item, idx) in appearance.testimonials.items" :key="idx" class="insp-group">
                  <label class="insp-label">Testimoni {{ idx + 1 }}</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <span class="sub-tag">Nama Klien</span>
                      <input v-model="item.name" type="text" class="insp-input-sm" />
                      <span class="sub-tag mt-2">Acara &amp; Tanggal</span>
                      <input v-model="item.event" type="text" class="insp-input-sm" />
                      <span class="sub-tag mt-2">Kutipan</span>
                      <textarea v-model="item.quote" rows="2" class="insp-input-sm"></textarea>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 8. BLOG UPDATES -->
              <template v-else-if="selectedSection === 'blog'">
                <div class="insp-group"><label class="insp-label">Kicker / Label</label><input v-model="appearance.blog.kicker" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Judul Bagian</label><input v-model="appearance.blog.title" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Teks Link Kanan</label><input v-model="appearance.blog.ctaText" type="text" class="insp-input" /></div>
                <div v-for="(bCard, bIdx) in appearance.blog.cards" :key="bIdx" class="insp-group">
                  <label class="insp-label">Artikel Highlight {{ bIdx + 1 }}</label>
                  <div class="insp-card-list">
                    <div class="insp-sub-item">
                      <span class="sub-tag">Tanggal</span>
                      <input v-model="bCard.date" type="text" class="insp-input-sm" />
                      <span class="sub-tag mt-2">Judul</span>
                      <input v-model="bCard.title" type="text" class="insp-input-sm" />
                      <span class="sub-tag mt-2">Ringkasan</span>
                      <textarea v-model="bCard.excerpt" rows="2" class="insp-input-sm"></textarea>
                      <span class="sub-tag mt-2">Gambar Cover</span>
                      <div class="img-picker-box mt-1">
                        <img :src="bCard.imageUrl || defaultBlogImgs[bIdx % defaultBlogImgs.length]" alt="Blog" class="img-thumb" />
                        <div class="img-picker-fields">
                          <span class="img-status-text">{{ bCard.imageUrl ? 'Gambar kustom' : 'Gambar bawaan' }}</span>
                          <div class="img-action-row">
                            <label class="btn-upload-img">
                              Upload Gambar
                              <input type="file" accept="image/*" class="hidden-file" @change="(e) => handleImageFile(e, (val) => (bCard.imageUrl = val))" />
                            </label>
                            <button v-if="bCard.imageUrl" type="button" class="btn-link-xs text-red-link" @click="bCard.imageUrl = ''">Reset</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

              <!-- 9. FOOTER & KONTAK -->
              <template v-else-if="selectedSection === 'footer'">
                <div class="insp-group"><label class="insp-label">Nama Brand</label><input v-model="settings.businessName" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Alamat Studio</label><textarea v-model="settings.businessAddress" rows="2" class="insp-textarea"></textarea></div>
                <div class="insp-group"><label class="insp-label">Telepon</label><input v-model="settings.officialPhone" type="text" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Email</label><input v-model="settings.officialEmail" type="email" class="insp-input" /></div>
                <div class="insp-group"><label class="insp-label">Teks Copyright</label><input v-model="appearance.footer.copyright" type="text" class="insp-input" /></div>
              </template>
            </template>

            <!-- STYLE TAB -->
            <template v-else>
              <div class="insp-group">
                <label class="insp-label">Warna Aksen Emas / Utama</label>
                <div class="color-picker-row">
                  <input v-model="appearance.style.accentColor" type="color" class="color-native" />
                  <input v-model="appearance.style.accentColor" type="text" class="insp-input-sm" />
                </div>
                <div class="swatch-row">
                  <button v-for="sw in ['#D4AF6B', '#DFBA73', '#E11D48', '#6366F1', '#10B981']" :key="sw" type="button" class="swatch-dot" :style="{ backgroundColor: sw }" @click="appearance.style.accentColor = sw"></button>
                </div>
              </div>

              <div class="insp-group">
                <label class="insp-label">Warna Aksen Sekunder (Badge / CTA Paket)</label>
                <div class="color-picker-row">
                  <input v-model="appearance.style.secondaryAccentColor" type="color" class="color-native" />
                  <input v-model="appearance.style.secondaryAccentColor" type="text" class="insp-input-sm" />
                </div>
              </div>

              <div class="insp-group">
                <label class="insp-label">Gelap Overlay Hero ({{ appearance.style.heroOverlayOpacity }}%)</label>
                <input v-model.number="appearance.style.heroOverlayOpacity" type="range" min="0" max="85" class="range-slider" />
              </div>

              <div class="insp-group">
                <label class="insp-label">Gaya Font Judul</label>
                <div class="segmented-row">
                  <button type="button" :class="['seg-btn', { active: appearance.style.headlineFont === 'serif' }]" @click="appearance.style.headlineFont = 'serif'">Serif Elegan</button>
                  <button type="button" :class="['seg-btn', { active: appearance.style.headlineFont === 'sans' }]" @click="appearance.style.headlineFont = 'sans'">Sans Modern</button>
                </div>
              </div>

              <div class="insp-group">
                <label class="insp-label">Bentuk Tombol</label>
                <div class="segmented-row">
                  <button type="button" :class="['seg-btn', { active: appearance.style.buttonRadius === 'pill' }]" @click="appearance.style.buttonRadius = 'pill'">Pill (Bulat)</button>
                  <button type="button" :class="['seg-btn', { active: appearance.style.buttonRadius === 'rounded' }]" @click="appearance.style.buttonRadius = 'rounded'">Rounded</button>
                </div>
              </div>

              <div class="insp-group">
                <label class="insp-label">Visibilitas Bagian Website</label>
                <div class="toggle-stack">
                  <label class="checkbox-row"><input v-model="appearance.style.showFeaturesStrip" type="checkbox" /><span>2. Strip 3 Fitur Unggulan</span></label>
                  <label class="checkbox-row"><input v-model="appearance.style.showStatsBar" type="checkbox" /><span>3. Bar Statistik Counter</span></label>
                  <label class="checkbox-row"><input v-model="appearance.style.showAboutSection" type="checkbox" /><span>4. Bagian Tentang Kami</span></label>
                  <label class="checkbox-row"><input v-model="appearance.style.showWeddingPackage" type="checkbox" /><span>5. Banner Paket Pernikahan</span></label>
                  <label class="checkbox-row"><input v-model="appearance.style.showWhyUs" type="checkbox" /><span>6. Kenapa Harus Kalila</span></label>
                  <label class="checkbox-row"><input v-model="appearance.style.showTestimonials" type="checkbox" /><span>7. Testimoni Klien</span></label>
                  <label class="checkbox-row"><input v-model="appearance.style.showBlog" type="checkbox" /><span>8. Artikel Blog Terbaru</span></label>
                  <label class="checkbox-row"><input v-model="appearance.style.showFooter" type="checkbox" /><span>9. Footer Website</span></label>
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
import { ref, computed, watch, onMounted } from 'vue';
import settingService from '../../services/settingService';
import defaultHeroBg from '../../assets/hero-bg.jpg';
import defaultAboutImg from '../../assets/about-wedding.jpg';
import defaultPackageBg from '../../assets/wedding-package-bg.jpg';
import iconDekorasi from '../../assets/icon-dekorasi.png';
import iconTim from '../../assets/icon-tim.png';
import iconLayanan from '../../assets/icon-layanan.png';
import reason1Img from '../../assets/reason-1.jpg';
import reason2Img from '../../assets/reason-2.jpg';
import reason3Img from '../../assets/reason-3.jpg';
import avatar1 from '../../assets/avatar-1.png';
import avatar2 from '../../assets/avatar-2.png';
import avatar3 from '../../assets/avatar-3.png';
import blog1Img from '../../assets/blog-1.jpg';
import blog2Img from '../../assets/blog-2.jpg';
import blog3Img from '../../assets/blog-3.jpg';

const featureIcons = [iconDekorasi, iconTim, iconLayanan];
const defaultReasonImgs = [reason1Img, reason2Img, reason3Img];
const avatarImgs = [avatar1, avatar2, avatar3];
const defaultBlogImgs = [blog1Img, blog2Img, blog3Img];

const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 3800);
};

const previewDevice = ref('desktop');
const leftMode = ref('sections');
const selectedSection = ref('hero');
const inspectorTab = ref('general');
const activeSystemTab = ref('general');
const isSaving = ref(false);
const isUploadingQris = ref(false);
const isDirty = ref(false);
const isHydrating = ref(true);

const systemTabs = [
  { id: 'general', label: 'Profil & WhatsApp' },
  { id: 'booking', label: 'Pembayaran & DP' },
  { id: 'contacts', label: 'Kontak & Medsos' },
  { id: 'notifications', label: 'Notifikasi Email' },
];

const sectionList = [
  { id: 'hero', label: '1. Hero Section', icon: '✦', toggleKey: null },
  { id: 'features', label: '2. Fitur Unggulan', icon: '◈', toggleKey: 'showFeaturesStrip' },
  { id: 'stats', label: '3. Bar Statistik', icon: '▤', toggleKey: 'showStatsBar' },
  { id: 'about', label: '4. Tentang Kami', icon: '◉', toggleKey: 'showAboutSection' },
  { id: 'weddingPackage', label: '5. Paket Pernikahan', icon: '❖', toggleKey: 'showWeddingPackage' },
  { id: 'whyUs', label: '6. Kenapa Kalila', icon: '★', toggleKey: 'showWhyUs' },
  { id: 'testimonials', label: '7. Testimoni', icon: '❝', toggleKey: 'showTestimonials' },
  { id: 'blog', label: '8. Blog Updates', icon: '✎', toggleKey: 'showBlog' },
  { id: 'footer', label: '9. Footer & Kontak', icon: '▬', toggleKey: 'showFooter' },
];

const currentSectionTitle = computed(() => {
  const found = sectionList.find((s) => s.id === selectedSection.value);
  return found ? found.label : '1. Hero Section';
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
  stats: { vendor: 298, pelanggan: 4080, acara: 3890, pengalaman: 20 },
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
  weddingPackage: {
    kicker: 'WEDDING PACKAGE',
    title: 'Paket Pernikahan',
    description: 'Kami menyediakan berbagai paket pernikahan yang bisa disesuaikan dengan kebutuhan dan anggaran Anda.',
    items: ['Wedding Organizer', 'Catering', 'Dekorasi', 'Make Up', 'Entertaint', 'Dokumentasi', 'Master of Ceremony (MC)', 'Venue'],
    buttonText: 'Lihat Paket',
    buttonLink: '/katalog/wedding',
    backgroundImage: '',
  },
  whyUs: {
    kicker: 'ALASAN MEMILIH KAMI',
    title: 'Kenapa Harus Kalila?',
    cards: [
      { title: '20+ Tahun Pengalaman', description: 'Kami telah dipercaya menangani ribuan acara pernikahan sejak 2005.', imageUrl: '' },
      { title: 'Free Konsultasi', description: 'Dapatkan konsultasi gratis untuk mewujudkan konsep pernikahan sesuai impian Anda.', imageUrl: '' },
      { title: 'Fleksibel Sesuai Budget', description: 'Kami menawarkan paket yang bisa disesuaikan dengan kebutuhan dan anggaran Anda.', imageUrl: '' },
    ],
  },
  testimonials: {
    kicker: 'TESTIMONIALS',
    title: 'Apa Kata Mereka?',
    items: [
      { name: 'Rina & Dika', event: 'Pernikahan, 12 Mei 2024', quote: 'Pelayanan Kalila sangat memuaskan, dari awal konsultasi sampai hari H semuanya berjalan lancar.' },
      { name: 'Sari & Fajar', event: 'Pernikahan, 3 Agustus 2024', quote: 'Timnya profesional, komunikatif, dan sangat membantu. Hasil dekorasi melebihi ekspektasi kami.' },
      { name: 'Dewi & Ardi', event: 'Pernikahan, 21 September 2024', quote: 'Makanannya enak, dekorasinya elegan, dan semua berjalan sesuai rencana.' },
    ],
  },
  blog: {
    kicker: 'ARTIKEL TERBARU',
    title: 'Blog Updates',
    ctaText: 'Lihat Semua',
    cards: [
      { date: '27 Jul 2024', title: '20 Tahun Kalila Catering & Dekorasi', excerpt: 'Perjalanan kami dalam menghadirkan momen spesial untuk Anda.', imageUrl: '' },
      { date: '17 Jul 2024', title: '5 Tren Suasana Acara Pernikahan untuk Tahun Ini', excerpt: 'Inspirasi tema dan dekorasi yang sedang populer di tahun ini.', imageUrl: '' },
      { date: '10 Jul 2024', title: 'Tips Memilih Dekorasi Pernikahan Sesuai Budget', excerpt: 'Panduan praktis agar pernikahan tetap indah tanpa menguras biaya.', imageUrl: '' },
    ],
  },
  footer: {
    tagline: 'Kalila Catering & Dekorasi',
    copyright: '© 2025 Kalila Catering & Dekorasi. All rights reserved.',
  },
  style: {
    accentColor: '#D4AF6B',
    secondaryAccentColor: '#8B1E2F',
    heroOverlayOpacity: 45,
    headlineFont: 'serif',
    buttonRadius: 'pill',
    showFeaturesStrip: true,
    showStatsBar: true,
    showAboutSection: true,
    showWeddingPackage: true,
    showWhyUs: true,
    showTestimonials: true,
    showBlog: true,
    showFooter: true,
  },
  isPublished: true,
  lastPublishedAt: null,
});

const appearance = ref(createDefaultAppearance());

const settings = ref({
  businessName: 'Kalila Catering & Dekorasi',
  businessAddress: 'Jl. Melati No. 21, Wonosari, Sleman, Yogyakarta',
  adminWhatsapp: '081234567890',
  downPaymentNominal: 1000000,
  paymentDeadlineHours: 24,
  bankName: 'BCA',
  accountNumber: '8023002530',
  accountHolder: 'Decoration BCA',
  cateringBankName: 'Mandiri',
  cateringAccountNumber: '8023002530',
  cateringAccountHolder: 'Catering Mandiri',
  qrisUrl: '',
  mapsUrl: '',
  officialEmail: 'info@kalila.co.id',
  officialPhone: '0812 3456 7890',
  cateringWhatsapp: '',
  instagram: '@kalilawedding',
  tiktok: '@kalilawedding.official',
  youtube: '',
  facebook: '',
  adminEmailsText: '',
  ownerEmailsText: '',
});

watch(
  [appearance, settings],
  () => {
    if (!isHydrating.value) isDirty.value = true;
  },
  { deep: true }
);

const handleImageFile = (event, setter) => {
  const file = event.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const maxWidth = 1280;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setter(canvas.toDataURL('image/jpeg', 0.82));
      showToast('Gambar berhasil dimuat ke preview!', 'success');
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
};

const handleQrisUpload = async (event) => {
  const file = event.target?.files?.[0];
  if (!file) return;
  isUploadingQris.value = true;
  try {
    const formData = new FormData();
    formData.append('qris', file);
    const res = await settingService.uploadQris(formData);
    settings.value.qrisUrl = res?.data?.qrisImage?.url || '';
    showToast('QRIS berhasil diunggah!', 'success');
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal mengunggah QRIS.', 'error');
  } finally {
    isUploadingQris.value = false;
  }
};

const handleQrisDelete = async () => {
  try {
    await settingService.deleteQris();
    settings.value.qrisUrl = '';
    showToast('QRIS berhasil dihapus.', 'success');
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menghapus QRIS.', 'error');
  }
};

const resetAppearance = () => {
  appearance.value = createDefaultAppearance();
  showToast('Tampilan dikembalikan ke default. Klik Publish untuk menerapkan.', 'warning');
};

const parseEmailList = (str) =>
  String(str || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);

const saveAll = async (publishNow = true) => {
  isSaving.value = true;
  try {
    appearance.value.isPublished = publishNow;
    if (publishNow) appearance.value.lastPublishedAt = new Date().toISOString();

    const payload = {
      businessName: settings.value.businessName,
      adminWhatsapp: settings.value.adminWhatsapp,
      dpAmount: Number(settings.value.downPaymentNominal) || 0,
      paymentDeadlineHours: Number(settings.value.paymentDeadlineHours) || 24,
      bankName: settings.value.bankName,
      accountNumber: settings.value.accountNumber,
      accountHolder: settings.value.accountHolder,
      cateringBankName: settings.value.cateringBankName,
      cateringAccountNumber: settings.value.cateringAccountNumber,
      cateringAccountHolder: settings.value.cateringAccountHolder,
      maxEventsPerDay: { dekor: null, catering: null, wedding: null },
      kontak: {
        email: settings.value.officialEmail || '',
        phone: settings.value.officialPhone || '',
        address: settings.value.businessAddress || '',
        cateringWhatsapp: settings.value.cateringWhatsapp || '',
        mapsUrl: settings.value.mapsUrl || '',
        instagram: settings.value.instagram || '',
        tiktok: settings.value.tiktok || '',
        youtube: settings.value.youtube || '',
        facebook: settings.value.facebook || '',
      },
      notificationRecipients: {
        adminEmails: parseEmailList(settings.value.adminEmailsText),
        ownerEmails: parseEmailList(settings.value.ownerEmailsText),
      },
      websiteAppearance: appearance.value,
    };

    await settingService.updateSettings(payload);
    isDirty.value = false;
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
  isHydrating.value = true;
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
    if (s.cateringBankName) settings.value.cateringBankName = s.cateringBankName;
    if (s.cateringAccountNumber) settings.value.cateringAccountNumber = s.cateringAccountNumber;
    if (s.cateringAccountHolder) settings.value.cateringAccountHolder = s.cateringAccountHolder;
    if (s.qrisImage?.url) settings.value.qrisUrl = s.qrisImage.url;
    if (s.kontak) {
      if (s.kontak.email) settings.value.officialEmail = s.kontak.email;
      if (s.kontak.phone) settings.value.officialPhone = s.kontak.phone;
      if (s.kontak.address) settings.value.businessAddress = s.kontak.address;
      if (s.kontak.cateringWhatsapp !== undefined) settings.value.cateringWhatsapp = s.kontak.cateringWhatsapp;
      if (s.kontak.mapsUrl !== undefined) settings.value.mapsUrl = s.kontak.mapsUrl;
      if (s.kontak.instagram) settings.value.instagram = s.kontak.instagram;
      if (s.kontak.tiktok) settings.value.tiktok = s.kontak.tiktok;
      if (s.kontak.youtube !== undefined) settings.value.youtube = s.kontak.youtube;
      if (s.kontak.facebook !== undefined) settings.value.facebook = s.kontak.facebook;
    }
    if (s.notificationRecipients) {
      settings.value.adminEmailsText = (s.notificationRecipients.adminEmails || []).join(', ');
      settings.value.ownerEmailsText = (s.notificationRecipients.ownerEmails || []).join(', ');
    }
    if (s.websiteAppearance) {
      const def = createDefaultAppearance();
      const web = s.websiteAppearance;
      appearance.value = {
        hero: { ...def.hero, ...(web.hero || {}) },
        features: Array.isArray(web.features) && web.features.length > 0 ? web.features : def.features,
        stats: { ...def.stats, ...(web.stats || {}) },
        about: { ...def.about, ...(web.about || {}) },
        weddingPackage: {
          ...def.weddingPackage,
          ...(web.weddingPackage || {}),
          items: Array.isArray(web.weddingPackage?.items) && web.weddingPackage.items.length > 0 ? web.weddingPackage.items : def.weddingPackage.items,
        },
        whyUs: {
          ...def.whyUs,
          ...(web.whyUs || {}),
          cards: Array.isArray(web.whyUs?.cards) && web.whyUs.cards.length > 0 ? web.whyUs.cards : def.whyUs.cards,
        },
        testimonials: {
          ...def.testimonials,
          ...(web.testimonials || {}),
          items: Array.isArray(web.testimonials?.items) && web.testimonials.items.length > 0 ? web.testimonials.items : def.testimonials.items,
        },
        blog: {
          ...def.blog,
          ...(web.blog || {}),
          cards: Array.isArray(web.blog?.cards) && web.blog.cards.length > 0 ? web.blog.cards : def.blog.cards,
        },
        footer: { ...def.footer, ...(web.footer || {}) },
        style: { ...def.style, ...(web.style || {}) },
        isPublished: web.isPublished !== false,
        lastPublishedAt: web.lastPublishedAt || null,
      };
    }
    isDirty.value = false;
  } catch (err) {
    console.warn('[Settings] Gagal memuat dari backend:', err?.message);
  } finally {
    setTimeout(() => {
      isHydrating.value = false;
    }, 50);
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
.topbar-left { display: flex; align-items: center; gap: 10px; }
.studio-brand-badge {
  width: 30px; height: 30px; border-radius: 8px; background: #0f172a; color: #fff;
  display: grid; place-items: center; font-weight: 800; font-size: 14px;
}
.page-meta { display: flex; flex-direction: column; }
.page-title-row { display: flex; align-items: center; gap: 8px; }
.page-name { font-size: 13px; font-weight: 700; color: #0f172a; }
.page-sub { font-size: 11px; color: #64748b; }

.status-pill, .dirty-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600;
}
.status-pill.published { background: #ecfdf5; color: #059669; }
.status-pill.draft { background: #fef3c7; color: #b45309; }
.dirty-pill { background: #eef2ff; color: #4338ca; }
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

.topbar-center { display: flex; align-items: center; gap: 12px; flex: 1; max-width: 500px; }
.device-switcher { display: flex; align-items: center; gap: 2px; background: #f1f5f9; padding: 3px; border-radius: 8px; }
.device-btn { width: 30px; height: 28px; border: none; background: transparent; border-radius: 6px; color: #64748b; display: grid; place-items: center; cursor: pointer; }
.device-btn.active { background: #ffffff; color: #0f172a; box-shadow: 0 1px 2px rgba(0,0,0,0.08); }
.url-preview-bar {
  flex: 1; height: 32px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;
  padding: 0 10px; display: flex; align-items: center; gap: 8px; font-size: 12px; color: #64748b;
}
.url-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.url-refresh { border: none; background: transparent; color: #64748b; cursor: pointer; font-size: 14px; }

.topbar-actions { display: flex; align-items: center; gap: 8px; }
.btn-outline-sm {
  padding: 7px 12px; border-radius: 8px; border: 1px solid #e2e8f0; background: #fff;
  color: #334155; font-size: 12px; font-weight: 600; text-decoration: none; cursor: pointer;
}
.btn-outline-sm:hover { background: #f8fafc; }
.text-red { color: #dc2626; border-color: #fecaca; }
.btn-save-draft {
  padding: 7px 14px; border-radius: 8px; border: 1px solid #cbd5e1; background: #fff;
  color: #0f172a; font-size: 12px; font-weight: 700; cursor: pointer;
}
.btn-publish {
  padding: 7px 16px; border-radius: 8px; border: none; background: #0f172a;
  color: #ffffff; font-size: 12px; font-weight: 700; cursor: pointer;
}
.btn-publish:hover { background: #1e293b; }

.studio-workspace { display: flex; flex: 1; min-height: 0; }
.left-rail {
  width: 68px; background: #ffffff; border-right: 1px solid #e2e8f0;
  padding: 12px 6px; display: flex; flex-direction: column; align-items: center; gap: 6px; flex-shrink: 0;
}
.rail-btn {
  width: 54px; padding: 9px 4px; border: none; background: transparent; border-radius: 10px;
  display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; color: #64748b; cursor: pointer;
}
.rail-btn:hover { background: #f8fafc; color: #0f172a; }
.rail-btn.active { background: #eef2ff; color: #4f46e5; }
.rail-divider { width: 32px; height: 1px; background: #e2e8f0; margin: 6px 0; }

/* CENTER CANVAS */
.center-canvas { flex: 1; background: #f1f5f9; overflow: auto; padding: 20px; display: flex; justify-content: center; }
.preview-scroll-wrap { width: 100%; display: flex; justify-content: center; align-items: flex-start; }
.preview-frame {
  background: #151314; border-radius: 12px; overflow: hidden;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.16); border: 1px solid #cbd5e1; transition: width 0.25s ease;
}
.preview-frame.desktop { width: 100%; max-width: 980px; }
.preview-frame.tablet { width: 720px; max-width: 100%; }
.preview-frame.mobile { width: 380px; max-width: 100%; }

.pv-navbar {
  height: 48px; padding: 0 22px; display: flex; align-items: center; justify-content: space-between;
  background: rgba(17, 17, 17, 0.85); border-bottom: 1px solid rgba(255,255,255,0.08); color: #fff;
}
.pv-logo { font-weight: 700; font-size: 13px; color: var(--accent-color); }
.pv-nav-links { display: flex; gap: 14px; font-size: 11px; color: #cbd5e1; }

.pv-hero, .pv-features-strip, .pv-stats-section, .pv-about-section,
.pv-package-section, .pv-why-section, .pv-testi-section, .pv-blog-section, .pv-footer {
  position: relative; cursor: pointer; outline: 2px solid transparent; outline-offset: -2px; transition: outline-color 0.15s;
}
.pv-hero:hover, .pv-features-strip:hover, .pv-stats-section:hover, .pv-about-section:hover,
.pv-package-section:hover, .pv-why-section:hover, .pv-testi-section:hover, .pv-blog-section:hover, .pv-footer:hover {
  outline-color: rgba(99, 102, 241, 0.55);
}
.selected { outline: 2px solid #6366f1 !important; }

.section-tag {
  position: absolute; top: 8px; left: 8px; z-index: 20; background: #4f46e5; color: #ffffff;
  font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; opacity: 0; pointer-events: none; transition: opacity 0.15s;
}
.selected > .section-tag,
section:hover > .section-tag,
div:hover > .section-tag,
footer:hover > .section-tag { opacity: 1; }

.pv-hero { min-height: 400px; display: flex; flex-direction: column; justify-content: space-between; padding: 36px 24px 20px; overflow: hidden; }
.pv-hero-bg, .pv-pkg-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.pv-hero-overlay { position: absolute; inset: 0; }
.pv-hero-content { position: relative; z-index: 2; max-width: 600px; margin: 20px auto; text-align: center; }
.pv-eyebrow-row { display: inline-flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.pv-line { width: 24px; height: 1.5px; }
.pv-eyebrow { font-size: 10px; letter-spacing: 2px; font-weight: 700; text-transform: uppercase; }
.pv-headline { font-size: 30px; color: #ffffff; margin: 0 0 10px; line-height: 1.15; }
.pv-headline.serif, .pv-section-h2.serif, .pv-about-title.serif { font-family: Georgia, serif; font-weight: 400; }
.pv-headline.sans, .pv-section-h2.sans, .pv-about-title.sans { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; }
.pv-hero-desc { font-size: 12px; color: rgba(255,255,255,0.9); line-height: 1.6; margin: 0 0 16px; }
.pv-hero-desc.left { max-width: 440px; }
.pv-hero-btns { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
.pv-btn-primary { padding: 8px 18px; color: #111111; font-size: 11px; font-weight: 700; display: inline-block; }
.pv-btn-white-text { padding: 8px 18px; color: #ffffff; font-size: 11px; font-weight: 700; display: inline-block; margin-top: 12px; }
.pv-btn-secondary { padding: 8px 18px; background: rgba(0,0,0,0.4); border: 1px solid rgba(255,255,255,0.7); color: #fff; font-size: 11px; font-weight: 600; }
.pill { border-radius: 999px; }
.rounded { border-radius: 8px; }

.pv-features-strip {
  position: relative; z-index: 3; background: rgba(0,0,0,0.65); backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 14px 18px; margin-top: 12px;
}
.pv-features-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.pv-feat-item { display: flex; align-items: center; gap: 10px; }
.pv-feat-icon { width: 32px; height: 32px; object-fit: contain; }
.pv-feat-title { font-size: 12px; font-weight: 700; color: #fff; }
.pv-feat-desc { font-size: 10px; color: #cbd5e1; }

.pv-stats-section { padding: 18px 24px; background: #151314; }
.pv-stats-card { background: #000; border-radius: 12px; padding: 18px; display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 12px; text-align: center; }
.pv-stat-num { font-family: Georgia, serif; font-size: 22px; color: #fff; }
.pv-stat-label { font-size: 10px; color: #94a3b8; margin-top: 2px; }

.pv-about-section, .pv-why-section, .pv-testi-section, .pv-blog-section { padding: 26px 24px; background: #151314; }
.pv-about-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; align-items: center; }
.pv-about-title { font-size: 22px; margin: 0 0 10px; font-style: italic; }
.pv-about-p { font-size: 11px; color: #cbd5e1; line-height: 1.6; margin: 0 0 10px; }
.pv-about-img-wrap { border-radius: 14px; overflow: hidden; height: 180px; }
.pv-about-img { width: 100%; height: 100%; object-fit: cover; }

.pv-package-section { min-height: 260px; padding: 28px 24px; display: flex; align-items: center; overflow: hidden; }
.pv-pkg-overlay { position: absolute; inset: 0; background: linear-gradient(to right, rgba(0,0,0,0.92), rgba(0,0,0,0.55), transparent); z-index: 1; }
.pv-pkg-content { position: relative; z-index: 2; max-width: 480px; }
.pv-section-h2 { font-size: 22px; color: #ffffff; margin: 4px 0 10px; }
.pv-checklist { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 11px; color: #fff; }
.pv-check-item { display: flex; align-items: center; gap: 6px; }
.pv-check-dot { width: 14px; height: 14px; border-radius: 50%; display: grid; place-items: center; font-size: 9px; color: #fff; }

.pv-center-hdr { text-align: center; margin-bottom: 16px; }
.pv-why-grid, .pv-testi-grid, .pv-blog-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; }
.pv-why-card { background: #ffffff; border-radius: 14px; overflow: hidden; color: #0f172a; text-align: center; }
.pv-why-img { width: 100%; height: 105px; object-fit: cover; }
.pv-why-body { padding: 0 12px 14px; }
.pv-why-badge { width: 28px; height: 28px; border-radius: 50%; color: #fff; display: grid; place-items: center; margin: -14px auto 8px; border: 2px solid #fff; font-size: 12px; }
.pv-why-body h4 { margin: 0 0 4px; font-size: 12px; font-weight: 700; }
.pv-why-body p { margin: 0; font-size: 10px; color: #475569; line-height: 1.4; }

.pv-testi-section { background: #1e1918; }
.pv-testi-card { background: #ffffff; border-radius: 14px; padding: 14px; color: #0f172a; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pv-testi-avatar { width: 34px; height: 34px; border-radius: 50%; object-fit: cover; }
.pv-testi-quote { font-size: 10px; color: #475569; margin: 4px 0; line-height: 1.45; }
.pv-testi-name { font-size: 11px; }
.pv-testi-event { font-size: 9px; color: #64748b; }

.pv-blog-hdr { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 14px; }
.pv-blog-link { font-size: 11px; font-weight: 700; }
.pv-blog-card { background: #181617; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; overflow: hidden; }
.pv-blog-img { width: 100%; height: 100px; object-fit: cover; }
.pv-blog-body { padding: 10px 12px; }
.pv-blog-date { font-size: 9px; font-weight: 600; }
.pv-blog-body h4 { margin: 4px 0; font-size: 11px; color: #fff; }
.pv-blog-body p { margin: 0; font-size: 10px; color: #94a3b8; }

.pv-footer { background: #120e0d; border-top: 1px solid rgba(212,175,107,0.2); padding: 20px 24px; color: #cbd5e1; }
.pv-footer-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 12px; }
.pv-footer-brand, .pv-footer-col-title { font-size: 12px; display: block; margin-bottom: 4px; }
.pv-footer-text { font-size: 10px; margin: 0 0 3px; color: #94a3b8; }
.pv-footer-copy { font-size: 10px; text-align: center; color: #64748b; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 10px; }

/* RIGHT INSPECTOR */
.right-inspector {
  width: 345px; background: #ffffff; border-left: 1px solid #e2e8f0;
  display: flex; flex-direction: column; flex-shrink: 0; overflow: hidden;
}
.inspector-header { padding: 14px 16px 0; border-bottom: 1px solid #e2e8f0; }
.inspector-breadcrumb { font-size: 11px; color: #64748b; margin-bottom: 4px; }
.inspector-title-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.inspector-title { font-size: 15px; font-weight: 800; color: #0f172a; margin: 0; }
.section-jump-select { font-size: 11px; padding: 4px 8px; border-radius: 6px; border: 1px solid #cbd5e1; background: #f8fafc; max-width: 145px; }
.inspector-tabs { display: flex; gap: 18px; }
.insp-tab { padding: 8px 2px; border: none; background: transparent; font-size: 13px; font-weight: 600; color: #64748b; border-bottom: 2px solid transparent; cursor: pointer; }
.insp-tab.active { color: #0f172a; border-bottom-color: #10b981; }

.inspector-body { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 14px; }
.insp-group { display: flex; flex-direction: column; gap: 6px; }
.insp-label { font-size: 12px; font-weight: 700; color: #1e293b; }
.req { color: #ef4444; }
.insp-input, .insp-textarea {
  width: 100%; padding: 9px 11px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 12px; color: #0f172a; font-family: inherit;
}
.insp-input.highlight-focus:focus { outline: none; border-color: #10b981; box-shadow: 0 0 0 2px rgba(16,185,129,0.15); }
.insp-card-list { border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background: #f8fafc; }
.insp-sub-item { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; display: flex; flex-direction: column; gap: 4px; }
.insp-sub-item:last-child { border-bottom: none; }
.insp-sub-item.row-item { flex-direction: row; align-items: center; gap: 6px; }
.btn-icon-del { border: none; background: #fee2e2; color: #dc2626; width: 24px; height: 24px; border-radius: 6px; cursor: pointer; font-size: 11px; }
.sub-tag { font-size: 11px; font-weight: 600; color: #64748b; }
.insp-input-sm { width: 100%; padding: 7px 9px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px; background: #fff; font-family: inherit; }
.mt-1 { margin-top: 4px; }
.mt-2 { margin-top: 6px; }

.rich-box { border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; }
.rich-toolbar { background: #f8fafc; border-bottom: 1px solid #e2e8f0; padding: 6px 10px; display: flex; align-items: center; justify-content: space-between; font-size: 11px; }
.tb-pill { font-weight: 600; color: #334155; }
.tb-btn { border: none; background: transparent; color: #4f46e5; font-size: 11px; font-weight: 600; cursor: pointer; }
.rich-textarea { width: 100%; padding: 10px; border: none; font-size: 12px; font-family: inherit; resize: vertical; }
.rich-textarea:focus { outline: none; }

.img-picker-box { display: flex; align-items: center; gap: 10px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px; background: #fff; }
.img-thumb { width: 52px; height: 52px; border-radius: 6px; object-fit: cover; flex-shrink: 0; border: 1px solid #e2e8f0; }
.img-picker-fields { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.img-status-text { font-size: 11px; color: #64748b; font-weight: 500; }
.img-action-row { display: flex; gap: 10px; align-items: center; }
.btn-upload-img {
  display: inline-flex; align-items: center; padding: 5px 10px; border-radius: 6px;
  background: #0f172a; color: #ffffff; font-size: 11px; font-weight: 600; cursor: pointer;
}
.btn-upload-img:hover { background: #1e293b; }
.btn-link-xs { border: none; background: transparent; color: #4f46e5; font-size: 11px; font-weight: 600; cursor: pointer; padding: 0; }
.text-red-link { color: #dc2626; }
.cursor-pointer { cursor: pointer; }
.hidden-file { display: none; }

.inspector-section-list { padding: 16px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
.layers-scroll { display: flex; flex-direction: column; gap: 8px; }
.layer-item {
  padding: 10px 12px; border: 1px solid #e2e8f0; border-radius: 8px;
  display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 600; cursor: pointer;
}
.layer-item.active { border-color: #6366f1; background: #eef2ff; color: #4338ca; }
.layer-left { display: flex; align-items: center; gap: 8px; }

.color-picker-row { display: flex; align-items: center; gap: 8px; }
.color-native { width: 38px; height: 32px; border: 1px solid #cbd5e1; border-radius: 6px; padding: 2px; cursor: pointer; }
.swatch-row { display: flex; gap: 8px; margin-top: 4px; }
.swatch-dot { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 0 1px #cbd5e1; cursor: pointer; }
.range-slider { width: 100%; }
.segmented-row { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.seg-btn { padding: 7px 10px; border: 1px solid #cbd5e1; background: #fff; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
.seg-btn.active { background: #0f172a; color: #fff; border-color: #0f172a; }
.toggle-stack { display: flex; flex-direction: column; gap: 8px; }
.checkbox-row { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500; cursor: pointer; }

/* SYSTEM SETTINGS */
.system-settings-panel { width: 100%; max-width: 900px; display: flex; flex-direction: column; gap: 16px; }
.system-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.system-header h2 { margin: 0 0 4px; font-size: 18px; }
.system-header p { margin: 0; font-size: 12px; color: #64748b; }
.system-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
.sys-tab-btn { padding: 8px 14px; border: 1px solid #cbd5e1; background: #fff; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
.sys-tab-btn.active { background: #0f172a; color: #fff; border-color: #0f172a; }
.system-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
.sys-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.form-group { display: flex; flex-direction: column; gap: 6px; }
.form-group.full { grid-column: 1 / -1; }
.field-label { font-size: 12px; font-weight: 700; color: #334155; }
.studio-input { padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 13px; }
.qris-box { display: flex; align-items: center; gap: 16px; padding: 12px; border: 1px dashed #cbd5e1; border-radius: 10px; }
.qris-preview { width: 88px; height: 88px; object-fit: contain; border-radius: 8px; border: 1px solid #e2e8f0; }
.qris-empty { font-size: 12px; color: #64748b; }
.qris-actions { display: flex; gap: 8px; }

@media (max-width: 1100px) {
  .studio-root { height: auto; }
  .studio-workspace { flex-direction: column; }
  .left-rail { width: 100%; flex-direction: row; justify-content: center; border-right: none; border-bottom: 1px solid #e2e8f0; }
  .right-inspector { width: 100%; border-left: none; border-top: 1px solid #e2e8f0; }
  .topbar-center { display: none; }
}
</style>
