<template>
  <section
    id="self-design-cover"
    class="relative py-14 sm:py-20 lg:py-24 bg-[#151314] overflow-hidden border-t border-white/5"
  >
    <!-- Subtle Ambient Gold Glow -->
    <div class="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-[#D4AF6B]/10 blur-[120px]"></div>
    <div class="pointer-events-none absolute -right-24 bottom-0 w-[340px] h-[340px] rounded-full bg-[#8B1E2F]/15 blur-[120px]"></div>

    <div class="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
      <div class="rounded-3xl bg-gradient-to-br from-[#1C191A] via-[#171516] to-[#121011] border border-[#DFBA73]/20 p-6 sm:p-10 lg:p-14 shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <!-- LEFT VISUAL COLLAGE (Modified & Elevated from Mockup) -->
          <div class="lg:col-span-6 flex justify-center">
            <div class="relative w-full max-w-[460px] h-[340px] sm:h-[390px] flex items-center justify-center">
              <!-- Main Circular Real Wedding Photo -->
              <div class="absolute left-0 sm:left-2 top-0 w-[240px] h-[240px] sm:w-[290px] sm:h-[290px] rounded-full overflow-hidden border-2 border-[#DFBA73]/40 shadow-[0_18px_50px_rgba(0,0,0,0.75)] group">
                <img
                  :src="weddingStagePhoto"
                  alt="Dekorasi Pelaminan Kalila"
                  loading="lazy"
                  class="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
              </div>

              <!-- Floating Blueprint Grid Cloud/Organic Canvas Card -->
              <div class="relative z-10 ml-auto mt-auto mr-0 sm:mr-2 mb-0 w-[250px] sm:w-[285px] rounded-[36px] bg-[#242324] border border-[#DFBA73]/45 p-4 sm:p-5 shadow-[0_20px_55px_rgba(0,0,0,0.85)] overflow-hidden">
                <!-- Blueprint Grid Background -->
                <div
                  class="absolute inset-0 opacity-35 pointer-events-none"
                  style="
                    background-image:
                      linear-gradient(to right, rgba(255,255,255,0.18) 1px, transparent 1px),
                      linear-gradient(to bottom, rgba(255,255,255,0.18) 1px, transparent 1px);
                    background-size: 16px 16px;
                  "
                ></div>

                <!-- Mini Canvas Header Pill -->
                <div class="relative z-10 flex items-center justify-between mb-3">
                  <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 border border-[#DFBA73]/30 text-[10px] font-semibold text-[#DFBA73] tracking-wider">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    2D CANVAS
                  </span>
                  <span class="text-[10px] text-gray-400 font-mono">12m × 4m</span>
                </div>

                <!-- Custom 2D Pelaminan Vector Stage Illustration (Matching Mockup Concept) -->
                <div class="relative z-10 flex items-center justify-center py-2">
                  <svg viewBox="0 0 260 120" class="w-full h-auto drop-shadow-[0_6px_16px_rgba(0,0,0,0.6)]" aria-hidden="true">
                    <!-- Backdrop Panels -->
                    <rect x="44" y="24" width="172" height="66" rx="4" fill="#F4F1EA" stroke="#DFBA73" stroke-width="1.5" />
                    <rect x="52" y="30" width="28" height="54" rx="2" fill="#E6E0D4" />
                    <rect x="180" y="30" width="28" height="54" rx="2" fill="#E6E0D4" />

                    <!-- Gold Javanese Gunungan / Crown Centerpiece -->
                    <polygon points="130,10 100,66 160,66" fill="#D4AF6B" stroke="#F8E2A6" stroke-width="1.5" />
                    <polygon points="104,26 84,72 120,72" fill="#B99149" opacity="0.9" />
                    <polygon points="156,26 140,72 176,72" fill="#B99149" opacity="0.9" />

                    <!-- Emerald Green Drapery Curtains (Left & Right) -->
                    <path d="M22,28 Q45,52 68,36 L68,84 L22,84 Z" fill="#166534" stroke="#22C55E" stroke-opacity="0.3" />
                    <path d="M238,28 Q215,52 192,36 L192,84 L238,84 Z" fill="#166534" stroke="#22C55E" stroke-opacity="0.3" />

                    <!-- Floral Garlands -->
                    <circle cx="95" cy="64" r="9" fill="#FBCFE8" />
                    <circle cx="108" cy="60" r="10" fill="#FFF1F2" />
                    <circle cx="122" cy="58" r="11" fill="#FDE68A" />
                    <circle cx="138" cy="58" r="11" fill="#FFF1F2" />
                    <circle cx="152" cy="60" r="10" fill="#FBCFE8" />
                    <circle cx="165" cy="64" r="9" fill="#DCFCE7" />

                    <!-- Side Flower Pillars -->
                    <circle cx="28" cy="86" r="8" fill="#FBCFE8" />
                    <circle cx="34" cy="92" r="7" fill="#FFF1F2" />
                    <circle cx="232" cy="86" r="8" fill="#FBCFE8" />
                    <circle cx="226" cy="92" r="7" fill="#FFF1F2" />

                    <!-- Bridal Sofa & Chairs -->
                    <rect x="102" y="72" width="56" height="20" rx="6" fill="#FFFFFF" stroke="#D4AF6B" stroke-width="1.5" />
                    <rect x="74" y="76" width="22" height="16" rx="4" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2" />
                    <rect x="164" y="76" width="22" height="16" rx="4" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.2" />
                  </svg>
                </div>

                <!-- Mini Canvas Controls Footer -->
                <div class="relative z-10 mt-2 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-gray-300">
                  <span>✦ Gebyok &amp; Bunga</span>
                  <span class="text-[#DFBA73] font-semibold">Drag &amp; Drop</span>
                </div>
              </div>

              <!-- Floating Helper Badge Top Right -->
              <div class="hidden sm:flex absolute right-2 top-6 items-center gap-2 px-3.5 py-2 rounded-2xl bg-black/75 backdrop-blur-md border border-[#DFBA73]/30 shadow-lg">
                <span class="w-7 h-7 rounded-full bg-[#DFBA73]/20 text-[#DFBA73] flex items-center justify-center text-xs">🎨</span>
                <div class="leading-tight">
                  <p class="text-[11px] font-bold text-white">Bebas Kustom</p>
                  <p class="text-[10px] text-gray-400">Sesuai selera Anda</p>
                </div>
              </div>
            </div>
          </div>

          <!-- RIGHT CONTENT COLUMN -->
          <div class="lg:col-span-6 text-center lg:text-left">
            <!-- Eyebrow -->
            <div class="inline-flex items-center justify-center lg:justify-start gap-3 mb-3">
              <span class="w-8 h-[1.5px] bg-[#DFBA73]"></span>
              <span class="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#DFBA73] font-semibold">
                INTERACTIVE 2D STAGE STUDIO
              </span>
              <span class="w-8 h-[1.5px] bg-[#DFBA73] lg:hidden"></span>
            </div>

            <!-- Big Gold Title matching mockup -->
            <h2 class="font-serif text-4xl sm:text-5xl lg:text-[54px] font-normal tracking-tight leading-[1.08] text-[#DFBA73] mb-4">
              SELF DESIGN
            </h2>

            <p class="text-sm sm:text-[15px] text-gray-300 font-light leading-relaxed max-w-xl mx-auto lg:mx-0 mb-6">
              Rancang sendiri konsep pelaminan impian Anda sebelum hari bahagia tiba. Pilih backdrop, rangkaian bunga, kursi pengantin, hingga tata cahaya di kanvas 2D interaktif kami.
            </p>

            <!-- 3 Compact Feature Pills -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8 text-left">
              <div class="rounded-xl bg-black/40 border border-white/10 px-3.5 py-3">
                <p class="text-xs font-semibold text-[#DFBA73]">1. Pilih Properti</p>
                <p class="text-[11px] text-gray-400 mt-0.5">Gebyok, bunga &amp; kursi</p>
              </div>
              <div class="rounded-xl bg-black/40 border border-white/10 px-3.5 py-3">
                <p class="text-xs font-semibold text-[#DFBA73]">2. Atur Tata Letak</p>
                <p class="text-[11px] text-gray-400 mt-0.5">Grid 2D presisi &amp; mudah</p>
              </div>
              <div class="rounded-xl bg-black/40 border border-white/10 px-3.5 py-3">
                <p class="text-xs font-semibold text-[#DFBA73]">3. Simpan &amp; Wujudkan</p>
                <p class="text-[11px] text-gray-400 mt-0.5">Langsung ke tim dekor</p>
              </div>
            </div>

            <!-- CTA Button -->
            <div class="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
              <router-link
                :to="targetRoute"
                class="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#D4AF6B] hover:bg-[#E2BE7A] text-[#111111] text-xs sm:text-[13px] font-bold tracking-wider uppercase transition-all shadow-[0_8px_24px_rgba(212,175,107,0.35)] hover:scale-105 active:scale-95"
              >
                <span>CREATE YOUR DESIGN</span>
                <svg class="w-4 h-4 stroke-[2.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </router-link>

              <router-link
                to="/katalog/dekorasi"
                class="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/5 hover:bg-white/10 text-gray-200 border border-white/15 text-xs sm:text-[13px] font-medium transition-all"
              >
                <span>Lihat Paket Dekorasi</span>
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import weddingStagePhoto from "../../assets/wedding-package-bg.jpg";

defineProps({
  targetRoute: {
    type: String,
    default: "/progress",
  },
});
</script>
