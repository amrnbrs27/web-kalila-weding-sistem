<template>
  <div class="min-h-screen bg-[#161210] text-gray-200 font-sans selection:bg-[#C5A265] selection:text-black">
    <!-- Navbar (Seamless transparent header matching Figma) -->
    <Navbar :show-konsultasi="false" :nav-capsule="false" />

    <!-- 1. COMPACT LUXURY CENTERED HEADER: CATERING PACKAGE -->
    <section class="relative w-full pt-20 sm:pt-24 pb-6 sm:pb-7 overflow-hidden">
      <div class="absolute inset-0 z-0">
        <img
          :src="HeroCleanBg"
          alt="Kalila Catering Package Banner"
          class="w-full h-full object-cover object-center opacity-35"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-[#161210]/80 via-[#161210]/75 to-[#161210]"></div>
      </div>

      <div class="relative z-20 max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 class="font-serif text-3xl sm:text-4xl lg:text-[42px] text-white font-normal tracking-tight mb-2 leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          Catering Package
        </h1>

        <p class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed max-w-xl mx-auto mb-4">
          Nikmati layanan catering premium dari Kalila untuk melengkapi acara spesial Anda dengan rasa terbaik.
        </p>

        <!-- Subtle Gold Diamond Divider -->
        <div class="flex items-center justify-center gap-3 mb-4">
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-[#C5A265]/80"></span>
          <span class="w-1.5 h-1.5 rotate-45 border border-[#C5A265]"></span>
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-[#C5A265]/80"></span>
        </div>

        <!-- Category Filter Tabs Centered -->
        <div class="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            @click="activeCategory = 'prasmanan'"
            class="px-5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer"
            :class="[
              activeCategory === 'prasmanan'
                ? 'bg-[#700B11] text-white border border-[#8C1B25] shadow-[0_4px_14px_rgba(112,11,17,0.45)]'
                : 'bg-[#211A16]/80 text-stone-300 border border-white/15 hover:border-[#C5A265]/60 hover:text-white'
            ]"
          >
            Prasmanan
          </button>

          <button
            type="button"
            @click="activeCategory = 'stall'"
            class="px-5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer"
            :class="[
              activeCategory === 'stall'
                ? 'bg-[#700B11] text-white border border-[#8C1B25] shadow-[0_4px_14px_rgba(112,11,17,0.45)]'
                : 'bg-[#211A16]/80 text-stone-300 border border-white/15 hover:border-[#C5A265]/60 hover:text-white'
            ]"
          >
            Stall
          </button>

          <button
            type="button"
            @click="activeCategory = 'nasi_box'"
            class="px-5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer"
            :class="[
              activeCategory === 'nasi_box'
                ? 'bg-[#700B11] text-white border border-[#8C1B25] shadow-[0_4px_14px_rgba(112,11,17,0.45)]'
                : 'bg-[#211A16]/80 text-stone-300 border border-white/15 hover:border-[#C5A265]/60 hover:text-white'
            ]"
          >
            Nasi Box
          </button>
        </div>
      </div>
    </section>

    <!-- 2. PILIHAN PAKET CATERING SECTION -->
    <section id="pilihan-paket" class="relative w-full pt-4 sm:pt-6 pb-12 sm:pb-14 overflow-hidden bg-[#161210]">
      <div class="relative z-10 max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">

        <!-- 3. Packages Grid (3 Columns matching Figma) -->
        <div v-if="loading" class="text-center py-14">
          <div class="inline-block animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#C5A265]"></div>
          <p class="mt-3 text-xs sm:text-sm text-stone-400 font-light">Memuat paket catering...</p>
        </div>

        <div v-else-if="!currentPackages.length" class="text-center py-14 bg-[#181311] border border-[#2B211C] rounded-2xl">
          <p class="text-2xl text-[#C5A265] mb-2">🍽️</p>
          <h3 class="font-serif text-lg text-white">Belum Ada Paket {{ activeCategory === 'stall' ? 'Stall' : activeCategory === 'nasi_box' ? 'Nasi Box' : 'Prasmanan' }}</h3>
          <p class="text-xs text-stone-400 mt-1">Silakan hubungi tim kami atau cek kategori catering lainnya.</p>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
          <div
            v-for="pkg in currentPackages"
            :key="pkg.id"
            class="bg-[#181311] border border-[#2B211C] hover:border-[#C5A265]/40 rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_16px_36px_rgba(0,0,0,0.65)] group"
          >
            <div>
              <!-- Card Photo with Smooth Zoom on Hover -->
              <div class="relative w-full h-44 sm:h-48 rounded-xl overflow-hidden mb-4 bg-stone-900 shadow-inner">
                <img
                  :src="pkg.image"
                  :alt="pkg.name"
                  class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <!-- Subtle Gradient at Bottom of Card Image -->
                <div class="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/50 to-transparent"></div>
              </div>

              <!-- Title and Price Row -->
              <div class="flex items-baseline justify-between gap-3 mb-1.5">
                <h3 class="font-serif italic text-base sm:text-lg text-[#F2E3CF] font-normal tracking-wide group-hover:text-white transition-colors">
                  {{ pkg.name }}
                </h3>
                <span class="font-sans font-bold text-sm sm:text-base text-white shrink-0">
                  {{ formatPrice(pkg.price) }}
                </span>
              </div>

              <!-- Short Description -->
              <p class="text-xs sm:text-[13px] text-stone-400 font-light leading-relaxed mb-5">
                {{ pkg.description }}
              </p>
            </div>

            <!-- Card Bottom Bar: Selengkapnya & Shopping Cart Button -->
            <div class="flex items-center justify-between pt-3 border-t border-white/5 mt-auto">
              <!-- Selengkapnya Link -->
              <button
                type="button"
                @click="openDetail(pkg)"
                class="inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-[#E8D7BE] hover:text-[#C5A265] transition-colors group/link cursor-pointer"
              >
                <span>Selengkapnya</span>
                <span class="transition-transform group-hover/link:translate-x-1">→</span>
              </button>

              <!-- Shopping Cart Red Button (Hanya untuk Prasmanan & Nasi Box, bukan Stall) -->
              <button
                v-if="pkg.cateringType !== 'stall'"
                type="button"
                @click="handleOrder(pkg)"
                class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#700B11] hover:bg-[#881219] text-white flex items-center justify-center transition-all duration-200 shadow-md hover:scale-105 active:scale-95 cursor-pointer border border-[#8C1B25]/60"
                :aria-label="'Pesan ' + pkg.name"
              >
                <!-- Shopping Cart Icon matching Figma -->
                <svg class="w-4 h-4 fill-none stroke-current" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. KALENDER KETERSEDIAAN TANGGAL -->
    <AvailabilityCalendar category="catering" />

    <!-- 4. FOOTER (Shared Component matching Home) -->
    <Footer />

    <!-- 4. DETAIL MODAL (Opens when clicking "Selengkapnya →") -->
    <div
      v-if="selectedPackage"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all"
      @click.self="selectedPackage = null"
    >
      <div class="relative w-full max-w-lg bg-[#1C1614] border border-[#C5A265]/40 rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden animate-fade-in">
        <!-- Close Button -->
        <button
          @click="selectedPackage = null"
          class="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          ✕
        </button>

        <!-- Image -->
        <div class="w-full h-48 rounded-xl overflow-hidden mb-5 bg-stone-900">
          <img :src="selectedPackage.image" :alt="selectedPackage.name" class="w-full h-full object-cover" />
        </div>

        <!-- Title & Price -->
        <div class="flex items-baseline justify-between gap-4 mb-2">
          <h3 class="font-serif italic text-2xl text-[#F2E3CF] font-normal">
            {{ selectedPackage.name }}
          </h3>
          <span class="font-sans font-bold text-xl text-white">
            {{ formatPrice(selectedPackage.price) }}
            <span class="text-xs font-normal text-stone-400">/ porsi</span>
          </span>
        </div>

        <p class="text-xs sm:text-sm text-stone-300 font-light mb-4">
          {{ selectedPackage.description }}
        </p>

        <!-- Menu Inclusions -->
        <div class="mb-6">
          <h4 class="text-xs font-semibold uppercase tracking-wider text-[#C5A265] mb-2.5">
            Daftar Menu Termasuk:
          </h4>
          <ul class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            <li
              v-for="(item, idx) in selectedPackage.inclusions"
              :key="idx"
              class="flex items-start gap-2 text-xs text-stone-300 font-light"
            >
              <span class="text-[#C5A265] shrink-0 mt-0.5">✦</span>
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center gap-3 pt-4 border-t border-white/10">
          <a
            :href="getConsultUrl(selectedPackage)"
            target="_blank"
            rel="noopener noreferrer"
            class="flex-1 py-2.5 px-4 rounded-xl border border-[#C5A265] text-[#C5A265] hover:bg-[#C5A265]/10 text-xs sm:text-sm font-medium text-center transition-colors"
          >
            Konsultasi WhatsApp
          </a>
          <button
            v-if="selectedPackage.cateringType !== 'stall'"
            @click="handleOrder(selectedPackage); selectedPackage = null"
            class="flex-1 py-2.5 px-4 rounded-xl bg-[#700B11] hover:bg-[#881219] text-white text-xs sm:text-sm font-medium text-center transition-colors shadow-lg cursor-pointer"
          >
            Pesan Sekarang
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import api from "../services/api";
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";
import AvailabilityCalendar from "../components/common/AvailabilityCalendar.vue";
import { useToastStore } from "../stores/toast.js";

// Catering Hero & Package Image (User provided)
import HeroCleanBg from "../assets/catering/catering-hero-clean.png";

const router = useRouter();
const toast = useToastStore();

const activeCategory = ref("prasmanan");
const selectedPackage = ref(null);
const dbCateringPackages = ref([]);
const loading = ref(true);

const whatsappNumber = "6281234567890";
const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
  "Halo admin Kalila Catering & Dekorasi, saya ingin berkonsultasi mengenai paket catering pernikahan."
)}`;

const resolveCateringType = (pkg) => {
  if (pkg.cateringType && ['prasmanan', 'stall', 'nasi_box'].includes(pkg.cateringType)) {
    return pkg.cateringType;
  }
  const lower = (pkg.name || '').toLowerCase();
  if (lower.includes('stall') || lower.includes('gubukan')) return 'stall';
  if (lower.includes('box') || lower.includes('kotak')) return 'nasi_box';
  return 'prasmanan';
};

const fetchCateringPackages = async () => {
  loading.value = true;
  try {
    const res = await api.get('/packages?category=catering&limit=50');
    const items =
      res?.data?.data?.items ||
      res?.data?.items ||
      (Array.isArray(res?.data?.data) ? res.data.data : []);

    if (Array.isArray(items) && items.length > 0) {
      dbCateringPackages.value = items.map((p) => ({
        id: p.slug || p._id,
        _id: p._id,
        slug: p.slug || p._id,
        cateringType: resolveCateringType(p),
        name: p.name,
        price: p.price || 0,
        description: p.description || 'Menu catering istimewa dari Kalila Wedding & Catering.',
        image: p.images && p.images.length > 0 && p.images[0].url ? p.images[0].url : HeroCleanBg,
        inclusions: Array.isArray(p.inclusions) ? p.inclusions : [],
      }));
    } else {
      dbCateringPackages.value = [];
    }
  } catch (err) {
    console.warn('[CateringView] Gagal memuat paket catering dari API:', err?.message);
    dbCateringPackages.value = [];
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchCateringPackages();
});

const currentPackages = computed(() => {
  return dbCateringPackages.value.filter(
    (p) => p.cateringType === activeCategory.value
  );
});

const formatPrice = (val) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
};

const openDetail = (pkg) => {
  selectedPackage.value = pkg;
};

const getConsultUrl = (pkg) => {
  const msg = `Halo admin Kalila, saya ingin konsultasi mengenai ${pkg.name} (${formatPrice(pkg.price)}).`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
};

const handleOrder = (pkg) => {
  toast.showSuccess(
    "Paket Dipilih",
    `${pkg.name} (${formatPrice(pkg.price)}) siap untuk dipesan.`
  );
  // Navigate to booking page with explicit category & cateringType
  router.push({
    path: `/booking/${pkg.slug || pkg.id}`,
    query: { category: "catering", type: pkg.cateringType || "prasmanan" },
  });
};
</script>

<style scoped>
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-fade-in {
  animation: fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
</style>
