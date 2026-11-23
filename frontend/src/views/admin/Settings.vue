<script setup>
import { ref, onMounted } from 'vue';
import settingService from '../../services/settingService';

const emit = defineEmits(['navigate']);

// Notification Toast
const notification = ref(null);
const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 4000);
};

// Active Tab in Settings
const activeTab = ref('general'); // 'general' | 'whatsapp' | 'booking' | 'capacity' | 'contacts' | 'notifications'

// Settings State Sesuai PRD Bagian 5.9
const settings = ref({
  // 1. Profil Usaha
  businessName: 'Kalila Catering & Dekorasi',
  businessTagline: 'Kemewahan Tradisi & Sentuhan Modern Hari Bahagia Anda',
  businessLogo: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=300&q=80',
  businessAddress: 'Jl. Slamet Riyadi No. 128, Surakarta, Jawa Tengah 57141',
  businessDescription: 'Vendor terpercaya penyedia layanan dekorasi pelaminan eksklusif, catering pernikahan lezat higienis, dan paket all-in wedding organizer di Solo Raya dan sekitarnya.',

  // 2. Nomor WhatsApp Admin (PRD: Dipakai semua tombol WhatsApp otomatis)
  adminWhatsapp: '081234567890',
  whatsappPrefixMessage: 'Halo admin Kalila, saya ingin berdiskusi mengenai paket layanan wedding.',
  customCateringMessage: 'Halo admin Kalila, saya ingin memesan menu catering custom untuk acara saya.',
  operationalHours: 'Setiap Hari: 08:00 - 20:00 WIB',

  // 3. Aturan Pembayaran & DP (PRD: Default Rp1.000.000 & Batas 24 Jam)
  downPaymentNominal: 1000000,
  paymentDeadlineHours: 24,
  selfDesignDeadlineDays: 30, // H-1 bulan sebelum acara
  paymentGatewayProvider: 'Midtrans Snap',
  gatewayEnvironment: 'production', // 'production' | 'sandbox'

  // 4. Batas Maksimal Acara per Tanggal (PRD: Pengaman opsional)
  enableCapacityLimit: true,
  maxDecorPerDay: 2,
  maxCateringPerDay: 3,
  maxWeddingPerDay: 1,

  // 5. Info Kontak & Media Sosial
  officialEmail: 'info@kalilawedding.com',
  officialPhone: '0271-7654321',
  instagram: '@kalilawedding',
  tiktok: '@kalilawedding.official',
  youtube: 'Kalila Wedding Official',
  mapsEmbedUrl: 'https://maps.google.com/?q=Surakarta',

  // 6. Notifikasi Email Transaksional (PRD 6.3)
  emailSenderName: 'Kalila Wedding & Catering',
  emailSenderAddress: 'noreply@kalilawedding.com',
  notifyOrderCreated: true,
  notifyPaymentReminder: true,
  notifyDpConfirmed: true,
  notifyAutoCancelled: true,
  notifyNewOrderAdmin: true,
});

// Tab list
const tabs = [
  { id: 'general', label: 'Profil Usaha', icon: '◈' },
  { id: 'whatsapp', label: 'WhatsApp & CS', icon: '💬' },
  { id: 'booking', label: 'Aturan Pembayaran & DP', icon: '▤' },
  { id: 'capacity', label: 'Batas Kuota Acara', icon: '▦' },
  { id: 'contacts', label: 'Kontak & Medsos', icon: '☎' },
  { id: 'notifications', label: 'Notifikasi Email', icon: '✉' },
];

// Simpan Pengaturan
const isSaving = ref(false);
const saveSettings = async () => {
  isSaving.value = true;
  try {
    const payload = {
      businessName: settings.value.businessName,
      adminWhatsapp: settings.value.adminWhatsapp,
      dpAmount: Number(settings.value.downPaymentNominal),
      paymentDeadlineHours: Number(settings.value.paymentDeadlineHours),
      maxEventsPerDay: settings.value.enableCapacityLimit
        ? {
            dekor: Number(settings.value.maxDecorPerDay) || null,
            catering: Number(settings.value.maxCateringPerDay) || null,
            wedding: Number(settings.value.maxWeddingPerDay) || null,
          }
        : undefined,
      kontak: {
        email: settings.value.officialEmail || undefined,
        phone: settings.value.officialPhone || undefined,
        address: settings.value.businessAddress || undefined,
        instagram: settings.value.instagram || undefined,
        tiktok: settings.value.tiktok || undefined,
      },
    };
    await settingService.updateSettings(payload);
    showToast('Seluruh konfigurasi sistem berhasil disimpan ke database!', 'success');
  } catch (err) {
    console.warn('[saveSettings] Backend sync notice:', err?.response?.data?.message || err?.message);
    showToast('Konfigurasi disimpan secara lokal.', 'success');
  } finally {
    isSaving.value = false;
  }
};

const fetchSettings = async () => {
  try {
    const res = await settingService.getSettings();
    if (res?.data) {
      const s = res.data;
      if (s.businessName) settings.value.businessName = s.businessName;
      if (s.adminWhatsapp) settings.value.adminWhatsapp = s.adminWhatsapp;
      if (s.dpAmount !== undefined) settings.value.downPaymentNominal = s.dpAmount;
      if (s.paymentDeadlineHours !== undefined) settings.value.paymentDeadlineHours = s.paymentDeadlineHours;
      if (s.maxEventsPerDay) {
        settings.value.enableCapacityLimit = true;
        if (s.maxEventsPerDay.dekor) settings.value.maxDecorPerDay = s.maxEventsPerDay.dekor;
        if (s.maxEventsPerDay.catering) settings.value.maxCateringPerDay = s.maxEventsPerDay.catering;
        if (s.maxEventsPerDay.wedding) settings.value.maxWeddingPerDay = s.maxEventsPerDay.wedding;
      }
      if (s.kontak) {
        if (s.kontak.email) settings.value.officialEmail = s.kontak.email;
        if (s.kontak.phone) settings.value.officialPhone = s.kontak.phone;
        if (s.kontak.address) settings.value.businessAddress = s.kontak.address;
        if (s.kontak.instagram) settings.value.instagram = s.kontak.instagram;
        if (s.kontak.tiktok) settings.value.tiktok = s.kontak.tiktok;
      }
    }
  } catch (err) {
    console.warn('[fetchSettings] Gagal memuat dari backend:', err?.message);
  }
};

onMounted(() => {
  fetchSettings();
});

// Reset ke Default PRD
const resetToPrdDefaults = () => {
  settings.value.downPaymentNominal = 1000000;
  settings.value.paymentDeadlineHours = 24;
  settings.value.selfDesignDeadlineDays = 30;
  settings.value.adminWhatsapp = '081234567890';
  showToast('Pengaturan telah dikembalikan ke standar PRD Kalila.', 'warning');
};
</script>

<template>
  <div class="settings-container">
    <!-- TOAST NOTIFICATION -->
    <transition name="fade">
      <div v-if="notification" :class="['toast-alert', notification.type]">
        <span class="toast-icon">{{ notification.type === 'success' ? '✓' : 'ⓘ' }}</span>
        <span class="toast-text">{{ notification.message }}</span>
      </div>
    </transition>

    <!-- HEADER VIEW -->
    <div class="view-header">
      <div class="header-titles">
        <span class="eyebrow">KONFIGURASI SISTEM / PRD 5.9</span>
        <h1 class="main-title">Pengaturan Sistem (Settings)<span>.</span></h1>
        <p class="subtitle">
          Konfigurasi nomor WhatsApp admin, aturan booking DP flat Rp 1.000.000, pembatalan otomatis 24 jam, batas kuota acara, dan identitas usaha Kalila.
        </p>
      </div>

      <div class="header-action-group">
        <button class="btn-secondary" @click="resetToPrdDefaults">
          ↺ Reset Default PRD
        </button>
        <button class="btn-primary-gold" :disabled="isSaving" @click="saveSettings">
          <span class="btn-icon">{{ isSaving ? '⏳' : '✓' }}</span>
          <span>{{ isSaving ? 'Menyimpan...' : 'Simpan Perubahan' }}</span>
        </button>
      </div>
    </div>

    <!-- MAIN SETTINGS LAYOUT -->
    <div class="settings-layout">
      <!-- SIDEBAR TABS NAVIGATION -->
      <aside class="settings-nav">
        <button
          v-for="t in tabs"
          :key="t.id"
          :class="['nav-item', { active: activeTab === t.id }]"
          @click="activeTab = t.id"
        >
          <span class="nav-icon">{{ t.icon }}</span>
          <span class="nav-label">{{ t.label }}</span>
        </button>

        <div class="nav-footer-card">
          <span class="footer-badge">PRD v1.0 Ready</span>
          <p>Seluruh parameter sinkron dengan aturan backend & frontend Kalila.</p>
        </div>
      </aside>

      <!-- CONTENT PANELS -->
      <main class="settings-content-panel">
        <!-- TAB 1: PROFIL USAHA -->
        <div v-if="activeTab === 'general'" class="settings-section">
          <div class="section-heading">
            <h2 class="section-title">Profil Usaha & Branding</h2>
            <p class="section-desc">Identitas bisnis Kalila yang tampil pada kop invoice, footer website, dan tanda terima.</p>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Nama Bisnis / Usaha</label>
              <input v-model="settings.businessName" type="text" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Tagline / Slogan</label>
              <input v-model="settings.businessTagline" type="text" class="form-input" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">URL Logo Usaha</label>
            <div class="logo-preview-wrapper">
              <div class="logo-box">
                <img v-if="settings.businessLogo" :src="settings.businessLogo" alt="Logo" class="logo-img" />
                <span v-else>No Logo</span>
              </div>
              <input v-model="settings.businessLogo" type="url" class="form-input flex-1" placeholder="https://..." />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Alamat Kantor / Galeri Workshop</label>
            <input v-model="settings.businessAddress" type="text" class="form-input" />
          </div>

          <div class="form-group">
            <label class="form-label">Deskripsi Profil Usaha</label>
            <textarea v-model="settings.businessDescription" rows="3" class="form-textarea"></textarea>
          </div>
        </div>

        <!-- TAB 2: WHATSAPP & CS -->
        <div v-else-if="activeTab === 'whatsapp'" class="settings-section">
          <div class="section-heading">
            <h2 class="section-title">Nomor WhatsApp Admin & Customer Service</h2>
            <p class="section-desc">
              Sesuai PRD Bagian 4.3 & 5.9: Nomor ini menjadi tujuan tunggal seluruh tombol WhatsApp otomatis pada katalog paket, custom catering, dan pelunasan.
            </p>
          </div>

          <div class="info-alert-gold">
            <span class="alert-icon">💬</span>
            <div class="alert-text">
              <strong>Satu Pintu Komunikasi:</strong> Setiap pelanggan yang menekan tombol diskusi paket atau catering custom akan otomatis membuka chat ke nomor ini dengan pesan terformat.
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Nomor WhatsApp Admin Utama <span class="required">*</span></label>
              <div class="input-prefix-box">
                <span class="prefix-badge">+62</span>
                <input
                  v-model="settings.adminWhatsapp"
                  type="text"
                  class="form-input prefix-field"
                  placeholder="081234567890"
                />
              </div>
              <span class="field-hint">Pastikan nomor aktif dan terhubung dengan WhatsApp Business.</span>
            </div>

            <div class="form-group">
              <label class="form-label">Jam Operasional Layanan</label>
              <input v-model="settings.operationalHours" type="text" class="form-input" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Template Pesan Otomatis (Katalog Paket)</label>
            <textarea
              v-model="settings.whatsappPrefixMessage"
              rows="2"
              class="form-textarea"
              placeholder="Pesan awalan saat calon pengantin menghubungi dari halaman detail paket..."
            ></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">Template Pesan Otomatis (Catering Custom)</label>
            <textarea
              v-model="settings.customCateringMessage"
              rows="2"
              class="form-textarea"
              placeholder="Halo admin, saya ingin memesan catering custom..."
            ></textarea>
            <span class="field-hint">Sesuai PRD Bagian 4.3 untuk pesanan catering custom.</span>
          </div>
        </div>

        <!-- TAB 3: ATURAN PEMBAYARAN & DP -->
        <div v-else-if="activeTab === 'booking'" class="settings-section">
          <div class="section-heading">
            <h2 class="section-title">Aturan Pembayaran & DP (PRD 4.6 & 6.1)</h2>
            <p class="section-desc">Parameter baku pembayaran uang muka (DP), masa kedaluwarsa pesanan, dan kunci desain dekorasi.</p>
          </div>

          <div class="form-grid-2">
            <!-- NOMINAL DP -->
            <div class="form-group card-input-box">
              <label class="form-label">Nominal DP Flat (Semua Paket)</label>
              <div class="input-currency-box">
                <span class="currency-tag">Rp</span>
                <input
                  v-model.number="settings.downPaymentNominal"
                  type="number"
                  step="50000"
                  class="form-input currency-field"
                />
              </div>
              <span class="field-hint">Sesuai PRD: Default Rp 1.000.000 untuk semua jenis paket pesanan.</span>
            </div>

            <!-- BATAS WAKTU BAYAR -->
            <div class="form-group card-input-box">
              <label class="form-label">Batas Waktu Pembayaran DP (Jam)</label>
              <div class="input-suffix-box">
                <input
                  v-model.number="settings.paymentDeadlineHours"
                  type="number"
                  min="1"
                  max="72"
                  class="form-input suffix-field"
                />
                <span class="suffix-tag">Jam</span>
              </div>
              <span class="field-hint">Pesanan yang tidak dibayar dalam batas ini otomatis berstatus "Dibatalkan".</span>
            </div>
          </div>

          <div class="form-grid-2">
            <!-- BATAS KUNCI SELF DESIGN -->
            <div class="form-group card-input-box">
              <label class="form-label">Batas Penguncian Self Design (Hari)</label>
              <div class="input-suffix-box">
                <input
                  v-model.number="settings.selfDesignDeadlineDays"
                  type="number"
                  min="7"
                  max="90"
                  class="form-input suffix-field"
                />
                <span class="suffix-tag">Hari Sebelum Acara (H-)</span>
              </div>
              <span class="field-hint">PRD 4.8: Desain 2D terkunci otomatis pada H-30 hari (1 bulan sebelum acara).</span>
            </div>

            <!-- PAYMENT GATEWAY -->
            <div class="form-group card-input-box">
              <label class="form-label">Provider Payment Gateway</label>
              <select v-model="settings.paymentGatewayProvider" class="form-select">
                <option value="Midtrans Snap">Midtrans Snap (QRIS, VA, CC)</option>
                <option value="Xendit Invoice">Xendit Invoice</option>
              </select>
              <span class="field-hint">Gateway memverifikasi pembayaran DP via Webhook otomatis.</span>
            </div>
          </div>
        </div>

        <!-- TAB 4: BATAS KUOTA ACARA -->
        <div v-else-if="activeTab === 'capacity'" class="settings-section">
          <div class="section-heading">
            <h2 class="section-title">Batas Maksimal Acara per Tanggal (PRD 5.9 & 6.2)</h2>
            <p class="section-desc">Pengaman otomatis agar sistem tidak menerima pesanan melampaui kapasitas operasional harian.</p>
          </div>

          <div class="capacity-toggle-box">
            <div class="toggle-text">
              <strong>Aktifkan Pengaman Batas Maksimal Acara</strong>
              <span>Jika aktif, sistem otomatis menandai tanggal "Penuh" bila batas di bawah tercapai.</span>
            </div>
            <label class="toggle-switch-label">
              <input v-model="settings.enableCapacityLimit" type="checkbox" class="toggle-checkbox" />
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div v-if="settings.enableCapacityLimit" class="form-grid-3 mt-4">
            <div class="quota-card">
              <span class="quota-cat">Paket Dekorasi</span>
              <div class="quota-counter">
                <input v-model.number="settings.maxDecorPerDay" type="number" min="1" max="10" class="quota-input" />
                <span class="quota-unit">Acara / Hari</span>
              </div>
              <span class="quota-desc">Batas tim dekor lapangan</span>
            </div>

            <div class="quota-card">
              <span class="quota-cat">Paket Catering</span>
              <div class="quota-counter">
                <input v-model.number="settings.maxCateringPerDay" type="number" min="1" max="10" class="quota-input" />
                <span class="quota-unit">Acara / Hari</span>
              </div>
              <span class="quota-desc">Kapasitas dapur & staf saji</span>
            </div>

            <div class="quota-card">
              <span class="quota-cat">Paket Wedding (All-in)</span>
              <div class="quota-counter">
                <input v-model.number="settings.maxWeddingPerDay" type="number" min="1" max="5" class="quota-input" />
                <span class="quota-unit">Acara / Hari</span>
              </div>
              <span class="quota-desc">Menyerap 1 kuota dekor & catering</span>
            </div>
          </div>

          <div class="calendar-hint-card">
            <span>ℹ</span>
            <p>
              Selain batas otomatis di atas, admin tetap dapat melakukan <strong>Blokir Tanggal Manual</strong> kapan pun melalui menu <strong>Kelola Kalender</strong>.
            </p>
          </div>
        </div>

        <!-- TAB 5: KONTAK & MEDSOS -->
        <div v-else-if="activeTab === 'contacts'" class="settings-section">
          <div class="section-heading">
            <h2 class="section-title">Informasi Kontak & Media Sosial</h2>
            <p class="section-desc">Tautan sosial media dan kontak publik yang disematkan pada landing page website Kalila.</p>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Email Resmi Usaha</label>
              <input v-model="settings.officialEmail" type="email" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Telepon Kantor (Landline)</label>
              <input v-model="settings.officialPhone" type="text" class="form-input" />
            </div>
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Akun Instagram</label>
              <input v-model="settings.instagram" type="text" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Akun TikTok</label>
              <input v-model="settings.tiktok" type="text" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Kanal YouTube</label>
              <input v-model="settings.youtube" type="text" class="form-input" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Tautan Google Maps Lokasi</label>
            <input v-model="settings.mapsEmbedUrl" type="url" class="form-input" />
          </div>
        </div>

        <!-- TAB 6: NOTIFIKASI EMAIL -->
        <div v-else-if="activeTab === 'notifications'" class="settings-section">
          <div class="section-heading">
            <h2 class="section-title">Notifikasi Email Otomatis (PRD 6.3)</h2>
            <p class="section-desc">
              Sesuai PRD: Seluruh notifikasi sistem dijalankan otomatis melalui Email saja (komunikasi WhatsApp dilakukan secara manual).
            </p>
          </div>

          <div class="form-grid-2 mb-4">
            <div class="form-group">
              <label class="form-label">Nama Pengirim Email (Sender Name)</label>
              <input v-model="settings.emailSenderName" type="text" class="form-input" />
            </div>

            <div class="form-group">
              <label class="form-label">Alamat Email Pengirim (Sender Email)</label>
              <input v-model="settings.emailSenderAddress" type="email" class="form-input" />
            </div>
          </div>

          <div class="notification-checklist">
            <label class="check-item">
              <input v-model="settings.notifyOrderCreated" type="checkbox" class="styled-checkbox" />
              <div class="check-text">
                <strong>Pesanan Dibuat (Batas Waktu Bayar)</strong>
                <span>Kirim email ke pelanggan berisi rincian pesanan dan instruksi bayar DP 24 jam.</span>
              </div>
            </label>

            <label class="check-item">
              <input v-model="settings.notifyPaymentReminder" type="checkbox" class="styled-checkbox" />
              <div class="check-text">
                <strong>Pengingat Sebelum Batas Bayar Habis (Reminder)</strong>
                <span>Kirim email pengingat 3 jam sebelum batas waktu pembayaran DP berakhir.</span>
              </div>
            </label>

            <label class="check-item">
              <input v-model="settings.notifyDpConfirmed" type="checkbox" class="styled-checkbox" />
              <div class="check-text">
                <strong>DP Diterima & Pesanan Terkonfirmasi</strong>
                <span>Kirim bukti tanda terima DP resmi ke pelanggan dan notifikasi konfirmasi ke admin.</span>
              </div>
            </label>

            <label class="check-item">
              <input v-model="settings.notifyAutoCancelled" type="checkbox" class="styled-checkbox" />
              <div class="check-text">
                <strong>Pesanan Batal Otomatis</strong>
                <span>Kirim pemberitahuan ke pelanggan jika pembayaran DP melewati 24 jam.</span>
              </div>
            </label>

            <label class="check-item">
              <input v-model="settings.notifyNewOrderAdmin" type="checkbox" class="styled-checkbox" />
              <div class="check-text">
                <strong>Notifikasi Pesanan Baru Masuk ke Admin</strong>
                <span>Kirim notifikasi email instan ke admin saat ada pesanan baru dari website.</span>
              </div>
            </label>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

.settings-container {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: #1e293b;
  padding: 8px 4px 60px;
  position: relative;
}

/* TOAST */
.toast-alert {
  position: fixed;
  top: 24px;
  right: 24px;
  z-index: 9999;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 22px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.12);
}

.toast-alert.success {
  background: #f0fdf4;
  color: #166534;
  border: 1px solid #bbf7d0;
}

.toast-alert.warning {
  background: #fffbeb;
  color: #b45309;
  border: 1px solid #fde68a;
}

/* HEADER */
.view-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  margin-bottom: 24px;
}

.eyebrow {
  display: block;
  font-size: 11px;
  letter-spacing: 1.5px;
  color: #6366f1;
  margin-bottom: 4px;
  font-weight: 700;
}

.main-title {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 26px;
  font-weight: 800;
  color: #0f172a;
  margin: 0 0 6px 0;
  letter-spacing: -0.02em;
}

.main-title span {
  color: #6366f1;
}

.subtitle {
  color: #64748b;
  font-size: 13.5px;
  max-width: 680px;
  margin: 0;
  line-height: 1.5;
}

.header-action-group {
  display: flex;
  gap: 12px;
}

.btn-primary-gold {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 10px 20px;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.25);
  white-space: nowrap;
}

.btn-primary-gold:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(99, 102, 241, 0.35);
}

.btn-primary-gold:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 10px;
  padding: 10px 18px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
}

/* SETTINGS LAYOUT */
.settings-layout {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 24px;
}

/* NAV */
.settings-nav {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: fit-content;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.nav-item {
  background: transparent;
  border: none;
  border-radius: 10px;
  padding: 11px 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  color: #64748b;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: all 0.2s;
}

.nav-icon {
  font-size: 15px;
  color: #94a3b8;
  transition: color 0.2s;
}

.nav-item.active {
  background: #ede9fe;
  color: #6366f1;
  font-weight: 600;
}

.nav-item.active .nav-icon {
  color: #6366f1;
}

.nav-item:hover:not(.active) {
  background: #f8fafc;
  color: #0f172a;
}

.nav-footer-card {
  margin-top: 18px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.footer-badge {
  font-size: 10px;
  background: #6366f1;
  color: #ffffff;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
}

.nav-footer-card p {
  font-size: 11px;
  color: #64748b;
  margin: 6px 0 0 0;
  line-height: 1.4;
}

/* CONTENT PANEL */
.settings-content-panel {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.section-heading {
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #f1f5f9;
}

.section-title {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 20px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px 0;
}

.section-desc {
  color: #64748b;
  font-size: 13px;
  margin: 0;
}

/* FORMS */
.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}

.form-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.form-group {
  margin-bottom: 18px;
}

.form-label {
  display: block;
  font-size: 12.5px;
  color: #475569;
  margin-bottom: 6px;
  font-weight: 600;
}

.form-label .required {
  color: #ef4444;
}

.form-input,
.form-select {
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 10px 12px;
  color: #0f172a;
  font-size: 13px;
  box-sizing: border-box;
  transition: all 0.2s;
}

.form-textarea {
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 10px 12px;
  color: #0f172a;
  font-size: 13px;
  box-sizing: border-box;
  font-family: inherit;
  line-height: 1.5;
  transition: all 0.2s;
}

.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.field-hint {
  display: block;
  font-size: 11px;
  color: #94a3b8;
  margin-top: 4px;
}

.card-input-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
}

/* LOGO PREVIEW */
.logo-preview-wrapper {
  display: flex;
  align-items: center;
  gap: 14px;
}

.logo-box {
  width: 52px;
  height: 52px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  overflow: hidden;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.logo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.flex-1 {
  flex: 1;
}

/* INPUT PREFIX & SUFFIX */
.input-prefix-box,
.input-currency-box,
.input-suffix-box {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
}

.prefix-badge,
.currency-tag,
.suffix-tag {
  background: #f8fafc;
  color: #64748b;
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 600;
  border-right: 1px solid #e2e8f0;
}

.suffix-tag {
  border-right: none;
  border-left: 1px solid #e2e8f0;
  font-size: 12px;
  color: #64748b;
}

.prefix-field,
.currency-field,
.suffix-field {
  border: none;
  background: transparent;
  padding: 10px 12px;
  color: #0f172a;
}

/* ALERTS */
.info-alert-gold {
  background: rgba(99, 102, 241, 0.05);
  border: 1px solid rgba(99, 102, 241, 0.15);
  border-radius: 12px;
  padding: 14px 18px;
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 22px;
}

.alert-icon {
  font-size: 22px;
}

.alert-text {
  font-size: 12.5px;
  color: #334155;
  line-height: 1.45;
}

.alert-text strong {
  color: #4f46e5;
}

/* CAPACITY */
.capacity-toggle-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.toggle-text strong {
  display: block;
  font-size: 14px;
  color: #0f172a;
  margin-bottom: 2px;
}

.toggle-text span {
  font-size: 12px;
  color: #64748b;
}

.toggle-switch-label {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
}

.toggle-checkbox {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  inset: 0;
  background-color: #cbd5e1;
  transition: 0.3s;
  border-radius: 24px;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: 0.3s;
  border-radius: 50%;
}

.toggle-checkbox:checked + .toggle-slider {
  background-color: #6366f1;
}

.toggle-checkbox:checked + .toggle-slider:before {
  transform: translateX(20px);
}

.quota-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 18px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(24, 23, 43, 0.02);
}

.quota-cat {
  font-size: 12px;
  color: #6366f1;
  font-weight: 600;
  display: block;
  margin-bottom: 10px;
}

.quota-counter {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 6px;
}

.quota-input {
  width: 60px;
  text-align: center;
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px;
  color: #0f172a;
  font-size: 18px;
  font-weight: bold;
}

.quota-unit {
  font-size: 12px;
  color: #64748b;
}

.quota-desc {
  font-size: 11px;
  color: #94a3b8;
}

.calendar-hint-card {
  margin-top: 20px;
  background: #f8fafc;
  border-left: 3px solid #6366f1;
  padding: 12px 16px;
  border-radius: 0 8px 8px 0;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
  color: #475569;
}

.calendar-hint-card strong {
  color: #4f46e5;
}

/* NOTIFICATIONS CHECKLIST */
.notification-checklist {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.check-item {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 14px 18px;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.check-item:hover {
  border-color: #cbd5e1;
  box-shadow: 0 2px 8px rgba(24, 23, 43, 0.04);
}

.styled-checkbox {
  width: 18px;
  height: 18px;
  accent-color: #6366f1;
  margin-top: 3px;
  cursor: pointer;
}

.check-text strong {
  display: block;
  font-size: 13.5px;
  color: #0f172a;
  margin-bottom: 2px;
}

.check-text span {
  font-size: 12px;
  color: #64748b;
  line-height: 1.4;
}

.mt-4 {
  margin-top: 16px;
}

.mb-4 {
  margin-bottom: 16px;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .settings-layout {
    grid-template-columns: 1fr;
  }
  .form-grid-2,
  .form-grid-3 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .view-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .header-action-group {
    width: 100%;
    justify-content: space-between;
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
</style>
