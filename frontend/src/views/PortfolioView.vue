<template>
  <div class="min-h-screen bg-[#161210] text-gray-200 font-sans selection:bg-[#C5A265] selection:text-black">
    <!-- Navbar -->
    <Navbar :show-konsultasi="false" :nav-capsule="false" />

    <!-- 1. COMPACT LUXURY CENTERED HEADER: DECORATION PORTFOLIO -->
    <section class="relative w-full pt-20 sm:pt-24 pb-6 sm:pb-7 overflow-hidden">
      <div class="absolute inset-0 z-0">
        <img
          :src="HeroFloralBg"
          alt="Decoration Portfolio Background"
          class="w-full h-full object-cover object-center opacity-35"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-[#161210]/80 via-[#161210]/75 to-[#161210]"></div>
      </div>

      <div class="relative z-20 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 class="font-serif text-3xl sm:text-4xl lg:text-[42px] text-white font-normal tracking-tight mb-2 leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          Decoration Portfolio
        </h1>

        <p class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed max-w-xl mx-auto mb-4">
          Inspirasi dekorasi pernikahan eksklusif, elegan, dan penuh cerita yang telah kami wujudkan.
        </p>

        <!-- Subtle Gold Diamond Divider -->
        <div class="flex items-center justify-center gap-3 mb-4">
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-[#C5A265]/80"></span>
          <span class="w-1.5 h-1.5 rotate-45 border border-[#C5A265]"></span>
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-[#C5A265]/80"></span>
        </div>

        <!-- Category Filter Tabs -->
        <div class="flex flex-wrap items-center justify-center gap-2">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            type="button"
            @click="activeFilterTab = tab.value"
            class="px-5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer"
            :class="[
              activeFilterTab === tab.value
                ? 'bg-[#700B11] text-white border border-[#8C1B25] shadow-[0_4px_14px_rgba(112,11,17,0.45)]'
                : 'bg-[#211A16]/80 text-stone-300 border border-white/15 hover:border-[#C5A265]/60 hover:text-white'
            ]"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- 2. 4-COLUMN EDITORIAL GALLERY GRID -->
    <section class="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-16 sm:pb-20">
      <div v-if="filteredItems.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          @click="openLightbox(item)"
          class="relative group cursor-pointer transition-transform duration-300 hover:-translate-y-1"
        >
          <!-- Siluet Cahaya Emas di Belakang Card -->
          <div class="pointer-events-none absolute -inset-1.5 rounded-3xl bg-gradient-to-tr from-[#C5A265]/45 via-[#DFBA73]/25 to-[#C5A265]/45 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

          <article class="relative z-10 h-[380px] sm:h-[400px] rounded-2xl overflow-hidden border border-white/10 group-hover:border-[#DFBA73]/70 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.45)] group-hover:shadow-[0_0_32px_rgba(223,186,115,0.25)] bg-stone-900">
            <!-- Full-Bleed Photo -->
            <img
              :src="item.image"
              :alt="item.title"
              class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
            />

            <!-- Transparent Bottom Gradient Overlay -->
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent transition-opacity duration-300"></div>

            <!-- Centered Bottom Title -> Swaps to "+ READ MORE" on Hover -->
            <div class="absolute bottom-0 left-0 right-0 p-5 flex items-center justify-center text-center">
              <h3 class="text-white text-sm sm:text-base font-bold uppercase tracking-[0.18em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-all duration-300 opacity-100 translate-y-0 group-hover:opacity-0 group-hover:-translate-y-1">
                {{ item.title }}
              </h3>
              <span class="absolute text-white text-sm sm:text-base font-bold uppercase tracking-[0.22em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] transition-all duration-300 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0">
                + READ MORE
              </span>
            </div>
          </article>
        </div>
      </div>

      <!-- Empty state fallback -->
      <div
        v-else
        class="flex flex-col items-center justify-center py-20 text-stone-500 gap-3"
      >
        <svg class="w-10 h-10 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
        </svg>
        <p class="text-sm">Belum ada portofolio untuk kategori ini.</p>
      </div>
    </section>

    <!-- 3. LIGHTBOX MODAL -->
    <div
      v-if="selectedItem"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md transition-all"
      @click.self="selectedItem = null"
    >
      <div class="relative w-full max-w-3xl bg-[#1C1614] border border-[#C5A265]/40 rounded-2xl overflow-hidden shadow-2xl animate-fade-in flex flex-col max-h-[90vh]">
        <!-- Close Button -->
        <button
          @click="selectedItem = null"
          class="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-gray-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer z-20 border border-white/10"
        >
          ✕
        </button>

        <!-- Big Image Display -->
        <div class="relative w-full h-64 sm:h-80 md:h-96 bg-stone-950 overflow-hidden">
          <img
            :src="selectedItem.image"
            :alt="selectedItem.title"
            class="w-full h-full object-cover object-center"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-[#1C1614] via-transparent to-transparent"></div>
        </div>

        <!-- Content Details -->
        <div class="p-6 sm:p-7 space-y-4 overflow-y-auto">
          <div class="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <span class="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A265]">
                {{ selectedItem.category.toUpperCase() }} VENUE
              </span>
              <h2 class="font-serif text-2xl sm:text-3xl text-white font-normal mt-1">
                {{ selectedItem.title }}
              </h2>
            </div>
            <!-- Tags -->
            <div class="flex flex-wrap gap-2">
              <span
                v-for="(tag, tIdx) in selectedItem.tags"
                :key="tIdx"
                class="px-2.5 py-1 rounded-full text-[11px] bg-white/5 border border-white/10 text-stone-300"
              >
                #{{ tag }}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs text-[#C5A265]/90 font-medium">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
            <span>{{ selectedItem.venue }}</span>
          </div>

          <p class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed">
            {{ selectedItem.description }}
          </p>

          <!-- Action Buttons -->
          <div class="flex flex-col sm:flex-row items-center gap-3 pt-3 border-t border-white/10">
            <a
              :href="getConsultUrl(selectedItem)"
              target="_blank"
              rel="noopener noreferrer"
              class="w-full sm:flex-1 py-3 px-5 rounded-full bg-[#700B11] hover:bg-[#851019] text-white text-xs sm:text-sm font-medium text-center transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer border border-[#941A29]/60"
            >
              <span>Konsultasikan Konsep Ini via WhatsApp</span>
              <span class="transition-transform group-hover:translate-x-1">→</span>
            </a>

            <router-link
              to="/katalog/dekor"
              class="w-full sm:w-auto py-3 px-6 rounded-full border border-[#C5A265] text-[#C5A265] hover:bg-[#C5A265]/10 text-xs sm:text-sm font-medium text-center transition-colors"
            >
              Lihat Paket Terkait
            </router-link>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. FOOTER -->
    <Footer />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import api from "../services/api";
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";

// Background Assets
import HeroFloralBg from "../assets/portofolio-bg.png";

// Dekorasi Photos
import imgModern from "../assets/dekor/economy-wedding.png";
import imgElegan from "../assets/dekor/dahlia-wedding.png";
import imgTradisional from "../assets/dekor/amaryllis-wedding.png";
import imgMinimalis from "../assets/dekor/sunflower-wedding.png";
import imgOutdoor from "../assets/dekor/custom-package.png";

const route = useRoute();
const router = useRouter();

// Filter tabs for Dekorasi
const tabs = [
  { value: "semua",   label: "Semua" },
  { value: "resepsi", label: "Resepsi" },
  { value: "lamaran", label: "Lamaran" },
];

// Active filter tab: selalu 'semua' secara default
const activeFilterTab = ref("semua");
const selectedItem = ref(null);
const whatsappNumber = "6281234567890";

// Dekorasi Portfolio Items
const dekorItems = ref([
  {
    id: 1,
    title: "Dekorasi Modern",
    category: "modern",
    image: imgModern,
    venue: "Ballroom & Gedung Pernikahan",
    description: "Dekorasi pelaminan modern dengan perpaduan arch minimalis putih, rangkaian bunga pastel segar, dan pencahayaan warm ambient yang anggun dan romantis.",
    tags: ["Modern", "Arch Flower", "Pastel Soft"]
  },
  {
    id: 2,
    title: "Dekorasi Elegan",
    category: "modern",
    image: imgElegan,
    venue: "Indoor Hall & Convention Center",
    description: "Tata panggung pelaminan 3-panel mewah dengan instalasi bunga segar beraneka warna, sofa pengantin premium, dan pendar lampu sorot dramatis bernuansa hangat.",
    tags: ["Elegan", "Triple Arch", "Warm Light"]
  },
  {
    id: 3,
    title: "Dekorasi Tradisional",
    category: "traditional",
    image: imgTradisional,
    venue: "Pendopo & Ballroom Budaya",
    description: "Nuansa agung tradisional Jawa berpadu sentuhan modern dengan gebyok ukir jati klasik, bunga mawar merah segar berlimpah, dan hanging fairy lights yang magis.",
    tags: ["Tradisional", "Gebyok Jawa", "Klasik Megah"]
  },
  {
    id: 4,
    title: "Dekorasi Minimalis",
    category: "minimalis",
    image: imgMinimalis,
    venue: "Grand Aisle & Function Hall",
    description: "Lorong pernikahan megah berkonsep minimalis modern dengan pilar-pilar bunga gantung melimpah dan lantai selasar berkilau yang memberikan kesan luas dan bersih.",
    tags: ["Minimalis", "Aisle Florals", "Clean Design"]
  },
  {
    id: 5,
    title: "Dekorasi Outdoor",
    category: "modern",
    image: imgOutdoor,
    venue: "Glasshouse & Garden Venue",
    description: "Struktur paviliun kaca modern berselimut rangkaian bunga warna-warni ceria dengan latar pemandangan alam terbuka yang spektakuler dan eksotis.",
    tags: ["Outdoor", "Glasshouse", "Full Colors"]
  }
]);

// Row 1 (3 items) & Row 2 (2 items) for the Figma 3+2 layout on "Semua"
const row1Items = computed(() => dekorItems.value.slice(0, 3));
const row2Items = computed(() => dekorItems.value.slice(3));

// Filtered items when a specific tab is active
const filteredItems = computed(() => {
  if (activeFilterTab.value === "semua") return dekorItems.value;
  if (activeFilterTab.value === "resepsi") {
    return dekorItems.value.filter((item) =>
      ["resepsi", "modern", "traditional"].includes((item.category || "").toLowerCase())
    );
  }
  if (activeFilterTab.value === "lamaran") {
    return dekorItems.value.filter((item) =>
      ["lamaran", "minimalis"].includes((item.category || "").toLowerCase())
    );
  }
  return dekorItems.value.filter((item) => item.category === activeFilterTab.value);
});

const openLightbox = (item) => {
  selectedItem.value = item;
};

const getConsultUrl = (item) => {
  const msg = `Halo admin Kalila Catering & Dekorasi, saya tertarik berkonsultasi mengenai konsep ${item.title} untuk acara pernikahan saya.`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
};

// Check query param (e.g. if redirected from old links)
const handleQueryParams = () => {
  const q = route.query.kategori ? route.query.kategori.toLowerCase() : "";
  if (q === "catering") {
    router.replace("/portofolio/catering");
    return;
  }
  if (q === "wedding") {
    router.replace("/portofolio/wedding");
    return;
  }
  if (["resepsi", "lamaran"].includes(q)) {
    activeFilterTab.value = q;
  } else {
    activeFilterTab.value = "semua";
  }
};

const fetchPortfolios = async () => {
  try {
    const res = await api.get("/portfolios?category=dekor&limit=50");
    const items =
      res?.data?.data?.items ||
      res?.data?.items ||
      (Array.isArray(res?.data?.data) ? res.data.data : []);
    if (Array.isArray(items) && items.length > 0) {
      const fallbacks = [imgModern, imgElegan, imgTradisional, imgMinimalis, imgOutdoor];
      dekorItems.value = items.map((p, idx) => ({
        id: p._id || idx + 1,
        title: p.title,
        category: (p.subCategory || p.style || "modern").toLowerCase(),
        image: p.images?.[0]?.url || p.coverImage?.url || fallbacks[idx % fallbacks.length],
        venue: p.venue || p.location || "Ballroom & Gedung Pernikahan",
        description: p.description || "",
        tags: Array.isArray(p.tags) && p.tags.length > 0 ? p.tags : ["Dekorasi", "Kalila"],
      }));
    }
  } catch (err) {
    console.warn("Gagal memuat portofolio dekorasi:", err.message);
  }
};

onMounted(() => {
  handleQueryParams();
  fetchPortfolios();
});

watch(
  () => route.query.kategori,
  () => {
    handleQueryParams();
  }
);
</script>

<style scoped>
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.97);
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
