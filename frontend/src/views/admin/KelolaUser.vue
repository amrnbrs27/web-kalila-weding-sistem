<script setup>
import { ref, computed, onMounted } from 'vue';
import userService from '../../services/userService';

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
const searchQuery = ref('');
const statusFilter = ref('all'); // 'all' | 'active' | 'inactive'
const viewMode = ref('table'); // 'table' | 'grid'

// Data Admin & Staf (Dari Database MongoDB)
const users = ref([]);

// Computed Filters
const filteredUsers = computed(() => {
  return users.value.filter((user) => {
    // Status filter
    const matchStatus =
      statusFilter.value === 'all' ||
      (statusFilter.value === 'active' && user.isActive) ||
      (statusFilter.value === 'inactive' && !user.isActive);

    // Search query
    const q = searchQuery.value.toLowerCase().trim();
    const matchSearch =
      !q ||
      user.name.toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q) ||
      user.whatsapp.includes(q);

    return matchStatus && matchSearch;
  });
});

// Metrik Pengguna
const totalUsersCount = computed(() => users.value.length);
const activeUsersCount = computed(() => users.value.filter((u) => u.isActive).length);
const inactiveUsersCount = computed(() => users.value.filter((u) => !u.isActive).length);

// Modal Create / Edit State
const showUserModal = ref(false);
const isEditing = ref(false);
const currentUserId = ref(null);

const form = ref({
  name: '',
  email: '',
  whatsapp: '',
  password: '',
  confirmPassword: '',
  isActive: true,
});

const extractErrorMessage = (err, fallback = 'Operasi gagal diproses server.') => {
  const firstValidation = err?.response?.data?.errors?.[0]?.message;
  return firstValidation || err?.response?.data?.message || err?.message || fallback;
};

const openCreateModal = () => {
  isEditing.value = false;
  currentUserId.value = null;
  form.value = {
    name: '',
    email: '',
    whatsapp: '',
    password: '',
    confirmPassword: '',
    isActive: true,
  };
  showUserModal.value = true;
};

const openEditModal = (user) => {
  isEditing.value = true;
  currentUserId.value = user.id;
  form.value = {
    name: user.name,
    email: user.email,
    whatsapp: user.whatsapp === '-' ? '' : user.whatsapp,
    password: '',
    confirmPassword: '',
    isActive: user.isActive,
  };
  showUserModal.value = true;
};

const closeUserModal = () => {
  showUserModal.value = false;
};

const saveUser = async () => {
  if (!form.value.name.trim() || !form.value.email.trim()) {
    showToast('Nama lengkap dan email wajib diisi!', 'warning');
    return;
  }

  if (!isEditing.value) {
    if (!form.value.password.trim() || form.value.password.length < 8) {
      showToast('Password awal wajib diisi minimal 8 karakter (huruf & angka)!', 'warning');
      return;
    }
    if (!/[a-zA-Z]/.test(form.value.password) || !/[0-9]/.test(form.value.password)) {
      showToast('Password awal harus mengombinasikan huruf dan angka!', 'warning');
      return;
    }
    if (!form.value.confirmPassword) {
      showToast('Password admin yang sedang login wajib diisi untuk konfirmasi!', 'warning');
      return;
    }
  }

  if (isEditing.value) {
    try {
      const u = users.value.find((x) => x.id === currentUserId.value);
      if (u?._id) {
        await userService.updateAdminUser(u._id, {
          name: form.value.name.trim(),
          email: form.value.email.trim(),
          phone: form.value.whatsapp ? form.value.whatsapp.trim() : '',
        });
        if (u.isActive !== form.value.isActive && !u.isSuperAdmin) {
          await userService.updateStatus(u._id, form.value.isActive);
        }
        await fetchUsers();
      }
      showToast(`Data akun ${form.value.name} berhasil diperbarui!`, 'success');
      showUserModal.value = false;
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal memperbarui data akun admin.'), 'error');
    }
  } else {
    try {
      const res = await userService.createAdminUser({
        name: form.value.name.trim(),
        email: form.value.email.trim(),
        phone: form.value.whatsapp ? form.value.whatsapp.trim() : '',
        password: form.value.password,
        confirmPassword: form.value.confirmPassword,
      });
      const createdId = res?.data?._id;
      if (createdId && form.value.isActive === false) {
        await userService.updateStatus(createdId, false);
      }
      await fetchUsers();
      showToast(`Akun admin/staf ${form.value.name} berhasil ditambahkan ke database!`, 'success');
      showUserModal.value = false;
    } catch (err) {
      showToast(extractErrorMessage(err, 'Gagal membuat akun admin baru.'), 'error');
    }
  }
};

// Toggle Status Aktif / Nonaktif
const toggleUserStatus = async (user) => {
  if (user.isSuperAdmin) {
    showToast('Akun Administrator Utama tidak boleh dinonaktifkan!', 'warning');
    return;
  }
  const nextStatus = !user.isActive;
  try {
    if (user._id) {
      await userService.updateStatus(user._id, nextStatus);
      await fetchUsers();
    } else {
      user.isActive = nextStatus;
    }
    const statusStr = nextStatus ? 'diaktifkan kembali' : 'dinonaktifkan';
    showToast(`Akun ${user.name} berhasil ${statusStr}.`, 'success');
  } catch (err) {
    showToast(extractErrorMessage(err, 'Gagal mengubah status akun.'), 'error');
  }
};

// Modal Reset Password
const showPasswordModal = ref(false);
const targetUserForPassword = ref(null);
const newPasswordInput = ref('');
const resetConfirmPasswordInput = ref('');

const openResetPasswordModal = (user) => {
  targetUserForPassword.value = user;
  newPasswordInput.value = '';
  resetConfirmPasswordInput.value = '';
  showPasswordModal.value = true;
};

const executeResetPassword = async () => {
  if (!newPasswordInput.value.trim() || newPasswordInput.value.length < 8) {
    showToast('Password baru minimal 8 karakter (huruf & angka)!', 'warning');
    return;
  }
  if (!/[a-zA-Z]/.test(newPasswordInput.value) || !/[0-9]/.test(newPasswordInput.value)) {
    showToast('Password baru harus mengombinasikan huruf dan angka!', 'warning');
    return;
  }
  if (!resetConfirmPasswordInput.value) {
    showToast('Password admin yang sedang login wajib diisi!', 'warning');
    return;
  }
  try {
    if (targetUserForPassword.value?._id) {
      await userService.resetOtherPassword(
        targetUserForPassword.value._id,
        newPasswordInput.value,
        resetConfirmPasswordInput.value
      );
    }
    showToast(`Password untuk ${targetUserForPassword.value.name} berhasil diperbarui.`, 'success');
    showPasswordModal.value = false;
    targetUserForPassword.value = null;
  } catch (err) {
    showToast(extractErrorMessage(err, 'Gagal mereset password akun.'), 'error');
  }
};

// Modal Konfirmasi Hapus
const showDeleteModal = ref(false);
const userToDelete = ref(null);

const confirmDeleteUser = (user) => {
  if (user.isSuperAdmin) {
    showToast('Akun Administrator Utama tidak boleh dihapus!', 'warning');
    return;
  }
  userToDelete.value = user;
  showDeleteModal.value = true;
};

const executeDeleteUser = () => {
  if (userToDelete.value) {
    users.value = users.value.filter((u) => u.id !== userToDelete.value.id && u._id !== userToDelete.value.id);
    showToast(`Akun ${userToDelete.value.name} telah dihapus dari sistem.`, 'success');
  }
  showDeleteModal.value = false;
  userToDelete.value = null;
};

const fetchUsers = async () => {
  try {
    const res = await userService.getAdminUsers();
    const list = Array.isArray(res?.data)
      ? res.data
      : res?.data?.items || res?.data?.users || [];
    const avatarColors = ['#c8a96a', '#4ade80', '#60a5fa', '#f472b6', '#a78bfa', '#fbbf24'];
    users.value = list.map((u, idx) => ({
      id: u._id,
      _id: u._id,
      name: u.name,
      email: u.email,
      whatsapp: u.phone || '-',
      role: 'Admin / Staf',
      isActive: u.isActive !== false,
      isSuperAdmin: u.isSuperAdmin || u.email === 'admin@gmail.com',
      lastLogin: u.lastLoginAt ? u.lastLoginAt.split('T')[0] : 'Belum pernah login',
      createdAt: u.createdAt ? u.createdAt.split('T')[0] : '',
      avatarBg: avatarColors[idx % avatarColors.length],
    }));
  } catch (err) {
    console.warn('[KelolaUser] Gagal memuat dari backend:', err?.message);
  }
};

onMounted(() => {
  fetchUsers();
});
</script>

<template>
  <div class="kelola-user-container">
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
        <span class="eyebrow">PENGATURAN AKSES SISTEM</span>
        <h1 class="main-title">Kelola User (Admin / Staf)<span>.</span></h1>
        <p class="subtitle">
          Kelola akun staf operasional Kalila Catering & Dekorasi. Sesuai PRD, seluruh akun admin memiliki hak akses setara ke seluruh fitur dashboard.
        </p>
      </div>

      <div class="header-action-group">
        <button class="btn-primary-gold" @click="openCreateModal">
          <span class="btn-icon">＋</span>
          <span>Tambah Admin / Staf</span>
        </button>
      </div>
    </div>

    <!-- PRD INFO CALLOUT BANNER -->
    <div class="prd-info-banner">
      <div class="banner-icon">ℹ</div>
      <div class="banner-content">
        <strong>Aturan Hak Akses (PRD Bagian 5.8):</strong>
        <p>
          Seluruh akun admin dan staf memiliki hak akses yang sama (tanpa pembagian peran/role bertingkat).
          Data akun pelanggan terdaftar dikelola secara mandiri oleh pelanggan dan tidak dimodifikasi di menu ini.
        </p>
      </div>
    </div>

    <!-- STATS OVERVIEW CARDS -->
    <div class="stats-overview">
      <div class="stat-card">
        <div class="stat-icon-wrap gold">
          <span>♙</span>
        </div>
        <div class="stat-info">
          <span class="stat-label">Total Admin / Staf</span>
          <strong class="stat-value">{{ totalUsersCount }} Akun</strong>
          <span class="stat-sub">Terdaftar di database</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon-wrap green">
          <span>✓</span>
        </div>
        <div class="stat-info">
          <span class="stat-label">Akun Aktif</span>
          <strong class="stat-value">{{ activeUsersCount }} Akun</strong>
          <span class="stat-sub">Memiliki hak akses login</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon-wrap gray">
          <span>⊘</span>
        </div>
        <div class="stat-info">
          <span class="stat-label">Akun Nonaktif</span>
          <strong class="stat-value">{{ inactiveUsersCount }} Akun</strong>
          <span class="stat-sub">Akses dinonaktifkan</span>
        </div>
      </div>
    </div>

    <!-- TOOLBAR & FILTERS -->
    <div class="toolbar-panel">
      <div class="search-input-box">
        <span class="search-icon">⌕</span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari nama staf, email, atau no. WhatsApp..."
        />
        <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">✕</button>
      </div>

      <div class="filter-controls">
        <select v-model="statusFilter" class="select-filter">
          <option value="all">Semua Status Akun</option>
          <option value="active">Hanya Akun Aktif</option>
          <option value="inactive">Hanya Nonaktif</option>
        </select>

        <div class="view-toggle">
          <button
            :class="['toggle-btn', { active: viewMode === 'table' }]"
            title="Tampilan Tabel"
            @click="viewMode = 'table'"
          >
            ☰ Tabel
          </button>
          <button
            :class="['toggle-btn', { active: viewMode === 'grid' }]"
            title="Tampilan Kartu"
            @click="viewMode = 'grid'"
          >
            ▦ Kartu
          </button>
        </div>
      </div>
    </div>

    <!-- MAIN USERS CONTENT -->
    <!-- 1. TABLE VIEW -->
    <div v-if="viewMode === 'table' && filteredUsers.length > 0" class="table-container">
      <table class="users-table">
        <thead>
          <tr>
            <th>Pengguna / Nama</th>
            <th>Kontak WhatsApp</th>
            <th>Hak Akses</th>
            <th>Status Akun</th>
            <th>Terakhir Login</th>
            <th>Terdaftar</th>
            <th style="text-align: right;">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in filteredUsers" :key="user.id" :class="{ 'row-inactive': !user.isActive }">
            <td>
              <div class="user-profile-cell">
                <div class="user-avatar" :style="{ backgroundColor: user.avatarBg }">
                  {{ user.name.charAt(0) }}
                </div>
                <div class="user-names">
                  <div class="name-badge-row">
                    <strong class="user-full-name">{{ user.name }}</strong>
                    <span v-if="user.isSuperAdmin" class="superadmin-badge">Admin Utama</span>
                  </div>
                  <span class="user-email">{{ user.email }}</span>
                </div>
              </div>
            </td>

            <td>
              <a
                v-if="user.whatsapp && user.whatsapp !== '-'"
                :href="`https://wa.me/${user.whatsapp.replace(/^0/, '62')}`"
                target="_blank"
                class="wa-link"
              >
                <span>💬</span> {{ user.whatsapp }}
              </a>
              <span v-else class="text-muted">-</span>
            </td>

            <td>
              <span class="role-badge">
                <span class="role-dot"></span>
                {{ user.role }}
              </span>
            </td>

            <td>
              <span :class="['status-badge', user.isActive ? 'active' : 'inactive']">
                {{ user.isActive ? '● Aktif' : '○ Nonaktif' }}
              </span>
            </td>

            <td>
              <span class="timestamp-text">{{ user.lastLogin }}</span>
            </td>

            <td>
              <span class="date-text">{{ user.createdAt }}</span>
            </td>

            <td>
              <div class="table-actions">
                <!-- EDIT -->
                <button class="btn-table-action" title="Edit Akun" @click="openEditModal(user)">
                  ✎
                </button>

                <!-- RESET PASSWORD -->
                <button class="btn-table-action" title="Ubah Password" @click="openResetPasswordModal(user)">
                  🔑
                </button>

                <!-- TOGGLE ACTIVE / INACTIVE -->
                <button
                  :class="['btn-table-action', user.isActive ? 'btn-deactivate' : 'btn-activate']"
                  :title="user.isActive ? 'Nonaktifkan Akun' : 'Aktifkan Akun'"
                  :disabled="user.isSuperAdmin"
                  @click="toggleUserStatus(user)"
                >
                  {{ user.isActive ? '⊘' : '✓' }}
                </button>

                <!-- DELETE -->
                <button
                  class="btn-table-action danger"
                  title="Hapus Akun"
                  :disabled="user.isSuperAdmin"
                  @click="confirmDeleteUser(user)"
                >
                  🗑
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 2. GRID VIEW -->
    <div v-else-if="viewMode === 'grid' && filteredUsers.length > 0" class="users-grid">
      <div
        v-for="user in filteredUsers"
        :key="user.id"
        :class="['user-card', { 'card-inactive': !user.isActive }]"
      >
        <div class="user-card-header">
          <div class="user-avatar-lg" :style="{ backgroundColor: user.avatarBg }">
            {{ user.name.charAt(0) }}
          </div>
          <div class="user-card-badges">
            <span v-if="user.isSuperAdmin" class="superadmin-badge">Admin Utama</span>
            <span :class="['status-badge', user.isActive ? 'active' : 'inactive']">
              {{ user.isActive ? '● Aktif' : '○ Nonaktif' }}
            </span>
          </div>
        </div>

        <div class="user-card-body">
          <h3 class="user-card-name">{{ user.name }}</h3>
          <span class="user-card-email">{{ user.email }}</span>

          <div class="user-card-details">
            <div class="detail-row">
              <span class="detail-label">WhatsApp:</span>
              <span class="detail-val">{{ user.whatsapp }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Hak Akses:</span>
              <span class="detail-val role-highlight">{{ user.role }}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Login Terakhir:</span>
              <span class="detail-val">{{ user.lastLogin }}</span>
            </div>
          </div>
        </div>

        <div class="user-card-footer">
          <button class="btn-card-action" @click="openEditModal(user)">✎ Edit</button>
          <button class="btn-card-action" @click="openResetPasswordModal(user)">🔑 Password</button>
          <button
            :class="['btn-card-action', user.isActive ? 'warn' : 'green']"
            :disabled="user.isSuperAdmin"
            @click="toggleUserStatus(user)"
          >
            {{ user.isActive ? 'Nonaktifkan' : 'Aktifkan' }}
          </button>
        </div>
      </div>
    </div>

    <!-- EMPTY STATE -->
    <div v-else class="empty-state">
      <div class="empty-icon">♙</div>
      <h3>Tidak Ada Akun yang Ditemukan</h3>
      <p>Tidak ada akun admin/staf yang cocok dengan filter atau kata kunci pencarian Anda.</p>
      <button class="btn-primary-gold" @click="openCreateModal">
        ＋ Daftarkan Admin Baru
      </button>
    </div>

    <!-- MODAL 1: TAMBAH / EDIT ADMIN & STAF -->
    <div v-if="showUserModal" class="modal-backdrop" @click.self="closeUserModal">
      <div class="modal-dialog">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">FORM KELOLA USER</span>
            <h2 class="modal-title">{{ isEditing ? 'Edit Akun Staf' : 'Tambah Admin / Staf Baru' }}</h2>
          </div>
          <button class="btn-close-modal" @click="closeUserModal">✕</button>
        </div>

        <form class="modal-body-form" @submit.prevent="saveUser">
          <div class="form-group">
            <label class="form-label">Nama Lengkap & Posisi <span class="required">*</span></label>
            <input
              v-model="form.name"
              type="text"
              class="form-input"
              placeholder="Contoh: Siti Rahma (Florist Lead)"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">Alamat Email Login <span class="required">*</span></label>
            <input
              v-model="form.email"
              type="email"
              class="form-input"
              placeholder="nama@kalilawedding.com"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">Nomor WhatsApp Operasional</label>
            <input
              v-model="form.whatsapp"
              type="tel"
              class="form-input"
              placeholder="081234567890"
            />
          </div>

          <div v-if="!isEditing" class="form-group">
            <label class="form-label">Password Login Awal <span class="required">*</span></label>
            <input
              v-model="form.password"
              type="password"
              class="form-input"
              placeholder="Minimal 8 karakter (kombinasi huruf & angka)"
              required
            />
          </div>

          <div v-if="!isEditing" class="form-group">
            <label class="form-label">Konfirmasi Password Admin Anda <span class="required">*</span></label>
            <input
              v-model="form.confirmPassword"
              type="password"
              class="form-input"
              placeholder="Masukkan password akun Anda yang sedang login"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">Status Akun</label>
            <div class="radio-status-group">
              <label class="radio-label">
                <input v-model="form.isActive" type="radio" :value="true" />
                <span>Aktif (Bisa Login ke Dashboard)</span>
              </label>
              <label class="radio-label">
                <input v-model="form.isActive" type="radio" :value="false" />
                <span>Nonaktif (Blokir Akses Masuk)</span>
              </label>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="closeUserModal">
              Batal
            </button>
            <button type="submit" class="btn-primary-gold">
              {{ isEditing ? 'Simpan Perubahan' : 'Tambahkan Akun' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL 2: RESET PASSWORD -->
    <div v-if="showPasswordModal && targetUserForPassword" class="modal-backdrop" @click.self="showPasswordModal = false">
      <div class="modal-dialog-sm">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">KEAMANAN AKUN</span>
            <h2 class="modal-title">Ubah Password</h2>
          </div>
          <button class="btn-close-modal" @click="showPasswordModal = false">✕</button>
        </div>

        <form class="modal-body-form" @submit.prevent="executeResetPassword">
          <p class="reset-desc">
            Masukkan password baru untuk akun <strong>{{ targetUserForPassword.name }}</strong> ({{ targetUserForPassword.email }}).
          </p>

          <div class="form-group">
            <label class="form-label">Password Baru <span class="required">*</span></label>
            <input
              v-model="newPasswordInput"
              type="password"
              class="form-input"
              placeholder="Minimal 8 karakter (kombinasi huruf & angka)"
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">Konfirmasi Password Admin Anda <span class="required">*</span></label>
            <input
              v-model="resetConfirmPasswordInput"
              type="password"
              class="form-input"
              placeholder="Masukkan password akun Anda yang sedang login"
              required
            />
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="showPasswordModal = false">
              Batal
            </button>
            <button type="submit" class="btn-primary-gold">
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL 3: KONFIRMASI HAPUS -->
    <div v-if="showDeleteModal && userToDelete" class="modal-backdrop" @click.self="showDeleteModal = false">
      <div class="modal-dialog-confirm">
        <div class="confirm-icon">⚠️</div>
        <h3>Hapus Akun Pengguna?</h3>
        <p>
          Apakah Anda yakin ingin menghapus akun <strong>"{{ userToDelete.name }}"</strong>? Akun ini tidak akan dapat login lagi ke sistem Kalila.
        </p>
        <div class="confirm-actions">
          <button class="btn-secondary" @click="showDeleteModal = false">Batal</button>
          <button class="btn-danger" @click="executeDeleteUser">Ya, Hapus Akun</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

.kelola-user-container {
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

.toast-alert.error {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

/* HEADER */
.view-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  margin-bottom: 20px;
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

.btn-primary-gold:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(99, 102, 241, 0.35);
}

.btn-icon {
  font-size: 16px;
}

/* PRD BANNER */
.prd-info-banner {
  background: rgba(99, 102, 241, 0.05);
  border: 1px solid rgba(99, 102, 241, 0.15);
  border-radius: 12px;
  padding: 14px 18px;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 24px;
}

.banner-icon {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #6366f1;
  color: #ffffff;
  display: grid;
  place-items: center;
  font-weight: bold;
  font-size: 14px;
  flex-shrink: 0;
}

.banner-content strong {
  display: block;
  font-size: 13px;
  color: #4f46e5;
  margin-bottom: 2px;
}

.banner-content p {
  margin: 0;
  font-size: 12.5px;
  color: #64748b;
  line-height: 1.45;
}

/* STATS */
.stats-overview {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
  transition: transform 0.2s, box-shadow 0.2s;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(24, 23, 43, 0.06);
}

.stat-icon-wrap {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  font-size: 20px;
}

.stat-icon-wrap.gold {
  background: rgba(127, 86, 217, 0.1);
  color: #7f56d9;
}

.stat-icon-wrap.green {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.stat-icon-wrap.gray {
  background: rgba(148, 163, 184, 0.15);
  color: #64748b;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-label {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 2px;
  font-weight: 500;
}

.stat-value {
  font-size: 22px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.2;
}

.stat-sub {
  font-size: 11px;
  color: #94a3b8;
}

/* TOOLBAR */
.toolbar-panel {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.search-input-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 12px;
  color: #94a3b8;
  font-size: 14px;
}

.search-input-box input {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px 30px 8px 32px;
  color: #0f172a;
  font-size: 13px;
  width: 280px;
  transition: all 0.2s;
}

.search-input-box input:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.clear-search {
  position: absolute;
  right: 8px;
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
}

.filter-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.select-filter {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 8px 12px;
  color: #334155;
  font-size: 13px;
  outline: none;
}

.select-filter:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.view-toggle {
  display: flex;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
}

.toggle-btn {
  background: transparent;
  border: none;
  color: #64748b;
  padding: 7px 12px;
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 500;
  transition: all 0.2s;
}

.toggle-btn.active {
  background: #6366f1;
  color: #ffffff;
}

/* TABLE */
.table-container {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  overflow-x: auto;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.users-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 13px;
}

.users-table th {
  background: #f8fafc;
  color: #64748b;
  padding: 12px 16px;
  font-weight: 600;
  border-bottom: 1px solid #e2e8f0;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.users-table td {
  padding: 14px 16px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
  color: #334155;
}

.users-table tr:hover {
  background: #f8fafc;
}

.users-table tr.row-inactive {
  opacity: 0.65;
}

.user-profile-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: #ffffff;
  background: #6366f1;
  font-weight: bold;
  display: grid;
  place-items: center;
  font-size: 14px;
}

.user-names {
  display: flex;
  flex-direction: column;
}

.name-badge-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-full-name {
  color: #0f172a;
  font-size: 13.5px;
  font-weight: 600;
}

.superadmin-badge {
  background: #ede9fe;
  color: #6d28d9;
  border: 1px solid #ddd6fe;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 4px;
  font-weight: 600;
}

.user-email {
  font-size: 11.5px;
  color: #64748b;
}

.wa-link {
  color: #16a34a;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.5px;
  font-weight: 500;
}

.wa-link:hover {
  text-decoration: underline;
}

.role-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  color: #334155;
  font-weight: 500;
}

.role-dot {
  width: 6px;
  height: 6px;
  background: #6366f1;
  border-radius: 50%;
}

.status-badge {
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 600;
}

.status-badge.active {
  background: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.status-badge.inactive {
  background: #f1f5f9;
  color: #64748b;
  border: 1px solid #e2e8f0;
}

.timestamp-text {
  color: #0f172a;
  font-size: 12px;
  font-weight: 500;
}

.date-text {
  color: #64748b;
  font-size: 12px;
}

.table-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.btn-table-action {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  color: #64748b;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-table-action:hover:not(:disabled) {
  background: #f8fafc;
  color: #0f172a;
  border-color: #cbd5e1;
}

.btn-table-action.btn-deactivate {
  color: #f59e0b;
}

.btn-table-action.btn-activate {
  color: #16a34a;
}

.btn-table-action.danger:hover:not(:disabled) {
  background: #fee2e2;
  color: #dc2626;
  border-color: #fca5a5;
}

.btn-table-action:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* GRID VIEW */
.users-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 20px;
}

.user-card {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
  transition: transform 0.2s, box-shadow 0.2s;
}

.user-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(24, 23, 43, 0.06);
}

.user-card.card-inactive {
  opacity: 0.65;
  border-style: dashed;
}

.user-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 14px;
}

.user-avatar-lg {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  color: #ffffff;
  background: #6366f1;
  font-size: 18px;
  font-weight: bold;
  display: grid;
  place-items: center;
}

.user-card-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.user-card-name {
  font-size: 16px;
  color: #0f172a;
  font-weight: 700;
  margin: 0 0 2px 0;
}

.user-card-email {
  font-size: 12px;
  color: #64748b;
  display: block;
  margin-bottom: 16px;
}

.user-card-details {
  background: #f8fafc;
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 12px;
  margin-bottom: 18px;
  border: 1px solid #f1f5f9;
}

.detail-row {
  display: flex;
  justify-content: space-between;
}

.detail-label {
  color: #64748b;
}

.detail-val {
  color: #0f172a;
  font-weight: 500;
}

.detail-val.role-highlight {
  color: #6366f1;
  font-weight: 600;
}

.user-card-footer {
  margin-top: auto;
  display: flex;
  gap: 6px;
  border-top: 1px solid #f1f5f9;
  padding-top: 14px;
}

.btn-card-action {
  flex: 1;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 6px;
  padding: 6px 4px;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s;
}

.btn-card-action:hover:not(:disabled) {
  background: #f1f5f9;
  border-color: #94a3b8;
}

.btn-card-action.warn {
  color: #b45309;
}

.btn-card-action.green {
  color: #15803d;
}

.btn-card-action:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* EMPTY STATE */
.empty-state {
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
  padding: 50px 20px;
  text-align: center;
}

.empty-icon {
  font-size: 40px;
  color: #cbd5e1;
  margin-bottom: 12px;
}

.empty-state h3 {
  font-size: 18px;
  color: #0f172a;
  margin: 0 0 6px 0;
  font-weight: 700;
}

.empty-state p {
  color: #64748b;
  font-size: 13.5px;
  max-width: 420px;
  margin: 0 auto 20px;
}

/* MODALS */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: grid;
  place-items: center;
  padding: 20px;
  overflow-y: auto;
}

.modal-dialog {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  width: 100%;
  max-width: 520px;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.15);
}

.modal-dialog-sm {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  width: 100%;
  max-width: 440px;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.15);
}

.modal-dialog-confirm {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  width: 100%;
  max-width: 420px;
  padding: 24px;
  text-align: center;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.15);
}

.confirm-icon {
  font-size: 36px;
  margin-bottom: 12px;
}

.confirm-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.modal-eyebrow {
  font-size: 11px;
  color: #6366f1;
  letter-spacing: 1.5px;
  font-weight: 700;
}

.modal-title {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 20px;
  font-weight: 700;
  color: #0f172a;
  margin: 4px 0 0 0;
}

.btn-close-modal {
  background: transparent;
  border: none;
  color: #94a3b8;
  font-size: 20px;
  cursor: pointer;
  transition: color 0.2s;
}

.btn-close-modal:hover {
  color: #0f172a;
}

.modal-body-form {
  padding: 20px 24px;
}

.form-group {
  margin-bottom: 16px;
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

.form-input {
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 9px 12px;
  color: #0f172a;
  font-size: 13px;
  box-sizing: border-box;
  transition: all 0.2s;
}

.form-input:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.radio-status-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #334155;
  cursor: pointer;
}

.reset-desc {
  font-size: 13px;
  color: #64748b;
  line-height: 1.5;
  margin-bottom: 16px;
}

.reset-desc strong {
  color: #0f172a;
}

.modal-footer {
  padding-top: 16px;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}

.btn-secondary {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 8px;
  padding: 9px 18px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
}

.btn-danger {
  background: #dc2626;
  border: none;
  color: #fff;
  border-radius: 8px;
  padding: 9px 18px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .stats-overview {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .view-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .toolbar-panel {
    flex-direction: column;
    align-items: stretch;
  }
  .search-input-box input {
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
</style>
