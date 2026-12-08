<template>
  <div class="min-h-screen bg-[#161210] text-gray-200 font-sans selection:bg-[#C5A265] selection:text-black">
    <!-- Navbar (Seamless transparent header matching Figma) -->
    <Navbar :show-konsultasi="false" :nav-capsule="false" />

    <!-- 1. COMPACT LUXURY CENTERED HEADER: DECORATION PACKAGE -->
    <section class="relative w-full pt-20 sm:pt-24 pb-6 sm:pb-7 overflow-hidden">
      <div class="absolute inset-0 z-0">
        <img
          :src="DecorPackageBg"
          alt="Decoration Package Background"
          class="w-full h-full object-cover object-center opacity-35"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-[#161210]/80 via-[#161210]/75 to-[#161210]"></div>
      </div>

      <div class="relative z-20 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 class="font-serif text-3xl sm:text-4xl lg:text-[42px] text-white font-normal tracking-tight mb-2 leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          Decoration Package
        </h1>

        <p class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed max-w-xl mx-auto mb-4">
          Pilih paket dekorasi yang sesuai dengan konsep pernikahan impian Anda dengan sentuhan elegan dan profesional.
        </p>

        <!-- Subtle Gold Diamond Divider -->
        <div class="flex items-center justify-center gap-3 mb-4">
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-[#C5A265]/80"></span>
          <span class="w-1.5 h-1.5 rotate-45 border border-[#C5A265]"></span>
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-[#C5A265]/80"></span>
        </div>

        <!-- Category Filter Tabs: Semua, Resepsi, Lamaran -->
        <div class="flex flex-wrap items-center justify-center gap-2">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            type="button"
            @click="activeFilter = tab.value"
            class="px-5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer"
            :class="[
              activeFilter === tab.value
                ? 'bg-[#700B11] text-white border border-[#8C1B25] shadow-[0_4px_14px_rgba(112,11,17,0.45)]'
                : 'bg-[#211A16]/80 text-stone-300 border border-white/15 hover:border-[#C5A265]/60 hover:text-white'
            ]"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- 2. GRID OF PACKAGES -->
    <section class="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-12 sm:pb-14">
      <!-- Loading State -->
      <div v-if="loading" class="text-center py-16">
        <div class="inline-block animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#DFBA73]"></div>
        <p class="mt-3 text-sm text-stone-400 font-light">Memuat katalog paket...</p>
      </div>

      <!-- Empty State -->
      <div v-else-if="!filteredPackages.length" class="text-center py-16 bg-[#0F0D0C] rounded-2xl border border-[#2B231D]">
        <div class="text-3xl text-[#C5A265] mb-3">◇</div>
        <h3 class="text-lg font-serif text-white">Belum Ada Paket Tersedia</h3>
        <p class="text-xs text-stone-400 mt-1">Paket layanan untuk kategori ini sedang dipersiapkan oleh tim Kalila.</p>
      </div>

      <!-- Grid Packages -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        <div
          v-for="pkg in filteredPackages"
          :key="pkg.id"
          class="rounded-2xl overflow-hidden bg-[#0F0D0C] border border-[#2B231D] hover:border-[#C5A265]/50 transition-all duration-300 flex flex-col group shadow-[0_8px_24px_rgba(0,0,0,0.5)] hover:shadow-[0_16px_36px_rgba(0,0,0,0.7)] hover:-translate-y-1"
        >
          <!-- Image Container -->
          <div class="w-full aspect-[4/3] overflow-hidden relative bg-black/40">
            <img
              :src="pkg.image"
              :alt="pkg.name"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          </div>

          <!-- Card Content -->
          <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between">
            <div>
              <!-- Tagline -->
              <p class="text-[10px] font-bold tracking-[0.2em] uppercase text-[#C5A265] mb-1">
                {{ pkg.tagline }}
              </p>

              <!-- Package Name -->
              <h2 class="font-serif text-base sm:text-lg font-medium text-white group-hover:text-[#E6CA65] transition-colors mb-1.5">
                {{ pkg.name }}
              </h2>

              <!-- Price -->
              <p class="text-sm sm:text-base font-bold text-[#A82438] mb-2.5 tracking-tight">
                {{ formatPrice(pkg.price) }}
              </p>

              <!-- Description -->
              <p class="text-[11px] sm:text-xs text-stone-400 font-light leading-relaxed line-clamp-3 mb-5">
                {{ pkg.description }}
              </p>
            </div>

            <!-- Actions Row: "Lihat Detail ->" and Shopping Cart Red Button -->
            <div class="flex items-center gap-2.5 pt-2">
              <!-- Lihat Detail Pill Button -->
              <router-link
                :to="`/paket/${pkg.slug}`"
                class="flex-1 py-2 px-3 rounded-full border border-white/20 hover:border-[#C5A265] bg-transparent hover:bg-white/5 text-stone-200 hover:text-white text-[11px] sm:text-xs font-medium tracking-wide text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Lihat Detail</span>
                <span class="transition-transform group-hover:translate-x-0.5">→</span>
              </router-link>

              <!-- Red Cart Button -->
              <router-link
                :to="`/booking/${pkg.slug}`"
                class="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-[#8C1826] to-[#700B11] hover:from-[#A82031] hover:to-[#8E1726] text-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                :title="`Pesan ${pkg.name}`"
                aria-label="Pesan paket ini"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. KALENDER KETERSEDIAAN TANGGAL -->
    <AvailabilityCalendar category="dekor" />

    <!-- Footer -->
    <Footer />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import api from "../services/api";
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";
import AvailabilityCalendar from "../components/common/AvailabilityCalendar.vue";
import DecorPackageBg from "../assets/dekor-package-bg.png";

// Real Figma Images for Decoration Packages fallback
import imgEconomy from "../assets/dekor/economy-wedding.png";
import imgDahlia from "../assets/dekor/dahlia-wedding.png";
import imgRose from "../assets/dekor/rose-wedding.png";
import imgAmaryllis from "../assets/dekor/amaryllis-wedding.png";
import imgSunflower from "../assets/dekor/sunflower-wedding.png";
import imgEdelweiss from "../assets/dekor/edelweiss-wedding.png";
import imgBougainvillea from "../assets/dekor/bougainvillea-wedding.png";
import imgCustom from "../assets/dekor/custom-package.png";

const tabs = [
  { value: "semua", label: "Semua" },
  { value: "resepsi", label: "Resepsi" },
  { value: "lamaran", label: "Lamaran" },
];
const activeFilter = ref("semua");

const packages = ref([]);
const loading = ref(true);

const filteredPackages = computed(() => {
  if (activeFilter.value === "semua") return packages.value;
  return packages.value.filter((pkg) => {
    const text = `${pkg.eventType || ""} ${pkg.subCategory || ""} ${pkg.tagline || ""} ${pkg.name || ""} ${pkg.description || ""}`.toLowerCase();
    const isLamaran = text.includes("lamaran") || text.includes("engagement") || text.includes("tunangan");
    if (activeFilter.value === "lamaran") return isLamaran;
    return !isLamaran || text.includes("resepsi");
  });
});

const fetchPackages = async () => {
  loading.value = true;
  try {
    const res = await api.get('/packages?category=dekor&limit=50');
    const items =
      res?.data?.data?.items ||
      res?.data?.items ||
      (Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res?.data) ? res.data : []));

    const dekorOnly = Array.isArray(items)
      ? items.filter((p) => {
          const cat = (p.category || '').toLowerCase();
          return !cat || cat === 'dekor';
        })
      : [];

    if (dekorOnly.length > 0) {
      packages.value = dekorOnly.map((p) => {
        let img = imgCustom;
        if (p.images && p.images.length > 0 && p.images[0].url) {
          img = p.images[0].url;
        } else {
          const lower = (p.name || '').toLowerCase();
          if (lower.includes('economy')) img = imgEconomy;
          else if (lower.includes('dahlia')) img = imgDahlia;
          else if (lower.includes('rose')) img = imgRose;
          else if (lower.includes('amaryllis')) img = imgAmaryllis;
          else if (lower.includes('sunflower')) img = imgSunflower;
          else if (lower.includes('edelweiss')) img = imgEdelweiss;
          else if (lower.includes('bougainvillea')) img = imgBougainvillea;
        }
        return {
          id: p._id,
          tagline: p.tagline || 'DECORATION PACKAGE',
          subCategory: p.subCategory || '',
          eventType: p.eventType || '',
          name: p.name,
          slug: p.slug || p._id,
          price: p.price || 0,
          description: p.description || 'Layanan paket dekorasi berkualitas dari Kalila Wedding & Catering.',
          image: img,
        };
      });
    } else {
      packages.value = [];
    }
  } catch (err) {
    console.warn('[CatalogView] Gagal mengambil paket dari API:', err?.message);
    packages.value = [];
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchPackages();
});

const formatPrice = (val) => {
  if (val === 0) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
};
</script>
