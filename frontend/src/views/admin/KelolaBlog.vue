<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import postService from '../../services/postService';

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
const selectedCategory = ref('semua');
const statusFilter = ref('all'); // 'all' | 'published' | 'draft'
const searchQuery = ref('');
const viewMode = ref('grid'); // 'grid' | 'table'

// Kategori Blog
const categories = [
  { id: 'semua', label: 'Semua Kategori' },
  { id: 'tren-dekorasi', label: 'Tren Dekorasi' },
  { id: 'catering-menu', label: 'Menu & Catering' },
  { id: 'tips-pernikahan', label: 'Tips & Panduan' },
  { id: 'inspirasi-wedding', label: 'Inspirasi Pengantin' },
];

// Data Blog (Dari Database MongoDB)
const articles = ref([]);

// Computed Filters
const filteredArticles = computed(() => {
  return articles.value.filter((art) => {
    // Kategori
    const matchCategory =
      selectedCategory.value === 'semua' || art.category === selectedCategory.value;

    // Status
    const matchStatus =
      statusFilter.value === 'all' ||
      (statusFilter.value === 'published' && art.isPublished) ||
      (statusFilter.value === 'draft' && !art.isPublished);

    // Search query
    const query = searchQuery.value.toLowerCase().trim();
    const matchSearch =
      !query ||
      art.title.toLowerCase().includes(query) ||
      art.slug.toLowerCase().includes(query) ||
      art.author.toLowerCase().includes(query) ||
      art.tags.some((tag) => tag.toLowerCase().includes(query));

    return matchCategory && matchStatus && matchSearch;
  });
});

// Metrik Ringkasan
const totalArticlesCount = computed(() => articles.value.length);
const publishedCount = computed(() => articles.value.filter((a) => a.isPublished).length);
const draftCount = computed(() => articles.value.filter((a) => !a.isPublished).length);
const totalViewsCount = computed(() =>
  articles.value.reduce((acc, curr) => acc + (curr.views || 0), 0)
);

// Toggle Status Publish
const togglePublishStatus = async (art) => {
  const newStatus = art.isPublished ? 'draft' : 'published';
  try {
    if (art._id) {
      await postService.updateStatus(art._id, newStatus);
    }
    art.isPublished = !art.isPublished;
    const statusLabel = art.isPublished ? 'Dipublikasikan' : 'Diubah ke Draft';
    showToast(`Artikel "${art.title}" berhasil ${statusLabel}!`, 'success');
  } catch (err) {
    console.warn('[togglePublishStatus] Backend error:', err?.response?.data?.message || err?.message);
    showToast(err?.response?.data?.message || 'Gagal mengubah status artikel.', 'warning');
  }
};

// State Modal Form (Create / Edit)
const showCreateEditModal = ref(false);
const isEditing = ref(false);
const currentArticleId = ref(null);
const formSubmitting = ref(false);
const formError = ref('');

const form = ref({
  title: '',
  slug: '',
  category: 'tren-dekorasi',
  author: 'Admin Kalila',
  readTime: '5 menit baca',
  excerpt: '',
  content: '',
  tagsInput: '',
  isPublished: true,
});

// Upload File Foto Sampul (Tanpa URL)
const coverFileInputRef = ref(null);
const coverFile = ref(null);
const coverPreviewUrl = ref('');
const hasExistingCover = ref(false);
const removeExistingCoverFlag = ref(false);

const triggerCoverFileInput = () => {
  if (coverFileInputRef.value) {
    coverFileInputRef.value.click();
  }
};

const handleCoverFileChange = (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    formError.value = `Ukuran gambar "${file.name}" melebihi batas maksimal 5MB.`;
    if (coverFileInputRef.value) coverFileInputRef.value.value = '';
    return;
  }

  coverFile.value = file;
  coverPreviewUrl.value = URL.createObjectURL(file);
  removeExistingCoverFlag.value = false;
  formError.value = '';
};

const removeCoverSelection = () => {
  coverFile.value = null;
  if (coverPreviewUrl.value && coverPreviewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(coverPreviewUrl.value);
  }
  coverPreviewUrl.value = '';
  if (hasExistingCover.value) {
    removeExistingCoverFlag.value = true;
  }
  if (coverFileInputRef.value) {
    coverFileInputRef.value.value = '';
  }
};

// Helper auto-generate slug
const generateSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const onTitleChange = () => {
  if (!isEditing.value || !form.value.slug) {
    form.value.slug = generateSlug(form.value.title);
  }
};

const openCreateModal = () => {
  isEditing.value = false;
  currentArticleId.value = null;
  formError.value = '';
  form.value = {
    title: '',
    slug: '',
    category: 'tren-dekorasi',
    author: 'Admin Kalila',
    readTime: '5 menit baca',
    excerpt: '',
    content: '',
    tagsInput: 'pernikahan, tips, kalila',
    isPublished: true,
  };
  coverFile.value = null;
  coverPreviewUrl.value = '';
  hasExistingCover.value = false;
  removeExistingCoverFlag.value = false;
  if (coverFileInputRef.value) coverFileInputRef.value.value = '';
  showCreateEditModal.value = true;
};

const openEditModal = async (art) => {
  isEditing.value = true;
  currentArticleId.value = art._id || art.id;
  formError.value = '';

  let fullArt = art;
  if (art._id && !art.content) {
    try {
      const detailRes = await postService.getPostById(art._id);
      if (detailRes?.data) {
        fullArt = {
          ...art,
          content: detailRes.data.content || '',
          excerpt: detailRes.data.excerpt || art.excerpt || '',
          coverImage: detailRes.data.coverImage?.url || art.coverImage || '',
          tags: detailRes.data.tags || art.tags || [],
          author: detailRes.data.authorName || art.author || 'Admin Kalila',
        };
      }
    } catch (err) {
      console.warn('[openEditModal] Gagal memuat detail artikel:', err?.message);
    }
  }

  form.value = {
    title: fullArt.title,
    slug: fullArt.slug,
    category: fullArt.category,
    author: fullArt.author,
    readTime: fullArt.readTime || '5 menit baca',
    excerpt: fullArt.excerpt || '',
    content: fullArt.content || '',
    tagsInput: (fullArt.tags || []).join(', '),
    isPublished: fullArt.isPublished,
  };
  coverFile.value = null;
  coverPreviewUrl.value = fullArt.coverImage || '';
  hasExistingCover.value = Boolean(fullArt.coverImage);
  removeExistingCoverFlag.value = false;
  if (coverFileInputRef.value) coverFileInputRef.value.value = '';
  showCreateEditModal.value = true;
};

const closeCreateEditModal = () => {
  showCreateEditModal.value = false;
};

const saveArticle = async () => {
  formError.value = '';
  if (!form.value.title.trim() || form.value.title.trim().length < 3) {
    formError.value = 'Judul artikel wajib diisi (minimal 3 karakter)!';
    return;
  }
  const contentText = (form.value.content || '').trim();
  if (!contentText) {
    formError.value = 'Isi konten artikel wajib diisi!';
    return;
  }

  // Normalisasi tags sesuai aturan backend (lowercase, hanya huruf, angka, spasi, strip)
  const tagsArray = form.value.tagsInput
    .split(',')
    .map((t) => t.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim())
    .filter((t) => t.length >= 2 && t.length <= 30)
    .filter((t, idx, arr) => arr.indexOf(t) === idx)
    .slice(0, 5);

  const payload = {
    title: form.value.title.trim(),
    content: contentText,
    excerpt: form.value.excerpt ? form.value.excerpt.trim().slice(0, 300) : '',
    authorName: (form.value.author || 'Admin Kalila').trim().slice(0, 80),
    tags: tagsArray,
  };

  formSubmitting.value = true;
  try {
    let savedId = currentArticleId.value;
    const targetStatus = form.value.isPublished ? 'published' : 'draft';

    if (isEditing.value) {
      await postService.updatePost(savedId, payload);
      await postService.updateStatus(savedId, targetStatus);
    } else {
      const res = await postService.createPost(payload);
      savedId = res?.data?.id || res?.data?._id;
      if (savedId && targetStatus === 'published') {
        await postService.updateStatus(savedId, 'published');
      }
    }

    if (!savedId) {
      throw new Error('ID artikel tidak ditemukan dari server.');
    }

    // Upload atau hapus gambar sampul jika ada perubahan
    if (coverFile.value) {
      await postService.uploadCover(savedId, coverFile.value);
    } else if (isEditing.value && removeExistingCoverFlag.value) {
      try {
        await postService.deleteCover(savedId);
      } catch (delErr) {
        console.warn('[saveArticle] Gagal menghapus sampul:', delErr?.message);
      }
    }

    showToast(
      isEditing.value
        ? 'Artikel berhasil diperbarui!'
        : (form.value.isPublished ? 'Artikel baru berhasil diterbitkan!' : 'Artikel berhasil disimpan sebagai draft!'),
      'success'
    );
    showCreateEditModal.value = false;
    await fetchPosts();
  } catch (err) {
    console.error('[saveArticle] Error:', err);
    formError.value = err?.response?.data?.message || err?.message || 'Gagal menyimpan artikel.';
    showToast(formError.value, 'warning');
  } finally {
    formSubmitting.value = false;
  }
};

// State Modal Preview
const showPreviewModal = ref(false);
const previewArticle = ref(null);

const openPreviewModal = async (art) => {
  let fullArt = { ...art };
  if (art._id && !art.content) {
    try {
      const detailRes = await postService.getPostById(art._id);
      if (detailRes?.data) {
        fullArt = {
          ...art,
          content: detailRes.data.content || '',
          excerpt: detailRes.data.excerpt || art.excerpt || '',
          coverImage: detailRes.data.coverImage?.url || art.coverImage || '',
          tags: detailRes.data.tags || art.tags || [],
          author: detailRes.data.authorName || art.author || 'Admin Kalila',
        };
      }
    } catch (err) {
      console.warn('[openPreviewModal] Gagal memuat isi artikel:', err?.message);
    }
  }
  previewArticle.value = fullArt;
  showPreviewModal.value = true;
};

const closePreviewModal = () => {
  showPreviewModal.value = false;
};

// State Modal Hapus
const showDeleteModal = ref(false);
const articleToDelete = ref(null);

const confirmDelete = (art) => {
  articleToDelete.value = art;
  showDeleteModal.value = true;
};

const executeDelete = async () => {
  if (articleToDelete.value) {
    try {
      if (articleToDelete.value._id) {
        await postService.deletePost(articleToDelete.value._id);
      }
      articles.value = articles.value.filter((a) => a.id !== articleToDelete.value.id && a._id !== articleToDelete.value.id);
      showToast(`Artikel "${articleToDelete.value.title}" telah dihapus.`, 'success');
    } catch (err) {
      console.warn('[executeDelete] Backend error:', err?.response?.data?.message || err?.message);
      showToast(err?.response?.data?.message || 'Gagal menghapus artikel.', 'warning');
    }
  }
  showDeleteModal.value = false;
  articleToDelete.value = null;
};

const fetchPosts = async () => {
  try {
    const res = await postService.getPosts({ limit: 100 });
    const list = res?.data?.items || res?.data?.posts || (Array.isArray(res?.data) ? res.data : []);
    if (Array.isArray(list)) {
      articles.value = list.map((p) => {
        const postId = p._id || p.id;
        return {
          id: postId,
          _id: postId,
          title: p.title,
          slug: p.slug,
          category: p.category || 'tips-pernikahan',
          categoryLabel: p.category ? categories.find((c) => c.id === p.category)?.label || 'Tips' : 'Tips & Panduan',
          author: p.authorName || p.author?.name || 'Admin Kalila',
          publishedAt: p.publishedAt ? p.publishedAt.split('T')[0] : (p.createdAt ? p.createdAt.split('T')[0] : ''),
          readTime: p.readingTimeMinutes ? `${p.readingTimeMinutes} menit baca` : '5 menit baca',
          views: p.viewCount || 0,
          coverImage: p.cover || p.coverImage?.url || '',
          excerpt: p.excerpt || '',
          content: p.content || '',
          tags: p.tags || [],
          isPublished: p.status === 'published',
        };
      });
    } else {
      articles.value = [];
    }
  } catch (err) {
    console.warn('[KelolaBlog] Gagal memuat dari backend:', err?.message);
  }
};

onMounted(() => {
  fetchPosts();
});
</script>

<template>
  <div class="kelola-blog-container">
    <!-- TOAST NOTIFICATION -->
    <transition name="fade">
      <div v-if="notification" :class="['toast-alert', notification.type]">
        <span class="toast-icon">{{ notification.type === 'success' ? 'âœ“' : 'â“˜' }}</span>
        <span class="toast-text">{{ notification.message }}</span>
      </div>
    </transition>

    <!-- HEADER VIEW -->
    <div class="view-header">
      <div class="header-titles">
        <span class="eyebrow">MANAJEMEN KONTEN / ARTIKEL</span>
        <h1 class="main-title">Kelola Blog & Panduan Pengantin<span>.</span></h1>
        <p class="subtitle">
          Publikasikan artikel tips pernikahan, tren dekorasi pelaminan, panduan catering, dan inspirasi pengantin untuk calon klien Kalila.
        </p>
      </div>

      <div class="header-action-group">
        <button class="btn-primary-gold" @click="openCreateModal">
          <span class="btn-icon">ï¼‹</span>
          <span>Tulis Artikel Baru</span>
        </button>
      </div>
    </div>

    <!-- STATS OVERVIEW CARDS -->
    <div class="stats-overview">
      <div class="stat-card">
        <div class="stat-icon-wrap gold">
          <span>â–¤</span>
        </div>
        <div class="stat-info">
          <span class="stat-label">Total Artikel</span>
          <strong class="stat-value">{{ totalArticlesCount }}</strong>
          <span class="stat-sub">Semua topik panduan</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon-wrap green">
          <span>âœ“</span>
        </div>
        <div class="stat-info">
          <span class="stat-label">Dipublikasikan</span>
          <strong class="stat-value">{{ publishedCount }}</strong>
          <span class="stat-sub">Live di website customer</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon-wrap amber">
          <span>â—·</span>
        </div>
        <div class="stat-info">
          <span class="stat-label">Draft Disimpan</span>
          <strong class="stat-value">{{ draftCount }}</strong>
          <span class="stat-sub">Menunggu review/revisi</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon-wrap blue">
          <span>â—ˆ</span>
        </div>
        <div class="stat-info">
          <span class="stat-label">Total Pembaca (Views)</span>
          <strong class="stat-value">{{ totalViewsCount.toLocaleString('id-ID') }}</strong>
          <span class="stat-sub">Interaksi pembaca web</span>
        </div>
      </div>
    </div>

    <!-- TOOLBAR & FILTERS -->
    <div class="toolbar-panel">
      <!-- CATEGORY PILLS -->
      <div class="category-tabs">
        <button
          v-for="cat in categories"
          :key="cat.id"
          :class="['cat-tab', { active: selectedCategory === cat.id }]"
          @click="selectedCategory = cat.id"
        >
          {{ cat.label }}
        </button>
      </div>

      <!-- SEARCH & CONTROLS -->
      <div class="filter-controls">
        <div class="search-input-box">
          <span class="search-icon">âŒ•</span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari judul artikel, tag, penulis..."
          />
          <button v-if="searchQuery" class="clear-search" @click="searchQuery = ''">âœ•</button>
        </div>

        <select v-model="statusFilter" class="select-filter">
          <option value="all">Semua Status</option>
          <option value="published">Hanya Published</option>
          <option value="draft">Hanya Draft</option>
        </select>

        <div class="view-toggle">
          <button
            :class="['toggle-btn', { active: viewMode === 'grid' }]"
            title="Grid Tampilan Kartu"
            @click="viewMode = 'grid'"
          >
            â–¦
          </button>
          <button
            :class="['toggle-btn', { active: viewMode === 'table' }]"
            title="Tabel Rinci"
            @click="viewMode = 'table'"
          >
            â˜°
          </button>
        </div>
      </div>
    </div>

    <!-- MAIN ARTICLES CONTENT -->
    <!-- 1. GRID VIEW -->
    <div v-if="viewMode === 'grid' && filteredArticles.length > 0" class="articles-grid">
      <div
        v-for="art in filteredArticles"
        :key="art.id"
        :class="['article-card', { 'is-draft': !art.isPublished }]"
      >
        <!-- CARD COVER -->
        <div class="card-cover-wrapper">
          <img v-if="art.coverImage" :src="art.coverImage" :alt="art.title" class="card-cover-img" />
          <div v-else class="card-cover-empty">
            <span>📰</span>
          </div>
          <div class="cover-overlay">
            <button class="btn-quick-preview" @click="openPreviewModal(art)">
              <span>ðŸ‘</span> Pratinjau
            </button>
          </div>
          
          <div class="cover-badges">
            <span class="category-badge">{{ art.categoryLabel }}</span>
            <span :class="['status-badge', art.isPublished ? 'published' : 'draft']">
              {{ art.isPublished ? 'â— Published' : 'â—‹ Draft' }}
            </span>
          </div>
        </div>

        <!-- CARD BODY -->
        <div class="card-body">
          <div class="article-meta">
            <span class="meta-item"><span class="icon">â—·</span> {{ art.publishedAt }}</span>
            <span class="meta-separator">â€¢</span>
            <span class="meta-item"><span class="icon">âŒ›</span> {{ art.readTime }}</span>
            <span class="meta-separator">â€¢</span>
            <span class="meta-item"><span class="icon">ðŸ‘</span> {{ art.views }}</span>
          </div>

          <h3 class="article-title" @click="openPreviewModal(art)">{{ art.title }}</h3>
          
          <p class="article-excerpt">{{ art.excerpt }}</p>

          <div class="article-tags">
            <span v-for="(tag, idx) in art.tags" :key="idx" class="tag-pill">#{{ tag }}</span>
          </div>

          <div class="card-footer">
            <div class="author-block">
              <div class="author-avatar">{{ art.author.charAt(0) }}</div>
              <span class="author-name">{{ art.author }}</span>
            </div>

            <div class="card-action-buttons">
              <!-- TOGGLE PUBLISH BUTTON -->
              <button
                :class="['btn-icon-action', art.isPublished ? 'btn-unpublish' : 'btn-publish']"
                :title="art.isPublished ? 'Tarik ke Draft' : 'Publikasikan Sekarang'"
                @click="togglePublishStatus(art)"
              >
                {{ art.isPublished ? 'âœ• Unpublish' : 'âœ“ Publish' }}
              </button>

              <button class="btn-icon-action edit" title="Edit Artikel" @click="openEditModal(art)">
                âœŽ
              </button>

              <button class="btn-icon-action delete" title="Hapus Artikel" @click="confirmDelete(art)">
                ðŸ—‘
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. TABLE VIEW -->
    <div v-else-if="viewMode === 'table' && filteredArticles.length > 0" class="table-container">
      <table class="articles-table">
        <thead>
          <tr>
            <th style="width: 80px;">Cover</th>
            <th>Judul & Excerpt</th>
            <th>Kategori</th>
            <th>Penulis</th>
            <th>Tanggal</th>
            <th>Status</th>
            <th>Views</th>
            <th style="text-align: right;">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="art in filteredArticles" :key="art.id">
            <td>
              <img v-if="art.coverImage" :src="art.coverImage" :alt="art.title" class="table-thumb" />
              <div v-else class="table-thumb-empty">📰</div>
            </td>
            <td>
              <div class="table-title-wrap">
                <strong class="table-title" @click="openPreviewModal(art)">{{ art.title }}</strong>
                <span class="table-slug">/blog/{{ art.slug }}</span>
              </div>
            </td>
            <td>
              <span class="category-badge">{{ art.categoryLabel }}</span>
            </td>
            <td>
              <span class="table-text">{{ art.author }}</span>
            </td>
            <td>
              <span class="table-text-muted">{{ art.publishedAt }}</span>
            </td>
            <td>
              <span :class="['status-badge', art.isPublished ? 'published' : 'draft']">
                {{ art.isPublished ? 'â— Published' : 'â—‹ Draft' }}
              </span>
            </td>
            <td>
              <span class="table-views">{{ art.views }}</span>
            </td>
            <td>
              <div class="table-actions">
                <button class="btn-table-action" title="Pratinjau" @click="openPreviewModal(art)">
                  ðŸ‘
                </button>
                <button class="btn-table-action" title="Edit" @click="openEditModal(art)">
                  âœŽ
                </button>
                <button
                  :class="['btn-table-action', art.isPublished ? 'unpublish' : 'publish']"
                  :title="art.isPublished ? 'Tarik ke Draft' : 'Publikasikan'"
                  @click="togglePublishStatus(art)"
                >
                  {{ art.isPublished ? 'âœ•' : 'âœ“' }}
                </button>
                <button class="btn-table-action danger" title="Hapus" @click="confirmDelete(art)">
                  ðŸ—‘
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- EMPTY STATE -->
    <div v-else class="empty-state">
      <div class="empty-icon">â–¤</div>
      <h3>Tidak ada artikel yang sesuai</h3>
      <p>Coba sesuaikan kata kunci pencarian atau ubah filter kategori/status di atas.</p>
      <button class="btn-primary-gold" @click="openCreateModal">
        ï¼‹ Tulis Artikel Pertama
      </button>
    </div>

    <!-- MODAL 1: TULIS / EDIT ARTIKEL -->
    <div v-if="showCreateEditModal" class="modal-backdrop" @click.self="closeCreateEditModal">
      <div class="modal-dialog-large">
        <div class="modal-header">
          <div>
            <span class="modal-eyebrow">EDITOR ARTIKEL KALILA</span>
            <h2 class="modal-title">{{ isEditing ? 'Edit Artikel' : 'Tulis Artikel Baru' }}</h2>
          </div>
          <button class="btn-close-modal" @click="closeCreateEditModal">✕</button>
        </div>

        <form class="modal-body-form" @submit.prevent="saveArticle">
          <div v-if="formError" class="form-error-banner">
            <span>⚠</span> {{ formError }}
          </div>
          <div class="form-layout-columns">
            <!-- SISI KIRI: KONTEN UTAMA -->
            <div class="form-main-col">
              <div class="form-group">
                <label class="form-label">Judul Artikel <span class="required">*</span></label>
                <input
                  v-model="form.title"
                  type="text"
                  class="form-input text-lg"
                  placeholder="Contoh: 10 Tren Dekorasi Pernikahan Rustic 2026..."
                  required
                  @input="onTitleChange"
                />
              </div>

              <div class="form-group">
                <label class="form-label">SEO Permalink / Slug URL</label>
                <div class="slug-input-wrapper">
                  <span class="slug-prefix">kalilawedding.com/blog/</span>
                  <input
                    v-model="form.slug"
                    type="text"
                    class="form-input slug-field"
                    placeholder="10-tren-dekorasi-pernikahan-rustic-2026"
                  />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label">Kategori</label>
                  <select v-model="form.category" class="form-select">
                    <option
                      v-for="cat in categories.filter(c => c.id !== 'semua')"
                      :key="cat.id"
                      :value="cat.id"
                    >
                      {{ cat.label }}
                    </option>
                  </select>
                </div>

                <div class="form-group">
                  <label class="form-label">Penulis (Author)</label>
                  <input
                    v-model="form.author"
                    type="text"
                    class="form-input"
                    placeholder="Contoh: Siti Rahma / Admin Kalila"
                  />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Ringkasan Singkat (Excerpt)</label>
                <textarea
                  v-model="form.excerpt"
                  rows="2"
                  class="form-textarea"
                  placeholder="Deskripsi singkat artikel untuk preview di kartu dan meta tag Google..."
                ></textarea>
              </div>

              <div class="form-group">
                <label class="form-label">Isi Konten Artikel</label>
                <div class="editor-formatting-hint">
                  <span class="hint-pill">Paragraf ganda = Paragraf baru</span>
                  <span class="hint-pill">1. = Daftar bernomor</span>
                  <span class="hint-pill">- = Bullet point</span>
                </div>
                <textarea
                  v-model="form.content"
                  rows="10"
                  class="form-textarea editor-box"
                  placeholder="Tuliskan isi artikel lengkap di sini..."
                ></textarea>
              </div>
            </div>

            <!-- SISI KANAN: PENGATURAN & MEDIA -->
            <div class="form-side-col">
              <!-- COVER IMAGE (UPLOAD FILE LANGSUNG, TANPA URL) -->
              <div class="side-card">
                <label class="form-label">
                  Foto Sampul (Cover Image)
                  <span v-if="isEditing && hasExistingCover && !coverFile" class="cover-badge-saved">✓ Terpasang</span>
                </label>

                <div class="cover-preview-box">
                  <template v-if="coverPreviewUrl">
                    <img
                      :src="coverPreviewUrl"
                      alt="Preview Cover"
                      class="cover-preview-img"
                    />
                    <div class="cover-actions-overlay">
                      <button type="button" class="btn-cover-mini change" @click="triggerCoverFileInput">
                        📷 Ganti Gambar
                      </button>
                      <button type="button" class="btn-cover-mini remove" @click="removeCoverSelection">
                        ✕ Hapus
                      </button>
                    </div>
                  </template>
                  <div v-else class="cover-placeholder clickable" @click="triggerCoverFileInput">
                    <span>📸</span>
                    <strong>Upload Gambar Sampul</strong>
                    <p>Klik untuk pilih foto (JPG, PNG, WEBP maks 5MB)</p>
                  </div>
                </div>

                <button
                  v-if="coverPreviewUrl"
                  type="button"
                  class="btn-upload-cover-link"
                  @click="triggerCoverFileInput"
                >
                  📁 Pilih File Gambar Lain
                </button>

                <input
                  ref="coverFileInputRef"
                  type="file"
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  class="sr-only"
                  @change="handleCoverFileChange"
                />
              </div>

              <!-- TAGS & WAKTU BACA -->
              <div class="side-card">
                <div class="form-group">
                  <label class="form-label">Estimasi Waktu Baca</label>
                  <input
                    v-model="form.readTime"
                    type="text"
                    class="form-input"
                    placeholder="Contoh: 5 menit baca"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">Tags (Pisahkan dengan koma)</label>
                  <input
                    v-model="form.tagsInput"
                    type="text"
                    class="form-input"
                    placeholder="Rustic, Pelaminan, Catering, 2026"
                  />
                </div>
              </div>

              <!-- STATUS PUBLIKASI -->
              <div class="side-card">
                <label class="form-label">Status Penerbitan</label>
                <div class="publish-toggle-box">
                  <label class="toggle-switch-label">
                    <input
                      v-model="form.isPublished"
                      type="checkbox"
                      class="toggle-checkbox"
                    />
                    <span class="toggle-slider"></span>
                  </label>
                  <div class="toggle-desc">
                    <strong>{{ form.isPublished ? 'Dipublikasikan (Live)' : 'Simpan Sebagai Draft' }}</strong>
                    <span>{{ form.isPublished ? 'Bisa dibaca langsung oleh calon pengantin.' : 'Hanya terlihat oleh tim admin di dashboard.' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- MODAL ACTIONS -->
          <div class="modal-footer">
            <button type="button" class="btn-secondary" :disabled="formSubmitting" @click="closeCreateEditModal">
              Batal
            </button>
            <button type="submit" class="btn-primary-gold" :disabled="formSubmitting">
              {{ formSubmitting ? 'Menyimpan...' : (isEditing ? 'Simpan Perubahan' : 'Terbitkan Artikel') }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL 2: PRATINJAU ARTIKEL (READER VIEW) -->
    <div v-if="showPreviewModal && previewArticle" class="modal-backdrop" @click.self="closePreviewModal">
      <div class="modal-dialog-reader">
        <div class="reader-header">
          <span class="category-badge">{{ previewArticle.categoryLabel }}</span>
          <button class="btn-close-modal" @click="closePreviewModal">âœ•</button>
        </div>

        <div class="reader-body">
          <h1 class="reader-title">{{ previewArticle.title }}</h1>

          <div class="reader-meta">
            <div class="author-block">
              <div class="author-avatar">{{ previewArticle.author.charAt(0) }}</div>
              <div>
                <strong>{{ previewArticle.author }}</strong>
                <span class="meta-date">Diterbitkan pada {{ previewArticle.publishedAt }} â€¢ {{ previewArticle.readTime }}</span>
              </div>
            </div>
            <div class="reader-status-pill">
              <span :class="['status-badge', previewArticle.isPublished ? 'published' : 'draft']">
                {{ previewArticle.isPublished ? 'â— Published' : 'â—‹ Draft' }}
              </span>
            </div>
          </div>

          <div v-if="previewArticle.coverImage" class="reader-cover-wrap">
            <img :src="previewArticle.coverImage" :alt="previewArticle.title" class="reader-cover-img" />
          </div>

          <div class="reader-excerpt-callout">
            <p>{{ previewArticle.excerpt }}</p>
          </div>

          <div class="reader-article-content">
            <p v-for="(paragraph, idx) in previewArticle.content.split('\n\n')" :key="idx">
              {{ paragraph }}
            </p>
          </div>

          <div class="reader-tags-section">
            <span class="tags-label">Tags Terkait:</span>
            <span v-for="(tag, idx) in previewArticle.tags" :key="idx" class="tag-pill">
              #{{ tag }}
            </span>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-secondary" @click="closePreviewModal">Tutup Pratinjau</button>
          <button class="btn-primary-gold" @click="closePreviewModal(); openEditModal(previewArticle)">
            âœŽ Edit Artikel Ini
          </button>
        </div>
      </div>
    </div>

    <!-- MODAL 3: KONFIRMASI HAPUS -->
    <div v-if="showDeleteModal && articleToDelete" class="modal-backdrop" @click.self="showDeleteModal = false">
      <div class="modal-dialog-confirm">
        <div class="confirm-icon">âš ï¸</div>
        <h3>Hapus Artikel Ini?</h3>
        <p>
          Apakah Anda yakin ingin menghapus artikel <strong>"{{ articleToDelete.title }}"</strong>? Tindakan ini tidak dapat dibatalkan.
        </p>
        <div class="confirm-actions">
          <button class="btn-secondary" @click="showDeleteModal = false">Batal</button>
          <button class="btn-danger" @click="executeDelete">Ya, Hapus Artikel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

.kelola-blog-container {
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

/* STATS */
.stats-overview {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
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

.stat-icon-wrap.amber {
  background: rgba(245, 158, 11, 0.1);
  color: #f59e0b;
}

.stat-icon-wrap.blue {
  background: rgba(14, 165, 233, 0.1);
  color: #0ea5e9;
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

.category-tabs {
  display: flex;
  gap: 8px;
  overflow-x: auto;
}

.cat-tab {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #64748b;
  border-radius: 20px;
  padding: 6px 14px;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.cat-tab.active {
  background: #6366f1;
  color: #ffffff;
  border-color: #6366f1;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.25);
}

.cat-tab:hover:not(.active) {
  border-color: #cbd5e1;
  color: #334155;
  background: #f1f5f9;
}

.filter-controls {
  display: flex;
  align-items: center;
  gap: 12px;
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
  width: 220px;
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
  padding: 7px 11px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.toggle-btn.active {
  background: #6366f1;
  color: #ffffff;
}

/* ARTICLES GRID */
.articles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 22px;
}

.article-card {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
  transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
}

.article-card:hover {
  transform: translateY(-4px);
  border-color: #cbd5e1;
  box-shadow: 0 10px 25px rgba(24, 23, 43, 0.08);
}

.article-card.is-draft {
  opacity: 0.85;
  border-style: dashed;
}

.card-cover-wrapper {
  position: relative;
  width: 100%;
  height: 190px;
  overflow: hidden;
  background: #f8fafc;
}

.card-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.4s ease;
}

.article-card:hover .card-cover-img {
  transform: scale(1.05);
}

.cover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.4);
  display: grid;
  place-items: center;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.article-card:hover .cover-overlay {
  opacity: 1;
}

.btn-quick-preview {
  background: #ffffff;
  color: #4f46e5;
  border: 1px solid #e0e7ff;
  border-radius: 20px;
  padding: 6px 16px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.cover-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-badge {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(4px);
  color: #4f46e5;
  border: 1px solid rgba(99, 102, 241, 0.2);
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 600;
}

.status-badge {
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 600;
}

.status-badge.published {
  background: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.status-badge.draft {
  background: #f1f5f9;
  color: #64748b;
  border: 1px solid #e2e8f0;
}

.card-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

.article-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: #64748b;
  margin-bottom: 8px;
}

.meta-separator {
  color: #cbd5e1;
}

.article-title {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 8px 0;
  line-height: 1.4;
  cursor: pointer;
  transition: color 0.2s;
}

.article-title:hover {
  color: #6366f1;
}

.article-excerpt {
  color: #64748b;
  font-size: 12.5px;
  line-height: 1.5;
  margin: 0 0 14px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;
}

.tag-pill {
  background: #f1f5f9;
  color: #475569;
  font-size: 10.5px;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid #e2e8f0;
}

.card-footer {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid #f1f5f9;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.author-block {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 26px;
  height: 26px;
  background: #e0e7ff;
  color: #4f46e5;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: bold;
}

.author-name {
  font-size: 11.5px;
  color: #475569;
  font-weight: 500;
}

.card-action-buttons {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-icon-action {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  color: #64748b;
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-icon-action:hover {
  background: #f8fafc;
  color: #0f172a;
  border-color: #cbd5e1;
}

.btn-icon-action.btn-unpublish {
  color: #dc2626;
  border-color: #fee2e2;
  background: #fef2f2;
}

.btn-icon-action.btn-publish {
  color: #16a34a;
  border-color: #dcfce7;
  background: #f0fdf4;
}

.btn-icon-action.delete:hover {
  background: #fee2e2;
  border-color: #fca5a5;
  color: #dc2626;
}

/* TABLE VIEW */
.table-container {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 14px;
  overflow-x: auto;
  box-shadow: 0 2px 10px rgba(24, 23, 43, 0.03);
}

.articles-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 13px;
}

.articles-table th {
  background: #f8fafc;
  color: #64748b;
  padding: 12px 16px;
  font-weight: 600;
  border-bottom: 1px solid #e2e8f0;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.articles-table td {
  padding: 14px 16px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
  color: #334155;
}

.articles-table tr:hover {
  background: #f8fafc;
}

.table-thumb {
  width: 60px;
  height: 42px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.table-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.table-title {
  color: #0f172a;
  cursor: pointer;
  font-size: 13.5px;
  font-weight: 600;
}

.table-title:hover {
  color: #6366f1;
}

.table-slug {
  font-size: 11px;
  color: #94a3b8;
}

.table-text {
  color: #334155;
}

.table-text-muted {
  color: #64748b;
  font-size: 12px;
}

.table-views {
  color: #0284c7;
  font-weight: 600;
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

.btn-table-action:hover {
  background: #f8fafc;
  color: #0f172a;
  border-color: #cbd5e1;
}

.btn-table-action.danger:hover {
  background: #fee2e2;
  color: #dc2626;
  border-color: #fca5a5;
}

/* EMPTY STATE */
.empty-state {
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
  padding: 50px 20px;
  text-align: center;
  margin-top: 10px;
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

/* MODAL STYLES */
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

.modal-dialog-large {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  width: 100%;
  max-width: 950px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.15);
  overflow: hidden;
}

.modal-dialog-reader {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  width: 100%;
  max-width: 780px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.15);
}

.modal-dialog-confirm {
  background: #ffffff;
  border: 1px solid rgba(226, 232, 240, 0.8);
  border-radius: 16px;
  width: 100%;
  max-width: 440px;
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
  overflow-y: auto;
  flex: 1;
}

.form-layout-columns {
  display: grid;
  grid-template-columns: 1fr 310px;
  gap: 24px;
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

.form-input.text-lg {
  font-size: 15px;
  font-weight: 600;
}

.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.12);
}

.slug-input-wrapper {
  display: flex;
  align-items: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
}

.slug-prefix {
  padding: 9px 12px;
  background: #f8fafc;
  color: #64748b;
  font-size: 12px;
  border-right: 1px solid #e2e8f0;
}

.slug-field {
  border: none;
  background: transparent;
  padding: 9px 12px;
}

.form-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.form-select {
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 9px 12px;
  color: #0f172a;
  font-size: 13px;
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
}

.editor-formatting-hint {
  display: flex;
  gap: 8px;
  margin-bottom: 6px;
}

.hint-pill {
  font-size: 10.5px;
  background: #f1f5f9;
  color: #64748b;
  padding: 2px 6px;
  border-radius: 4px;
}

.side-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
  margin-bottom: 16px;
}

.cover-preview-box {
  position: relative;
  margin-top: 8px;
  height: 165px;
  background: #ffffff;
  border: 1.5px dashed #cbd5e1;
  border-radius: 10px;
  overflow: hidden;
  display: grid;
  place-items: center;
}

.cover-preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-placeholder {
  text-align: center;
  padding: 14px;
  color: #64748b;
  font-size: 11.5px;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.cover-placeholder.clickable {
  cursor: pointer;
  transition: background 0.2s;
}

.cover-placeholder.clickable:hover {
  background: #eef2ff;
  color: #4338ca;
}

.cover-placeholder span {
  font-size: 28px;
  display: block;
}

.cover-placeholder strong {
  font-size: 12.5px;
  color: #0f172a;
}

.cover-placeholder p {
  margin: 0;
  font-size: 10.5px;
  color: #64748b;
}

.cover-actions-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.2s;
}

.cover-preview-box:hover .cover-actions-overlay {
  opacity: 1;
}

.btn-cover-mini {
  border: 0;
  border-radius: 6px;
  padding: 6px 11px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cover-mini.change {
  background: #ffffff;
  color: #0f172a;
}

.btn-cover-mini.remove {
  background: #ef4444;
  color: #ffffff;
}

.btn-upload-cover-link {
  margin-top: 8px;
  width: 100%;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
  border-radius: 7px;
  padding: 7px 10px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-upload-cover-link:hover {
  border-color: #6366f1;
  background: #eef2ff;
  color: #4338ca;
}

.cover-badge-saved {
  display: inline-block;
  margin-left: 6px;
  background: #dcfce7;
  color: #15803d;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 20px;
}

.form-error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.card-cover-empty {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-size: 40px;
  background: linear-gradient(135deg, #f8fafc, #e2e8f0);
}

.table-thumb-empty {
  width: 56px;
  height: 40px;
  border-radius: 6px;
  background: #f1f5f9;
  display: grid;
  place-items: center;
  font-size: 18px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.publish-toggle-box {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 6px;
}

.toggle-switch-label {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  flex-shrink: 0;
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

.toggle-desc {
  display: flex;
  flex-direction: column;
}

.toggle-desc strong {
  font-size: 13px;
  color: #0f172a;
}

.toggle-desc span {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  background: #f8fafc;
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

/* READER PREVIEW MODAL */
.reader-header {
  padding: 16px 20px;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.reader-body {
  padding: 24px 28px;
  overflow-y: auto;
  flex: 1;
}

.reader-title {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 22px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 16px 0;
  line-height: 1.35;
}

.reader-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 14px;
  border-bottom: 1px solid #e2e8f0;
}

.meta-date {
  display: block;
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.reader-cover-wrap {
  width: 100%;
  height: 280px;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 20px;
}

.reader-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.reader-excerpt-callout {
  background: #f8fafc;
  border-left: 3px solid #6366f1;
  padding: 12px 16px;
  border-radius: 0 8px 8px 0;
  margin-bottom: 20px;
  font-style: italic;
  color: #475569;
  font-size: 13.5px;
}

.reader-article-content p {
  color: #334155;
  line-height: 1.7;
  font-size: 14px;
  margin-bottom: 14px;
}

.reader-tags-section {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #e2e8f0;
}

.tags-label {
  font-size: 12px;
  color: #64748b;
}

/* RESPONSIVE */
@media (max-width: 900px) {
  .stats-overview {
    grid-template-columns: repeat(2, 1fr);
  }
  .form-layout-columns {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .view-header {
    flex-direction: column;
    align-items: flex-start;
  }
  .stats-overview {
    grid-template-columns: 1fr;
  }
  .toolbar-panel {
    flex-direction: column;
    align-items: stretch;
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
