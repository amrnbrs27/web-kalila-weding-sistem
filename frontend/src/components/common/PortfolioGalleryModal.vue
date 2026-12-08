<template>
  <!-- Full-Screen Luxury Masonry Gallery Overlay -->
  <div
    v-if="item"
    class="fixed inset-0 z-50 bg-[#161210] overflow-y-auto animate-fade-in"
  >
    <!-- Sticky Top Header -->
    <header class="sticky top-0 z-30 bg-[#161210]/95 backdrop-blur-xl border-b border-[#C5A265]/25">
      <div class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            @click="$emit('close')"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#211A16] hover:bg-[#2C231E] border border-[#C5A265]/35 hover:border-[#DFBA73] text-stone-200 hover:text-white text-xs font-medium transition-all cursor-pointer shrink-0"
          >
            <span>←</span>
            <span>Kembali</span>
          </button>

          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-[10px] uppercase tracking-[0.22em] text-[#DFBA73] font-semibold">
                {{ item.category || 'PORTOFOLIO' }}
              </span>
              <span class="text-stone-600">•</span>
              <span class="text-[11px] text-stone-400">
                {{ galleryImages.length }} Foto Galeri
              </span>
            </div>
            <h2 class="font-serif text-lg sm:text-2xl text-white font-normal truncate">
              {{ item.title }}
            </h2>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <a
            v-if="consultUrl"
            :href="consultUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#700B11] hover:bg-[#881219] text-white border border-[#8C1B25] text-xs font-medium transition-all shadow-[0_4px_14px_rgba(112,11,17,0.45)]"
          >
            <span>Konsultasi Konsep Ini</span>
            <span>→</span>
          </a>

          <button
            type="button"
            @click="$emit('close')"
            class="w-9 h-9 rounded-full bg-[#211A16] hover:bg-white/10 border border-white/15 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Tutup galeri"
          >
            ✕
          </button>
        </div>
      </div>
    </header>

    <!-- Gallery Content -->
    <main class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <!-- Optional Venue & Description Strip -->
      <div
        v-if="item.description || item.venue"
        class="mb-6 pb-5 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3"
      >
        <p v-if="item.description" class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed max-w-3xl">
          {{ item.description }}
        </p>
        <span
          v-if="item.venue"
          class="inline-flex items-center gap-1.5 text-xs text-[#DFBA73] bg-[#211A16] border border-[#C5A265]/30 px-3.5 py-1.5 rounded-full self-start shrink-0"
        >
          <span>📍</span>
          <span>{{ item.venue }}</span>
        </span>
      </div>

      <!-- Empty Gallery State -->
      <div v-if="galleryImages.length === 0" class="py-20 text-center text-stone-400">
        <p class="text-sm">Belum ada foto yang diupload pada galeri ini.</p>
      </div>

      <!-- 5-Column Pinterest-style Masonry Grid matching Reference Image -->
      <div v-else class="columns-1 sm:columns-2 md:columns-3 lg:columns-4 xl:columns-5 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
        <div
          v-for="(imgUrl, idx) in galleryImages"
          :key="idx"
          @click="activePhotoIndex = idx"
          class="break-inside-avoid relative group rounded-xl overflow-hidden bg-[#211A16] border border-white/10 hover:border-[#DFBA73]/70 transition-all duration-300 shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:shadow-[0_0_24px_rgba(223,186,115,0.22)] cursor-zoom-in"
        >
          <img
            :src="imgUrl"
            :alt="`${item.title} - Foto ${idx + 1}`"
            class="w-full h-auto block object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
          <div class="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-end justify-end p-2.5">
            <span class="opacity-0 group-hover:opacity-100 transition-opacity px-2.5 py-1 rounded-full bg-black/70 border border-[#DFBA73]/40 text-[#DFBA73] text-[10px] font-semibold">
              Perbesar
            </span>
          </div>
        </div>
      </div>
    </main>

    <!-- Single Photo Zoom Lightbox -->
    <div
      v-if="activePhotoIndex !== null"
      class="fixed inset-0 z-[60] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
      @click.self="activePhotoIndex = null"
    >
      <button
        type="button"
        @click="activePhotoIndex = null"
        class="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
        aria-label="Tutup foto"
      >
        ✕
      </button>

      <button
        v-if="galleryImages.length > 1"
        type="button"
        @click.stop="prevPhoto"
        class="absolute left-4 sm:left-8 w-10 h-10 rounded-full bg-black/60 hover:bg-[#C5A265] hover:text-black text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
        aria-label="Foto sebelumnya"
      >
        ‹
      </button>

      <img
        :src="galleryImages[activePhotoIndex]"
        :alt="`${item.title} - Foto ${activePhotoIndex + 1}`"
        class="max-w-full max-h-[88vh] object-contain rounded-xl border border-[#C5A265]/35 shadow-2xl"
      />

      <button
        v-if="galleryImages.length > 1"
        type="button"
        @click.stop="nextPhoto"
        class="absolute right-4 sm:right-8 w-10 h-10 rounded-full bg-black/60 hover:bg-[#C5A265] hover:text-black text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
        aria-label="Foto berikutnya"
      >
        ›
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from "vue";

const props = defineProps({
  item: {
    type: Object,
    default: null,
  },
  consultUrl: {
    type: String,
    default: "",
  },
});

defineEmits(["close"]);

const activePhotoIndex = ref(null);

const galleryImages = computed(() => {
  if (!props.item) return [];
  if (Array.isArray(props.item.images) && props.item.images.length > 0) {
    return props.item.images;
  }
  return props.item.image ? [props.item.image] : [];
});

const prevPhoto = () => {
  if (activePhotoIndex.value === null) return;
  activePhotoIndex.value =
    (activePhotoIndex.value - 1 + galleryImages.value.length) % galleryImages.value.length;
};

const nextPhoto = () => {
  if (activePhotoIndex.value === null) return;
  activePhotoIndex.value = (activePhotoIndex.value + 1) % galleryImages.value.length;
};

watch(
  () => props.item,
  () => {
    activePhotoIndex.value = null;
  }
);
</script>

<style scoped>
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.animate-fade-in {
  animation: fadeIn 0.2s ease-out forwards;
}
</style>
