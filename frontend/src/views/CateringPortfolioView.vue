<template>
  <div class="min-h-screen bg-[#161210] text-gray-200 font-sans selection:bg-[#C5A265] selection:text-black">
    <!-- Navbar -->
    <Navbar :show-konsultasi="false" :nav-capsule="false" />

    <!-- 1. COMPACT LUXURY CENTERED HEADER: CATERING PORTFOLIO -->
    <section class="relative w-full pt-20 sm:pt-24 pb-6 sm:pb-7 overflow-hidden">
      <div class="absolute inset-0 z-0">
        <img
          :src="HeroFloralBg"
          alt="Catering Portfolio Background"
          class="w-full h-full object-cover object-center opacity-35"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-[#161210]/80 via-[#161210]/75 to-[#161210]"></div>
      </div>

      <div class="relative z-20 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 class="font-serif text-3xl sm:text-4xl lg:text-[42px] text-white font-normal tracking-tight mb-2 leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          Catering Portfolio
        </h1>

        <p class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed max-w-xl mx-auto mb-4">
          Berbagai dokumentasi sajian &amp; tata meja acara spesial dengan sentuhan terbaik dari Kalila Catering.
        </p>

        <!-- Subtle Gold Diamond Divider -->
        <div class="flex items-center justify-center gap-3">
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-[#C5A265]/80"></span>
          <span class="w-1.5 h-1.5 rotate-45 border border-[#C5A265]"></span>
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-[#C5A265]/80"></span>
        </div>
      </div>
    </section>

    <!-- 2. 4-COLUMN EDITORIAL GALLERY GRID -->
    <section class="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-16 sm:pb-20">
      <div v-if="filteredItems.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          @click="openLightbox(item)"
          class="relative group cursor-pointer transition-transform duration-300 hover:-translate-y-1.5"
        >
          <!-- Siluet Cahaya Emas di Belakang Card -->
          <div class="pointer-events-none absolute -inset-1.5 rounded-3xl bg-gradient-to-tr from-[#C5A265]/45 via-[#DFBA73]/25 to-[#C5A265]/45 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

          <article class="relative z-10 h-[380px] sm:h-[420px] md:h-[450px] rounded-3xl overflow-hidden border border-white/10 group-hover:border-[#DFBA73]/70 transition-all duration-300 shadow-[0_10px_30px_rgba(0,0,0,0.45)] group-hover:shadow-[0_0_32px_rgba(223,186,115,0.25)] bg-stone-900">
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

      <!-- Empty state -->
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

    <!-- 3. FULL MASONRY GALLERY MODAL -->
    <PortfolioGalleryModal
      :item="selectedItem"
      :consult-url="selectedItem ? getConsultUrl(selectedItem) : ''"
      @close="selectedItem = null"
    />

    <!-- 4. FOOTER -->
    <Footer />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import api from "../services/api";
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";
import PortfolioGalleryModal from "../components/common/PortfolioGalleryModal.vue";

// Background (sama dengan portofolio dekorasi)
import HeroFloralBg from "../assets/portofolio-bg.png";

// Catering portfolio images (pakai aset dekor sebagai placeholder)
import imgWedding1  from "../assets/dekor/economy-wedding.png";
import imgWedding2  from "../assets/dekor/dahlia-wedding.png";
import imgWedding3  from "../assets/dekor/amaryllis-wedding.png";
import imgEvent1    from "../assets/dekor/rose-wedding.png";
import imgEvent2    from "../assets/dekor/bougainvillea-wedding.png";
import imgCorporate from "../assets/dekor/edelweiss-wedding.png";
import imgOutdoor   from "../assets/dekor/sunflower-wedding.png";

const route = useRoute();
const activeCategory = ref("semua");
const selectedItem   = ref(null);

const whatsappNumber = "6281234567890";

// Filter tabs
const tabs = [
  { value: "semua",   label: "Semua" },
  { value: "resepsi", label: "Resepsi" },
  { value: "lamaran", label: "Lamaran" },
];

// Portfolio items
const portfolioItems = ref([
  {
    id: 1,
    title: "Catering Wedding Modern",
    category: "wedding",
    image: imgWedding1,
    venue: "Ballroom & Gedung Pernikahan",
    description: "Sajian prasmanan pernikahan modern dengan 60+ menu pilihan — dari masakan Nusantara, Western, hingga hidangan penutup premium — ditata rapi oleh tim kami yang berpengalaman.",
    tags: ["Wedding", "Prasmanan", "Modern"]
  },
  {
    id: 2,
    title: "Catering Wedding Elegan",
    category: "wedding",
    image: imgWedding2,
    venue: "Indoor Hall & Convention Center",
    description: "Setup catering elegan dengan plating eksklusif, table setting premium berbalut gold accent, dan pelayanan ramah yang membuat tamu merasa spesial sepanjang acara.",
    tags: ["Wedding", "Elegan", "Fine Dining"]
  },
  {
    id: 3,
    title: "Catering Wedding Tradisional",
    category: "wedding",
    image: imgWedding3,
    venue: "Pendopo & Ballroom Budaya",
    description: "Sajian tradisional khas Jawa dengan menu otentik — soto, gudeg, nasi liwet, dan beragam lauk pauk khas yang membawa nuansa hangat budaya lokal pada momen sakral pernikahan.",
    tags: ["Wedding", "Tradisional", "Nusantara"]
  },
  {
    id: 4,
    title: "Catering Outdoor Garden",
    category: "event",
    image: imgOutdoor,
    venue: "Glasshouse & Garden Venue",
    description: "Konsep catering outdoor segar dengan booth makanan interaktif, live cooking station, dan dekorasi meja nuansa alam yang menyatu indah dengan lingkungan sekitar.",
    tags: ["Event", "Outdoor", "Live Cooking"]
  },
  {
    id: 5,
    title: "Catering Gathering Event",
    category: "event",
    image: imgEvent1,
    venue: "Garden & Open Space Venue",
    description: "Layanan catering untuk gathering keluarga dan komunitas dengan pilihan menu variatif, mulai dari snack box, prasmanan ringan, hingga paket makan siang lengkap yang memuaskan.",
    tags: ["Event", "Gathering", "Variatif"]
  },
  {
    id: 6,
    title: "Catering Corporate Seminar",
    category: "corporate",
    image: imgEvent2,
    venue: "Hotel & Convention Center",
    description: "Catering profesional untuk acara seminar, workshop, dan pertemuan korporat dengan pilihan coffee break, makan siang, hingga gala dinner yang terkelola dengan sangat baik.",
    tags: ["Corporate", "Seminar", "Professional"]
  },
  {
    id: 7,
    title: "Catering Corporate Gala Dinner",
    category: "corporate",
    image: imgCorporate,
    venue: "Rooftop & Ballroom Mewah",
    description: "Paket gala dinner korporat kelas atas dengan menu western & fusion, dekorasi meja elegan, dan pelayanan butler yang memastikan setiap tamu mendapatkan pengalaman terbaik.",
    tags: ["Corporate", "Gala Dinner", "Premium"]
  },
]);

// Row 1: 3 cards, Row 2: items ke-4+
const row1Items = computed(() => portfolioItems.value.slice(0, 3));
const row2Item  = computed(() => portfolioItems.value[3] ?? null);

// Filtered items
const filteredItems = computed(() => {
  if (activeCategory.value === "semua") return portfolioItems.value;
  if (activeCategory.value === "resepsi") {
    return portfolioItems.value.filter((item) =>
      ["resepsi", "wedding", "corporate"].includes((item.category || "").toLowerCase())
    );
  }
  if (activeCategory.value === "lamaran") {
    return portfolioItems.value.filter((item) =>
      ["lamaran", "event"].includes((item.category || "").toLowerCase())
    );
  }
  return portfolioItems.value.filter((item) => item.category === activeCategory.value);
});

const openLightbox = (item) => {
  selectedItem.value = item;
};

const getConsultUrl = (item) => {
  const msg = `Halo admin Kalila Catering & Dekorasi, saya tertarik berkonsultasi mengenai layanan catering untuk acara ${item.category} kami. (Referensi: ${item.title})`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
};

// Sync filter from URL query ?kategori=...
const syncFromQuery = () => {
  const q = route.query.kategori;
  const valid = ["resepsi", "lamaran"];
  if (q && valid.includes(q.toLowerCase())) {
    activeCategory.value = q.toLowerCase();
  } else {
    activeCategory.value = "semua";
  }
};

const fetchCateringPortfolios = async () => {
  try {
    const res = await api.get("/portfolios?category=catering&limit=50");
    const items =
      res?.data?.data?.items ||
      res?.data?.items ||
      (Array.isArray(res?.data?.data) ? res.data.data : []);
    if (Array.isArray(items) && items.length > 0) {
      const fallbacks = [imgWedding1, imgWedding2, imgWedding3, imgOutdoor, imgEvent1, imgEvent2, imgCorporate];
      portfolioItems.value = items.map((p, idx) => {
        const imgs = Array.isArray(p.images) && p.images.length > 0
          ? p.images.map((img) => img.url).filter(Boolean)
          : [p.coverImage?.url || fallbacks[idx % fallbacks.length]];
        return {
          id: p._id || idx + 1,
          title: p.title,
          category: (p.subCategory || "wedding").toLowerCase(),
          image: imgs[0] || fallbacks[idx % fallbacks.length],
          images: imgs,
          venue: p.venue || p.location || "Venue & Ballroom",
          description: p.description || "",
          tags: Array.isArray(p.tags) && p.tags.length > 0 ? p.tags : ["Catering", "Kalila"],
        };
      });
    }
  } catch (err) {
    console.warn("Gagal memuat portofolio catering:", err.message);
  }
};

onMounted(() => {
  syncFromQuery();
  fetchCateringPortfolios();
});
watch(() => route.query.kategori, () => { syncFromQuery(); });
</script>

<style scoped>
@keyframes fadeIn {
  from { opacity: 0; transform: scale(0.97); }
  to   { opacity: 1; transform: scale(1); }
}
.animate-fade-in {
  animation: fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
</style>
