<script setup>
import { ref, computed, onMounted } from 'vue';
import settingService from '../../services/settingService';

const isLoading = ref(true);
const isSaving = ref(false);
const notification = ref(null);

const showToast = (message, type = 'success') => {
  notification.value = { message, type };
  setTimeout(() => {
    notification.value = null;
  }, 3500);
};

const kicker = ref('TESTIMONIALS');
const sectionTitle = ref('Apa Kata Mereka?');
const testimonials = ref([]);
const searchQuery = ref('');

const showModal = ref(false);
const editingIndex = ref(-1);
const form = ref({
  name: '',
  event: '',
  quote: '',
  rating: 5,
  avatarUrl: '',
});

const filteredTestimonials = computed(() => {
  const q = searchQuery.value.toLowerCase().trim();
  if (!q) return testimonials.value.map((item, idx) => ({ ...item, _idx: idx }));
  return testimonials.value
    .map((item, idx) => ({ ...item, _idx: idx }))
    .filter(
      (item) =>
        (item.name || '').toLowerCase().includes(q) ||
        (item.event || '').toLowerCase().includes(q) ||
        (item.quote || '').toLowerCase().includes(q)
    );
});

const fetchTestimonials = async () => {
  isLoading.value = true;
  try {
    const res = await settingService.getSettings();
    const t = res?.data?.websiteAppearance?.testimonials;
    if (t) {
      kicker.value = t.kicker || 'TESTIMONIALS';
      sectionTitle.value = t.title || 'Apa Kata Mereka?';
      testimonials.value = Array.isArray(t.items)
        ? t.items.map((item) => ({
            name: item.name || '',
            event: item.event || '',
            quote: item.quote || '',
            rating: Number(item.rating) || 5,
            avatarUrl: item.avatarUrl || '',
          }))
        : [];
    }
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal memuat data testimoni dari database.', 'error');
  } finally {
    isLoading.value = false;
  }
};

const persistTestimonials = async (successMsg) => {
  isSaving.value = true;
  try {
    await settingService.updateSettings({
      websiteAppearance: {
        testimonials: {
          kicker: kicker.value.trim() || 'TESTIMONIALS',
          title: sectionTitle.value.trim() || 'Apa Kata Mereka?',
          items: testimonials.value.map((item) => ({
            name: item.name.trim(),
            event: item.event.trim(),
            quote: item.quote.trim(),
            rating: Math.min(5, Math.max(1, Number(item.rating) || 5)),
            avatarUrl: (item.avatarUrl || '').trim(),
          })),
        },
      },
    });
    showToast(successMsg);
  } catch (err) {
    showToast(err?.response?.data?.message || 'Gagal menyimpan testimoni ke MongoDB.', 'error');
  } finally {
    isSaving.value = false;
  }
};

const saveHeaderOnly = async () => {
  await persistTestimonials('Judul & label bagian testimoni berhasil disimpan.');
};

const openAddModal = () => {
  editingIndex.value = -1;
  form.value = {
    name: '',
    event: '',
    quote: '',
    rating: 5,
    avatarUrl: '',
  };
  showModal.value = true;
};

const openEditModal = (idx) => {
  const item = testimonials.value[idx];
  if (!item) return;
  editingIndex.value = idx;
  form.value = {
    name: item.name || '',
    event: item.event || '',
    quote: item.quote || '',
    rating: Number(item.rating) || 5,
    avatarUrl: item.avatarUrl || '',
  };
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
};

const submitForm = async () => {
  if (!form.value.name.trim() || !form.value.quote.trim()) {
    showToast('Nama klien dan isi testimoni wajib diisi.', 'error');
    return;
  }

  const entry = {
    name: form.value.name.trim(),
    event: form.value.event.trim() || 'Acara Pernikahan',
    quote: form.value.quote.trim(),
    rating: Math.min(5, Math.max(1, Number(form.value.rating) || 5)),
    avatarUrl: form.value.avatarUrl.trim(),
  };

  if (editingIndex.value >= 0) {
    testimonials.value.splice(editingIndex.value, 1, entry);
    await persistTestimonials('Testimoni berhasil diperbarui.');
  } else {
    testimonials.value.unshift(entry);
    await persistTestimonials('Testimoni baru berhasil ditambahkan.');
  }
  showModal.value = false;
};

const removeTestimonial = async (idx) => {
  const item = testimonials.value[idx];
  if (!item) return;
  if (!confirm(`Hapus testimoni dari "${item.name}"?`)) return;
  testimonials.value.splice(idx, 1);
  await persistTestimonials('Testimoni berhasil dihapus.');
};

const getInitials = (name) => {
  const parts = String(name || 'KL').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name || 'KL').slice(0, 2).toUpperCase();
};

onMounted(fetchTestimonials);
</script>

<template>
  <div class="kelola-testimoni-page">
    <!-- Toast Notification -->
    <div v-if="notification" class="toast-banner" :class="notification.type">
      <span>{{ notification.message }}</span>
    </div>

    <!-- Header -->
    <div class="page-header">
      <div>
        <h2 class="page-title">Kelola Testimoni Klien</h2>
        <p class="page-subtitle">
          Tambah, ubah, atau hapus ulasan klien yang ditampilkan langsung di beranda website.
        </p>
      </div>
      <button class="btn-primary" @click="openAddModal" :disabled="isSaving">
        <span>+ Tambah Testimoni</span>
      </button>
    </div>

    <!-- Section Title & Filter Bar -->
    <div class="section-config-card">
      <div class="config-grid">
        <div class="field-group">
          <label>Label / Kicker Section</label>
          <input v-model="kicker" type="text" placeholder="TESTIMONIALS" />
        </div>
        <div class="field-group">
          <label>Judul Utama Section</label>
          <input v-model="sectionTitle" type="text" placeholder="Apa Kata Mereka?" />
        </div>
        <div class="config-action">
          <button class="btn-secondary" @click="saveHeaderOnly" :disabled="isSaving">
            {{ isSaving ? 'Menyimpan...' : 'Simpan Header' }}
          </button>
        </div>
      </div>

      <div class="toolbar-row">
        <div class="search-box">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari nama pasangan, acara, atau isi testimoni..."
          />
        </div>
        <div class="count-pill">
          Total: <strong>{{ testimonials.length }}</strong> testimoni
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="state-box">
      <div class="spinner"></div>
      <p>Memuat data testimoni dari MongoDB...</p>
    </div>

    <!-- Empty State -->
    <div v-else-if="filteredTestimonials.length === 0" class="state-box">
      <p class="empty-title">Belum ada testimoni ditemukan</p>
      <p class="empty-desc">
        Klik tombol "+ Tambah Testimoni" untuk menambahkan ulasan klien pertama Anda.
      </p>
    </div>

    <!-- Testimonials Grid -->
    <div v-else class="testimoni-grid">
      <div v-for="item in filteredTestimonials" :key="item._idx" class="testimoni-card">
        <div class="card-top">
          <div class="client-info">
            <img
              v-if="item.avatarUrl"
              :src="item.avatarUrl"
              :alt="item.name"
              class="avatar-img"
            />
            <div v-else class="avatar-fallback">{{ getInitials(item.name) }}</div>
            <div>
              <h3 class="client-name">{{ item.name }}</h3>
              <p class="client-event">{{ item.event || 'Acara Pernikahan' }}</p>
            </div>
          </div>
          <div class="stars" :title="`Rating ${item.rating || 5} bintang`">
            <span v-for="s in 5" :key="s" :class="['star', { active: s <= (item.rating || 5) }]">★</span>
          </div>
        </div>

        <p class="client-quote">"{{ item.quote }}"</p>

        <div class="card-actions">
          <button class="btn-edit" @click="openEditModal(item._idx)" :disabled="isSaving">
            Edit
          </button>
          <button class="btn-delete" @click="removeTestimonial(item._idx)" :disabled="isSaving">
            Hapus
          </button>
        </div>
      </div>
    </div>

    <!-- Add/Edit Modal -->
    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <div class="modal-card">
        <div class="modal-header">
          <h3>{{ editingIndex >= 0 ? 'Edit Testimoni' : 'Tambah Testimoni Baru' }}</h3>
          <button class="modal-close" @click="closeModal">×</button>
        </div>

        <form @submit.prevent="submitForm" class="modal-body">
          <div class="field-group">
            <label>Nama Klien / Pasangan <span class="req">*</span></label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="Contoh: Rina & Dika"
            />
          </div>

          <div class="field-group">
            <label>Acara &amp; Tanggal</label>
            <input
              v-model="form.event"
              type="text"
              placeholder="Contoh: Pernikahan, 12 Mei 2025"
            />
          </div>

          <div class="two-cols">
            <div class="field-group">
              <label>Rating Bintang</label>
              <select v-model.number="form.rating">
                <option :value="5">5 Bintang (★★★★★)</option>
                <option :value="4">4 Bintang (★★★★☆)</option>
                <option :value="3">3 Bintang (★★★☆☆)</option>
                <option :value="2">2 Bintang (★★☆☆☆)</option>
                <option :value="1">1 Bintang (★☆☆☆☆)</option>
              </select>
            </div>
            <div class="field-group">
              <label>URL Foto Avatar (Opsional)</label>
              <input
                v-model="form.avatarUrl"
                type="url"
                placeholder="https://..."
              />
            </div>
          </div>

          <div class="field-group">
            <label>Isi Testimoni <span class="req">*</span></label>
            <textarea
              v-model="form.quote"
              rows="4"
              required
              placeholder="Tulis ulasan atau kesan pesan dari klien..."
            ></textarea>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-cancel" @click="closeModal">Batal</button>
            <button type="submit" class="btn-primary" :disabled="isSaving">
              {{ isSaving ? 'Menyimpan...' : editingIndex >= 0 ? 'Simpan Perubahan' : 'Tambahkan Testimoni' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kelola-testimoni-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  color: #0f172a;
}

.toast-banner {
  position: fixed;
  top: 20px;
  right: 24px;
  z-index: 1000;
  padding: 12px 18px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 600;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
}
.toast-banner.success {
  background: #065f46;
  color: #ecfdf5;
}
.toast-banner.error {
  background: #991b1b;
  color: #fef2f2;
}

.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #0f172a;
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #64748b;
}

.btn-primary {
  background: #8b1e2f;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
}
.btn-primary:hover:not(:disabled) {
  background: #701624;
}
.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  background: #0f172a;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.btn-secondary:hover:not(:disabled) {
  background: #1e293b;
}

.section-config-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.config-grid {
  display: grid;
  grid-template-columns: 1fr 1.4fr auto;
  gap: 12px;
  align-items: end;
}

@media (max-width: 768px) {
  .config-grid {
    grid-template-columns: 1fr;
  }
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-group label {
  font-size: 12px;
  font-weight: 600;
  color: #334155;
}

.field-group input,
.field-group select,
.field-group textarea {
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  color: #0f172a;
  background: #f8fafc;
  outline: none;
}

.field-group input:focus,
.field-group select:focus,
.field-group textarea:focus {
  border-color: #8b1e2f;
  background: #ffffff;
}

.req {
  color: #dc2626;
}

.toolbar-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}

.search-box {
  flex: 1;
  min-width: 240px;
}

.search-box input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
  background: #f8fafc;
}

.count-pill {
  font-size: 12px;
  color: #475569;
  background: #f1f5f9;
  padding: 6px 12px;
  border-radius: 999px;
}

.state-box {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 48px 20px;
  text-align: center;
  color: #64748b;
  font-size: 13px;
}

.empty-title {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
}

.empty-desc {
  margin: 0;
}

.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid #e2e8f0;
  border-top-color: #8b1e2f;
  border-radius: 50%;
  margin: 0 auto 10px;
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.testimoni-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}

.testimoni-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.client-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar-img {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #dfba73;
}

.avatar-fallback {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #fef3c7;
  color: #92400e;
  font-weight: 700;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid #dfba73;
}

.client-name {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}

.client-event {
  margin: 2px 0 0;
  font-size: 12px;
  color: #64748b;
}

.stars {
  display: flex;
  gap: 2px;
  font-size: 13px;
}
.star {
  color: #cbd5e1;
}
.star.active {
  color: #d4af6b;
}

.client-quote {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: #334155;
  flex: 1;
}

.card-actions {
  display: flex;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid #f1f5f9;
}

.btn-edit,
.btn-delete {
  flex: 1;
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
}

.btn-edit {
  background: #f8fafc;
  color: #1e293b;
  border-color: #cbd5e1;
}
.btn-edit:hover {
  background: #e2e8f0;
}

.btn-delete {
  background: #fef2f2;
  color: #b91c1c;
  border-color: #fecaca;
}
.btn-delete:hover {
  background: #fee2e2;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 900;
}

.modal-card {
  width: 100%;
  max-width: 520px;
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.modal-close {
  border: none;
  background: transparent;
  font-size: 22px;
  color: #64748b;
  cursor: pointer;
}

.modal-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.two-cols {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 12px;
}
@media (max-width: 560px) {
  .two-cols {
    grid-template-columns: 1fr;
  }
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 8px;
}

.btn-cancel {
  background: #f1f5f9;
  color: #334155;
  border: none;
  border-radius: 10px;
  padding: 10px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
</style>
