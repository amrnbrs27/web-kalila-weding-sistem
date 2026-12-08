<template>
  <div class="min-h-screen bg-[#161210] text-gray-200 font-sans selection:bg-[#C5A265] selection:text-black">
    <!-- Navbar (Seamless transparent header matching Figma) -->
    <Navbar :show-konsultasi="false" :nav-capsule="false" />

    <!-- 1. COMPACT LUXURY CENTERED HEADER: WEDDING PACKAGE -->
    <section class="relative w-full pt-20 sm:pt-24 pb-6 sm:pb-7 overflow-hidden">
      <div class="absolute inset-0 z-0">
        <img
          :src="WeddingHeroBg"
          alt="Wedding Package Background"
          class="w-full h-full object-cover object-center opacity-35"
        />
        <div class="absolute inset-0 bg-gradient-to-b from-[#161210]/80 via-[#161210]/75 to-[#161210]"></div>
      </div>

      <div class="relative z-20 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 class="font-serif text-3xl sm:text-4xl lg:text-[42px] text-white font-normal tracking-tight mb-2 leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
          Wedding Package
        </h1>

        <p class="text-xs sm:text-sm text-stone-300 font-light leading-relaxed max-w-xl mx-auto mb-4">
          Paket pernikahan All-in-One mencakup dekorasi pelaminan, catering, rias busana, dokumentasi, dan tim WO.
        </p>

        <!-- Subtle Gold Diamond Divider -->
        <div class="flex items-center justify-center gap-3">
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-[#C5A265]/80"></span>
          <span class="w-1.5 h-1.5 rotate-45 border border-[#C5A265]"></span>
          <span class="w-12 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-[#C5A265]/80"></span>
        </div>
      </div>
    </section>

    <!-- 2. GRID OF PACKAGES -->
    <section class="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-12 sm:pb-14">
      <div v-if="isLoading" class="py-16 text-center text-stone-400">
        <div class="inline-block w-8 h-8 border-2 border-[#C5A265]/30 border-t-[#C5A265] rounded-full animate-spin mb-3"></div>
        <p class="text-sm font-light">Memuat paket wedding dari database...</p>
      </div>
      <div v-else-if="packages.length === 0" class="py-16 text-center rounded-2xl bg-[#0F0D0C] border border-[#2B231D]">
        <p class="text-white font-serif text-lg mb-1">Belum ada paket wedding tersedia</p>
        <p class="text-xs text-stone-400 font-light">Silakan tambahkan paket kategori Wedding melalui Admin Dashboard.</p>
      </div>
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        <div
          v-for="pkg in packages"
          :key="pkg.id"
          class="rounded-2xl overflow-hidden bg-[#0F0D0C] border border-[#2B231D] hover:border-[#C5A265]/50 transition-all duration-300 flex flex-col group shadow-[0_8px_24px_rgba(0,0,0,0.5)] hover:shadow-[0_16px_36px_rgba(0,0,0,0.7)] hover:-translate-y-1"
        >
          <!-- Image Container with Aspect 4:3 matching Dekor Cards -->
          <div class="w-full aspect-[4/3] overflow-hidden relative bg-black/40">
            <img
              :src="pkg.image"
              :alt="pkg.name"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
            <!-- Badge on Image Top-Right -->
            <span
              v-if="pkg.badge"
              class="absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#700B11]/90 text-white border border-[#941A29]/60 backdrop-blur-sm shadow-md"
            >
              {{ pkg.badge }}
            </span>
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
              <p class="text-[11px] sm:text-xs text-stone-400 font-light leading-relaxed line-clamp-3 mb-4">
                {{ pkg.description }}
              </p>

              <!-- Key Inclusions Bullet Pills -->
              <div class="space-y-1.5 mb-5 pb-2 border-b border-white/5">
                <div
                  v-for="(feature, fIdx) in pkg.highlights"
                  :key="fIdx"
                  class="flex items-center gap-1.5 text-[11px] text-stone-300 font-light"
                >
                  <span class="text-[#C5A265] text-xs shrink-0">✓</span>
                  <span class="truncate">{{ feature }}</span>
                </div>
              </div>
            </div>

            <!-- Actions Row: "Lihat Detail ->" and Shopping Cart Red Button -->
            <div class="flex items-center gap-2.5 pt-2">
              <!-- Lihat Detail Button (Opens Modal) -->
              <button
                type="button"
                @click="openDetail(pkg)"
                class="flex-1 py-2 px-3 rounded-full border border-white/20 hover:border-[#C5A265] bg-transparent hover:bg-white/5 text-stone-200 hover:text-white text-[11px] sm:text-xs font-medium tracking-wide text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Lihat Detail</span>
                <span class="transition-transform group-hover:translate-x-0.5">→</span>
              </button>

              <!-- Red Cart Button -->
              <button
                type="button"
                @click="handleOrder(pkg)"
                class="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-[#8C1826] to-[#700B11] hover:from-[#A82031] hover:to-[#8E1726] text-white flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer border border-[#8C1B25]/50"
                :title="`Pesan ${pkg.name}`"
                :aria-label="'Pesan ' + pkg.name"
              >
                <svg class="w-4 h-4 fill-none stroke-current" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. KALENDER KETERSEDIAAN TANGGAL -->
    <AvailabilityCalendar category="wedding" />

    <!-- 4. FOOTER (Shared Component matching Home & Catering) -->
    <Footer />

    <!-- 5. DETAIL MODAL (Opens when clicking "Lihat Detail") -->
    <div
      v-if="selectedPackage"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all"
      @click.self="selectedPackage = null"
    >
      <div class="relative w-full max-w-2xl bg-[#1C1614] border border-[#C5A265]/40 rounded-2xl p-6 sm:p-7 shadow-2xl overflow-hidden animate-fade-in max-h-[90vh] flex flex-col">
        <!-- Close Button -->
        <button
          @click="selectedPackage = null"
          class="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer z-10"
        >
          ✕
        </button>

        <div class="overflow-y-auto pr-1 space-y-5">
          <!-- Image -->
          <div class="w-full h-52 sm:h-60 rounded-xl overflow-hidden bg-stone-900 relative">
            <img :src="selectedPackage.image" :alt="selectedPackage.name" class="w-full h-full object-cover" />
            <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
            <span
              v-if="selectedPackage.badge"
              class="absolute top-3 left-3 text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#700B11] text-white border border-[#941A29]/60 shadow-md"
            >
              {{ selectedPackage.badge }}
            </span>
          </div>

          <!-- Header -->
          <div>
            <p class="text-[11px] font-bold tracking-[0.2em] uppercase text-[#C5A265] mb-1">
              {{ selectedPackage.tagline }}
            </p>
            <div class="flex flex-wrap items-baseline justify-between gap-3">
              <h3 class="font-serif text-2xl sm:text-3xl text-white font-normal">
                {{ selectedPackage.name }}
              </h3>
              <span class="font-sans font-bold text-xl sm:text-2xl text-[#C5A265]">
                {{ formatPrice(selectedPackage.price) }}
              </span>
            </div>
            <p class="text-xs sm:text-sm text-stone-300 font-light mt-2 leading-relaxed">
              {{ selectedPackage.description }}
            </p>
          </div>

          <!-- Inclusions Breakdown -->
          <div>
            <h4 class="text-xs font-semibold uppercase tracking-wider text-[#C5A265] mb-3 flex items-center gap-2">
              <span>✦</span>
              <span>Kelengkapan Paket (All-in-One):</span>
            </h4>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                v-for="(item, idx) in selectedPackage.inclusions"
                :key="idx"
                class="p-2.5 rounded-xl bg-black/40 border border-white/5 flex items-start gap-2.5 text-xs text-stone-300 font-light"
              >
                <span class="text-[#C5A265] shrink-0 mt-0.5">✔</span>
                <span class="leading-relaxed">{{ item }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center gap-3 pt-5 mt-4 border-t border-white/10 shrink-0">
          <a
            :href="getConsultUrl(selectedPackage)"
            target="_blank"
            rel="noopener noreferrer"
            class="flex-1 py-2.5 px-4 rounded-xl border border-[#C5A265] text-[#C5A265] hover:bg-[#C5A265]/10 text-xs sm:text-sm font-medium text-center transition-colors"
          >
            Konsultasi WhatsApp
          </a>
          <button
            @click="handleOrder(selectedPackage); selectedPackage = null"
            class="flex-1 py-2.5 px-4 rounded-xl bg-[#700B11] hover:bg-[#881219] text-white text-xs sm:text-sm font-medium text-center transition-colors shadow-lg cursor-pointer"
          >
            Pesan Paket Ini
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import api from "../services/api";
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";
import { useToastStore } from "../stores/toast.js";

// Banner & Ornament Images
import AvailabilityCalendar from "../components/common/AvailabilityCalendar.vue";
import WeddingHeroBg from "../assets/wedding-hero-clean.png";

// Real Package Card Images
import imgEconomy from "../assets/dekor/economy-wedding.png";
import imgPremium from "../assets/dekor/amaryllis-wedding.png";
import imgLuxury from "../assets/dekor/bougainvillea-wedding.png";
import imgCustom from "../assets/dekor/custom-package.png";

const router = useRouter();
const toast = useToastStore();
const selectedPackage = ref(null);

const whatsappNumber = ref("6281234567890");
const whatsappUrl = `https://wa.me/${whatsappNumber.value}?text=${encodeURIComponent(
  "Halo admin Kalila Catering & Dekorasi, saya ingin berkonsultasi mengenai paket wedding lengkap."
)}`;

// Paket Wedding dari MongoDB API
const packages = ref([]);
const isLoading = ref(true);

const formatPrice = (val) => {
  if (val === 0) return "Rp 0.000.000";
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
  const priceStr = pkg.price > 0 ? ` (${formatPrice(pkg.price)})` : "";
  const msg = `Halo admin Kalila Catering & Dekorasi, saya ingin berkonsultasi mengenai ${pkg.name}${priceStr}.`;
  return `https://wa.me/${whatsappNumber.value}?text=${encodeURIComponent(msg)}`;
};

const fetchWeddingPackages = async () => {
  isLoading.value = true;
  try {
    const res = await api.get("/packages?category=wedding&limit=50");
    const items =
      res?.data?.data?.items ||
      res?.data?.items ||
      (Array.isArray(res?.data?.data) ? res.data.data : []);
    if (Array.isArray(items) && items.length > 0) {
      const fallbacks = [imgEconomy, imgPremium, imgLuxury, imgCustom];
      packages.value = items.map((p, idx) => ({
        id: p._id || idx + 1,
        _id: p._id,
        tagline: (p.tagline || "WEDDING PACKAGE").toUpperCase(),
        name: p.name,
        slug: p.slug,
        price: Number(p.price) || 0,
        badge: p.badge || (p.isFeatured ? "Unggulan" : "Paket Wedding"),
        description: p.description || "Paket pernikahan lengkap dari Kalila Catering & Dekorasi.",
        image: p.images?.[0]?.url || fallbacks[idx % fallbacks.length],
        highlights: Array.isArray(p.inclusions) && p.inclusions.length > 0 ? p.inclusions.slice(0, 5) : ["Dekorasi Pelaminan Eksklusif", "Catering Prasmanan Pilihan", "Tim WO Profesional"],
        inclusions: Array.isArray(p.inclusions) && p.inclusions.length > 0 ? p.inclusions : [p.description || "Layanan Wedding Lengkap"],
      }));
    } else {
      packages.value = [];
    }
  } catch (err) {
    console.warn("Gagal memuat paket wedding dari server:", err.message);
    packages.value = [];
  } finally {
    isLoading.value = false;
  }
};

onMounted(async () => {
  fetchWeddingPackages();
  try {
    const sRes = await fetch("/api/settings");
    if (sRes.ok) {
      const sJson = await sRes.json();
      if (sJson?.data?.adminWhatsapp) whatsappNumber.value = sJson.data.adminWhatsapp;
    }
  } catch {
    // Gunakan nomor default
  }
});

const handleOrder = (pkg) => {
  toast.showSuccess(
    "Paket Dipilih",
    `${pkg.name} siap untuk dipesan. Anda akan diarahkan ke formulir pemesanan.`
  );
  router.push(`/booking/${pkg.slug}`);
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
