<template>
  <div class="min-h-screen bg-[#161210] text-gray-200 font-sans selection:bg-[#C5A265] selection:text-black">
    <!-- Navbar -->
    <Navbar :show-konsultasi="false" :nav-capsule="false" />

    <!-- 1. COMPACT LUXURY CENTERED HEADER: BLOG & INSPIRATION -->
    <section class="relative w-full pt-20 sm:pt-24 pb-6 sm:pb-7 overflow-hidden">
      <div class="absolute inset-0 z-0">
        <img
          :src="HeroBg"
          alt="Blog Wedding Background"
          class="w-full h-full object-cover object-center opacity-35"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-[#161210]/80 via-[#161210]/75 to-[#161210]"></div>
      </div>

      <div class="relative z-20 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 class="font-serif text-3xl sm:text-4xl lg:text-[42px] text-white font-normal tracking-tight mb-2 leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          Wedding Inspiration &amp; Articles
        </h1>

        <p class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed max-w-xl mx-auto mb-4">
          Temukan inspirasi tren dekorasi, panduan susunan acara, dan tips kuliner pernikahan impian Anda.
        </p>

        <!-- Subtle Gold Diamond Divider -->
        <div class="flex items-center justify-center gap-3">
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-[#C5A265]/80"></span>
          <span class="w-1.5 h-1.5 rotate-45 border border-[#C5A265]"></span>
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-[#C5A265]/80"></span>
        </div>
      </div>
    </section>

    <!-- 2. ARTICLES GRID SECTION -->
    <section class="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-16 sm:pb-20">
      <div v-if="isLoading" class="py-20 text-center text-stone-400">
        <div class="inline-block w-8 h-8 border-2 border-[#C5A265]/30 border-t-[#C5A265] rounded-full animate-spin mb-3"></div>
        <p class="text-sm font-light">Memuat artikel dari database...</p>
      </div>
      <!-- 3-Column Responsive Grid -->
      <div v-else-if="filteredArticles.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        <article
          v-for="article in filteredArticles"
          :key="article.id"
          @click="openArticle(article)"
          class="relative rounded-3xl overflow-hidden group cursor-pointer border border-[#2B211C] hover:border-[#C5A265]/60 transition-all duration-300 shadow-[0_8px_24px_rgba(0,0,0,0.5)] hover:shadow-[0_16px_36px_rgba(0,0,0,0.7)] hover:-translate-y-1.5 h-[380px] sm:h-[420px] md:h-[450px] bg-stone-900 flex flex-col justify-end"
        >
          <!-- Cover Photo with Zoom Effect -->
          <img
            :src="article.image"
            :alt="article.title"
            class="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
          />

          <!-- Dark Gradient Overlay from bottom -->
          <div class="relative z-10 p-6 sm:p-7 bg-gradient-to-t from-black/95 via-black/55 to-transparent flex flex-col justify-end">
            <!-- Top meta inside card -->
            <div class="flex items-center gap-2 mb-2 text-[#DFBA73] text-xs font-medium">
              <!-- Calendar Icon -->
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <span>{{ article.date }}</span>
              <span class="text-stone-500">•</span>
              <span class="text-[11px] uppercase tracking-wider text-stone-300 font-semibold">{{ article.categoryLabel }}</span>
            </div>

            <!-- Title & Arrow Button in bottom row -->
            <div class="flex items-end justify-between gap-4">
              <div>
                <h2 class="font-serif text-lg sm:text-xl text-white font-normal group-hover:text-[#F2E3CF] transition-colors leading-snug drop-shadow line-clamp-2">
                  {{ article.title }}
                </h2>
                <!-- Small gold accent line below title -->
                <div class="w-10 h-[1.5px] bg-[#C5A265] mt-2.5 transition-all duration-300 group-hover:w-16"></div>
              </div>

              <!-- Circular Arrow Button -->
              <button
                type="button"
                class="w-10 h-10 rounded-full border border-white/50 group-hover:border-[#C5A265] group-hover:bg-[#C5A265] group-hover:text-black text-white flex items-center justify-center transition-all duration-300 shadow-md shrink-0 cursor-pointer"
                :aria-label="'Baca artikel ' + article.title"
              >
                <svg class="w-4 h-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          </div>
        </article>
      </div>

      <!-- Empty state if category has no articles -->
      <div
        v-else
        class="flex flex-col items-center justify-center py-20 text-stone-500 gap-3 text-center"
      >
        <svg class="w-10 h-10 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"/>
        </svg>
        <p class="text-sm">Belum ada artikel untuk kategori ini.</p>
      </div>
    </section>

    <!-- 3. ARTICLE DETAIL MODAL (Reading View) -->
    <div
      v-if="selectedArticle"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md transition-all"
      @click.self="selectedArticle = null"
    >
      <div class="relative w-full max-w-3xl bg-[#1C1614] border border-[#C5A265]/40 rounded-3xl overflow-hidden shadow-2xl animate-fade-in flex flex-col max-h-[92vh]">
        <!-- Close Button -->
        <button
          @click="selectedArticle = null"
          class="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black/90 text-gray-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer z-30 border border-white/10"
          aria-label="Tutup artikel"
        >
          ✕
        </button>

        <!-- Cover Image with Gradient -->
        <div class="relative w-full h-64 sm:h-80 bg-stone-950 overflow-hidden shrink-0">
          <img
            :src="selectedArticle.image"
            :alt="selectedArticle.title"
            class="w-full h-full object-cover object-center"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-[#1C1614] via-transparent to-transparent"></div>
        </div>

        <!-- Article Content Body -->
        <div class="p-6 sm:p-8 space-y-5 overflow-y-auto">
          <!-- Meta Tags -->
          <div class="flex flex-wrap items-center gap-3 text-xs">
            <span class="px-3 py-1 rounded-full bg-[#700B11] text-white font-medium border border-[#941A29]/60">
              {{ selectedArticle.categoryLabel }}
            </span>
            <span class="text-[#DFBA73] font-medium flex items-center gap-1.5">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              {{ selectedArticle.date }}
            </span>
            <span class="text-stone-400">• {{ selectedArticle.readTime }}</span>
          </div>

          <!-- Main Title -->
          <h1 class="font-serif text-2xl sm:text-3xl lg:text-4xl text-white font-normal leading-tight">
            {{ selectedArticle.title }}
          </h1>

          <!-- Author Byline -->
          <div class="flex items-center gap-3 pt-2 pb-4 border-b border-white/10">
            <div class="w-10 h-10 rounded-full bg-[#C5A265]/20 border border-[#C5A265]/40 flex items-center justify-center text-[#DFBA73] font-serif font-bold">
              K
            </div>
            <div>
              <p class="text-xs sm:text-sm font-medium text-white">Tim Editorial Kalila</p>
              <p class="text-[11px] text-stone-400">Wedding Planner &amp; Event Stylist</p>
            </div>
          </div>

          <!-- Content Paragraphs -->
          <div class="space-y-4 text-xs sm:text-sm text-stone-300 font-light leading-relaxed">
            <p v-for="(p, pIdx) in selectedArticle.content" :key="pIdx">
              {{ p }}
            </p>
          </div>

          <!-- Key Highlights / Quote Box -->
          <div v-if="selectedArticle.highlight" class="p-4 sm:p-5 rounded-2xl bg-[#241C19] border-l-4 border-[#C5A265] text-stone-200">
            <p class="text-xs sm:text-sm italic leading-relaxed text-[#F2E3CF]">
              "{{ selectedArticle.highlight }}"
            </p>
          </div>

          <!-- CTA Consultation via WhatsApp -->
          <div class="flex flex-col sm:flex-row items-center gap-3 pt-5 border-t border-white/10">
            <a
              :href="getConsultUrl(selectedArticle)"
              target="_blank"
              rel="noopener noreferrer"
              class="w-full sm:flex-1 py-3 px-5 rounded-full bg-[#700B11] hover:bg-[#851019] text-white text-xs sm:text-sm font-medium text-center transition-all shadow-md flex items-center justify-center gap-2 group cursor-pointer border border-[#941A29]/60"
            >
              <span>Konsultasikan Konsep Ini via WhatsApp</span>
              <span class="transition-transform group-hover:translate-x-1">→</span>
            </a>

            <button
              type="button"
              @click="selectedArticle = null"
              class="w-full sm:w-auto py-3 px-6 rounded-full border border-white/20 text-stone-300 hover:text-white hover:border-[#C5A265] text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. FOOTER -->
    <Footer />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import api from "../services/api";
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";

// Background Assets
import HeroBg from "../assets/portofolio-bg.png";

// Article Images
import blog1Img from "../assets/blog-1.jpg";
import blog2Img from "../assets/blog-2.jpg";
import blog3Img from "../assets/blog-3.jpg";
import blog4Img from "../assets/dekor/amaryllis-wedding.png";
import blog5Img from "../assets/dekor/rose-wedding.png";
import blog6Img from "../assets/dekor/sunflower-wedding.png";

const whatsappNumber = ref("6281234567890");
const activeCategory = ref("semua");
const selectedArticle = ref(null);

// Category filter tabs
const categories = [
  { value: "semua",       label: "Semua" },
  { value: "tren",        label: "Tren Dekorasi" },
  { value: "rundown",     label: "Susunan Acara" },
  { value: "tips",        label: "Tips & Budget" },
  { value: "tradisional", label: "Tradisional" },
  { value: "catering",    label: "Catering" },
];

// Articles List (Dari MongoDB API)
const articles = ref([]);
const isLoading = ref(true);

// Filter articles by category
const filteredArticles = computed(() => {
  if (activeCategory.value === "semua") return articles.value;
  return articles.value.filter(a => a.category === activeCategory.value);
});

const openArticle = (article) => {
  selectedArticle.value = article;
};

const getConsultUrl = (article) => {
  const msg = `Halo admin Kalila Catering & Dekorasi, saya membaca artikel "${article.title}" dan tertarik berkonsultasi mengenai konsep pernikahan kami.`;
  return `https://wa.me/${whatsappNumber.value}?text=${encodeURIComponent(msg)}`;
};

onMounted(async () => {
  isLoading.value = true;
  try {
    const [postRes, settingsRes] = await Promise.all([
      api.get("/posts?limit=50"),
      fetch("/api/settings").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (settingsRes?.data?.adminWhatsapp) {
      whatsappNumber.value = settingsRes.data.adminWhatsapp;
    }
    const items =
      postRes?.data?.data?.items ||
      postRes?.data?.items ||
      (Array.isArray(postRes?.data?.data) ? postRes.data.data : []);
    if (Array.isArray(items) && items.length > 0) {
      const fallbacks = [blog1Img, blog2Img, blog3Img, blog4Img, blog5Img, blog6Img];
      articles.value = items.map((p, idx) => {
        const dt = p.publishedAt || p.createdAt;
        const dateStr = dt ? new Date(dt).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
        const rawContent = Array.isArray(p.content)
          ? p.content
          : String(p.content || p.excerpt || "").split(/\n\n+/).filter(Boolean);
        return {
          id: p._id || idx + 1,
          title: p.title,
          date: dateStr,
          category: (p.category || "tips").toLowerCase(),
          categoryLabel: p.categoryLabel || p.category || "Artikel Kalila",
          image: p.coverImage?.url || p.image || fallbacks[idx % fallbacks.length],
          readTime: p.readTime || "4 menit baca",
          highlight: p.excerpt || rawContent[0] || "",
          content: rawContent.length > 0 ? rawContent : [p.excerpt || ""],
        };
      });
    } else {
      articles.value = [];
    }
  } catch (err) {
    console.warn("Gagal memuat artikel blog dari server:", err.message);
    articles.value = [];
  } finally {
    isLoading.value = false;
  }
});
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
