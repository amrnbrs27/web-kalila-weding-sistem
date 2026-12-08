<template>
  <div class="min-h-screen bg-[#161210] text-gray-200 font-sans selection:bg-[#C5A265] selection:text-black">
    <!-- Navbar -->
    <Navbar :show-konsultasi="false" :nav-capsule="false" />

    <!-- 1. COMPACT HERO & BREADCRUMB SECTION -->
    <section class="relative w-full pt-20 sm:pt-24 pb-6 sm:pb-8 overflow-hidden border-b border-[#C5A265]/25">
      <div class="absolute inset-0 z-0">
        <img
          :src="HeroBg"
          alt="Package Detail Background"
          class="w-full h-full object-cover object-center opacity-70"
        />
        <div class="absolute inset-0 bg-[#161210]/80 backdrop-blur-[2px]"></div>
      </div>

      <div class="absolute top-[68px] sm:top-[76px] left-0 right-0 h-[1px] bg-[#C5A265]/20 z-20 pointer-events-none"></div>

      <div class="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav class="flex items-center gap-2 text-xs text-stone-400 mb-2.5">
          <router-link to="/" class="hover:text-[#C5A265] transition-colors">Beranda</router-link>
          <span>/</span>
          <router-link :to="catalogBackUrl" class="hover:text-[#C5A265] transition-colors">
            {{ catalogBackTitle }}
          </router-link>
          <span>/</span>
          <span class="text-[#C5A265] font-medium truncate max-w-[200px] sm:max-w-none">
            {{ currentPackage.name }}
          </span>
        </nav>

        <div class="inline-flex items-center gap-2.5 mb-1.5">
          <span class="w-6 sm:w-8 h-[1px] bg-[#C5A265]"></span>
          <span class="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#C5A265] font-semibold">
            {{ currentPackage.tagline || 'DETAIL PAKET' }}
          </span>
        </div>

        <h1 class="font-serif text-2xl sm:text-3xl lg:text-[38px] text-white font-normal tracking-tight leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
          {{ currentPackage.name }}
        </h1>
      </div>
    </section>

    <!-- 2. MAIN DETAIL CONTENT -->
    <section class="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 sm:pt-9 pb-14 sm:pb-16">
      <div v-if="loading" class="py-20 text-center text-stone-400">
        <div class="inline-block w-8 h-8 border-2 border-[#C5A265]/30 border-t-[#C5A265] rounded-full animate-spin mb-3"></div>
        <p class="text-sm font-light">Memuat detail paket dari database...</p>
      </div>
      <div v-else-if="!dbPackage" class="py-20 text-center max-w-md mx-auto space-y-4">
        <p class="text-lg font-serif text-white">Paket Tidak Ditemukan</p>
        <p class="text-xs text-stone-400 font-light">Paket yang Anda cari tidak tersedia atau telah dinonaktifkan oleh admin.</p>
        <router-link
          to="/katalog"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#8C1826] to-[#700B11] text-white text-xs font-medium"
        >
          â† Kembali ke Katalog
        </router-link>
      </div>
      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">

        <!-- ================= LEFT COLUMN (5 Cols): IMAGE & TECHNICAL SPECS ================= -->
        <div class="lg:col-span-5 space-y-6">
          <!-- Main Showcase Image Card -->
          <div class="relative rounded-3xl overflow-hidden border border-[#2B231D] bg-[#0E131B] shadow-[0_12px_40px_rgba(0,0,0,0.6)] group">
            <div class="aspect-[4/3] w-full overflow-hidden bg-black/40 relative">
              <img
                :src="currentPackage.image"
                :alt="currentPackage.name"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <!-- Luxury Badge on Image -->
              <span
                v-if="currentPackage.badge"
                class="absolute top-4 right-4 text-[10px] sm:text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[#700B11]/90 text-white border border-[#941A29]/60 backdrop-blur-sm shadow-md"
              >
                {{ currentPackage.badge }}
              </span>
            </div>

            <!-- Mini Caption Below Image -->
            <div class="p-4 bg-[#141A24]/60 border-t border-white/5 flex items-center justify-between text-xs text-stone-400">
              <span class="flex items-center gap-1.5">
                <svg class="w-4 h-4 text-[#C5A265]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Foto Asli Portofolio Kalila
              </span>
              <span class="text-[#C5A265] font-medium">Verified Design</span>
            </div>
          </div>

          <!-- Quick Specifications Grid (4 Cards) -->
          <div class="grid grid-cols-2 gap-3 sm:gap-4">
            <!-- Spec 1: Stage Width (Dekor) / Serving Type (Catering) / Capacity (Wedding) -->
            <div class="p-4 rounded-2xl bg-[#0E131B]/90 border border-white/10 space-y-1 shadow-sm">
              <p class="text-[10px] uppercase tracking-wider text-stone-400 font-medium">
                {{ currentPackage.category === 'catering' ? 'Tipe Penyajian' : currentPackage.category === 'wedding' ? 'Kapasitas Tamu' : 'Dimensi / Lebar' }}
              </p>
              <p class="text-sm font-semibold text-white flex items-center gap-1.5">
                <span class="text-[#C5A265]">{{ currentPackage.category === 'catering' ? 'ðŸ±' : currentPackage.category === 'wedding' ? 'ðŸ›ï¸' : 'ðŸ“' }}</span>
                <span>{{ currentPackage.stageWidth || (currentPackage.category === 'catering' ? 'Prasmanan / Pax' : 'Fleksibel Venue') }}</span>
              </p>
            </div>

            <!-- Spec 2: Floral (Dekor) / Menu Standard (Catering) / Service Scope (Wedding) -->
            <div class="p-4 rounded-2xl bg-[#0E131B]/90 border border-white/10 space-y-1 shadow-sm">
              <p class="text-[10px] uppercase tracking-wider text-stone-400 font-medium">
                {{ currentPackage.category === 'catering' ? 'Standar Menu' : currentPackage.category === 'wedding' ? 'Cakupan Layanan' : 'Komposisi Bunga' }}
              </p>
              <p class="text-sm font-semibold text-white flex items-center gap-1.5">
                <span class="text-[#C5A265]">{{ currentPackage.category === 'catering' ? 'ðŸ½ï¸' : currentPackage.category === 'wedding' ? 'ðŸ’' : 'ðŸŒ¸' }}</span>
                <span>{{ currentPackage.floralComposition || (currentPackage.category === 'catering' ? 'Halal &amp; Higienis' : currentPackage.category === 'wedding' ? 'Full All-in Service' : 'Fresh &amp; Artificial') }}</span>
              </p>
            </div>

            <!-- Spec 3: Lighting (Dekor) / Equipment (Catering) / Documentation & WO (Wedding) -->
            <div class="p-4 rounded-2xl bg-[#0E131B]/90 border border-white/10 space-y-1 shadow-sm">
              <p class="text-[10px] uppercase tracking-wider text-stone-400 font-medium">
                {{ currentPackage.category === 'catering' ? 'Peralatan & Layanan' : currentPackage.category === 'wedding' ? 'Dokumentasi & Tim' : 'Pencahayaan' }}
              </p>
              <p class="text-sm font-semibold text-white flex items-center gap-1.5">
                <span class="text-[#C5A265]">{{ currentPackage.category === 'catering' ? 'ðŸ‘¨â€ðŸ³' : currentPackage.category === 'wedding' ? 'ðŸ“¸' : 'ðŸ’¡' }}</span>
                <span>{{ currentPackage.lightingAmbiance || (currentPackage.category === 'catering' ? 'Chafing Dish &amp; Waiter' : currentPackage.category === 'wedding' ? 'Foto, Video &amp; Tim WO' : 'Full Spot &amp; Warm Ambiance') }}</span>
              </p>
            </div>

            <!-- Spec 4: DP Flat Rule -->
            <div class="p-4 rounded-2xl bg-[#0E131B]/90 border border-white/10 space-y-1 shadow-sm">
              <p class="text-[10px] uppercase tracking-wider text-stone-400 font-medium">Ketentuan DP</p>
              <p class="text-sm font-semibold text-[#DFBA73] flex items-center gap-1.5">
                <span>ðŸ·ï¸</span>
                <span>Flat Rp 1.000.000</span>
              </p>
            </div>
          </div>

          <!-- Special PRD Highlight: Self Design 2D Canvas (Only for Dekorasi Category) -->
          <div
            v-if="currentPackage.category === 'dekor'"
            class="p-5 rounded-2xl bg-gradient-to-br from-[#700B11]/25 to-[#1C1614] border border-[#C5A265]/40 shadow-md relative overflow-hidden"
          >
            <div class="flex items-start gap-3.5">
              <div class="w-9 h-9 rounded-xl bg-[#C5A265]/20 border border-[#C5A265]/50 flex items-center justify-center shrink-0 text-[#C5A265] text-lg">
                âœ¨
              </div>
              <div class="space-y-1">
                <h4 class="text-xs sm:text-sm font-semibold text-white">
                  Mendukung Fitur Self Design 2D
                </h4>
                <p class="text-xs text-stone-300 leading-relaxed font-light">
                  Setelah DP terverifikasi, Anda mendapatkan akses kanvas 2D untuk menata posisi backdrop, standing flowers, dan ornamen pelaminan sesuai lebar paket ini (<strong class="text-[#C5A265]">{{ currentPackage.stageWidth }}</strong>).
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- ================= RIGHT COLUMN (7 Cols): OVERVIEW, INCLUSIONS & CTA ================= -->
        <div class="lg:col-span-7 space-y-6 sm:space-y-8">

          <!-- Price & DP Info Card -->
          <div class="p-6 sm:p-7 rounded-3xl bg-[#0E131B]/95 border border-white/10 shadow-xl backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p class="text-xs uppercase tracking-wider text-stone-400 font-medium mb-1">
                Total Biaya Paket
              </p>
              <p class="font-serif text-3xl sm:text-4xl font-bold text-[#DFBA73] tracking-tight">
                {{ formatPrice(currentPackage.price) }}
              </p>
              <p class="text-[11px] text-stone-400 mt-1">
                Sudah termasuk instalasi, transportasi area Yogyakarta, &amp; pembongkaran.
              </p>
            </div>

            <!-- Booking DP Pill Badge -->
            <div class="sm:text-right shrink-0">
              <span class="inline-block px-3.5 py-1.5 rounded-full bg-[#700B11]/80 border border-[#941A29] text-xs font-semibold text-white tracking-wide shadow-sm">
                DP Flat Rp 1.000.000
              </span>
              <p class="text-[11px] text-stone-400 mt-1.5">
                Batas unggah bukti 24 jam
              </p>
            </div>
          </div>

          <!-- Description Section -->
          <div
            v-if="currentPackage.description && currentPackage.description.trim() !== (currentPackage.inclusions || []).join('\n').trim()"
            class="space-y-2.5"
          >
            <h2 class="font-serif text-xl sm:text-2xl text-white font-medium">
              Deskripsi Paket
            </h2>
            <p class="text-xs sm:text-sm text-stone-300 leading-relaxed font-light whitespace-pre-line">
              {{ currentPackage.description }}
            </p>
          </div>

          <!-- Inclusions & Facility List (Grid Checklist) -->
          <div v-if="(currentPackage.inclusions || []).length > 0" class="space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="font-serif text-xl sm:text-2xl text-white font-medium">
                {{ currentPackage.category === 'catering' ? 'Daftar Menu &amp; Isi Paket' : 'Kelengkapan &amp; Fasilitas Paket' }}
              </h2>
              <span class="text-xs text-[#C5A265] font-medium">
                {{ (currentPackage.inclusions || []).length }} Item Termasuk
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                v-for="(item, idx) in currentPackage.inclusions"
                :key="idx"
                class="p-3.5 rounded-2xl bg-[#141A24]/70 border border-white/5 hover:border-[#C5A265]/40 transition-colors flex items-start gap-3 text-xs sm:text-[13px] text-stone-200"
              >
                <!-- Golden Checkmark -->
                <div class="w-5 h-5 rounded-full bg-[#DFBA73]/20 border border-[#DFBA73]/50 text-[#DFBA73] flex items-center justify-center shrink-0 mt-0.5">
                  <svg class="w-3 h-3 fill-current" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
                  </svg>
                </div>
                <span class="leading-relaxed">{{ item }}</span>
              </div>
            </div>
          </div>

          <!-- Action Buttons (Pesan Sekarang, Konsultasi WhatsApp, Kembali) -->
          <div class="pt-4 border-t border-white/10 space-y-3">
            <div class="flex flex-col sm:flex-row items-center gap-3.5">
              <!-- Primary CTA: Pesan Paket Ini -->
              <router-link
                :to="bookingUrl"
                class="w-full sm:flex-1 py-3.5 px-8 rounded-full bg-gradient-to-r from-[#700B11] to-[#8C1B25] hover:from-[#851019] hover:to-[#A31F2E] text-white font-semibold text-xs sm:text-sm tracking-wider uppercase text-center transition-all duration-300 shadow-[0_4px_24px_rgba(112,11,17,0.55)] hover:shadow-[0_8px_32px_rgba(112,11,17,0.7)] hover:scale-[1.02] active:scale-[0.98] border border-[#941A29]/70 flex items-center justify-center gap-2"
              >
                <svg class="w-4 h-4 fill-none stroke-current" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <span>Pesan Paket Ini Sekarang</span>
              </router-link>

              <!-- Secondary CTA: Konsultasi WhatsApp -->
              <a
                :href="whatsappConsultUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="w-full sm:w-auto py-3.5 px-6 rounded-full border border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white font-medium text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-sm"
              >
                <svg class="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M9.53 7.62C9.36 7.62 9.09 7.68 8.87 7.92C8.64 8.16 8.03 8.73 8.03 9.9C8.03 11.07 8.89 12.2 9.01 12.36C9.13 12.52 10.7 14.94 13.1 15.97C13.67 16.22 14.12 16.37 14.46 16.48C15.03 16.66 15.55 16.63 15.97 16.57C16.43 16.5 17.39 15.99 17.59 15.42C17.79 14.86 17.79 14.37 17.73 14.27C17.67 14.18 17.51 14.12 17.27 14C17.03 13.89 15.84 13.3 15.62 13.22C15.4 13.14 15.24 13.1 15.08 13.34C14.92 13.58 14.46 14.12 14.32 14.27C14.18 14.43 14.04 14.45 13.8 14.33C13.56 14.22 12.78 13.96 11.86 13.14C11.14 12.5 10.66 11.71 10.52 11.47C10.38 11.23 10.5 11.1 10.62 10.98C10.73 10.87 10.87 10.69 11 10.54C11.12 10.38 11.16 10.27 11.24 10.11C11.32 9.95 11.28 9.81 11.22 9.69C11.16 9.57 10.7 8.44 10.51 7.98C10.32 7.53 10.13 7.59 9.98 7.58C9.84 7.58 9.68 7.62 9.53 7.62Z"/>
                </svg>
                <span>Konsultasi</span>
              </a>
            </div>

            <!-- Back to Catalog Link -->
            <div class="text-center pt-2">
              <router-link
                :to="catalogBackUrl"
                class="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-[#C5A265] transition-colors"
              >
                <span>â† Kembali ke Katalog {{ catalogBackTitle }}</span>
              </router-link>
            </div>
          </div>

        </div>

      </div>
    </section>

    <!-- 3. RELATED PACKAGES SECTION (Rekomendasi Paket Lainnya) -->
    <section v-if="relatedPackages.length > 0" class="relative w-full py-16 sm:py-20 border-t border-white/10 bg-[#120E0D]/60">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <!-- Section Header -->
        <div class="text-center mb-10 sm:mb-12">
          <div class="inline-flex items-center justify-center gap-3 mb-2.5">
            <span class="w-8 sm:w-12 h-[1px] bg-[#C5A265]"></span>
            <span class="text-[10px] sm:text-xs uppercase tracking-[0.28em] text-[#C5A265] font-semibold drop-shadow">
              REKOMENDASI LAINNYA
            </span>
            <span class="w-8 sm:w-12 h-[1px] bg-[#C5A265]"></span>
          </div>

          <h2 class="font-serif text-2xl sm:text-3xl md:text-4xl text-white font-normal">
            Pilihan Paket Menarik Lainnya
          </h2>
          <p class="text-xs sm:text-sm text-stone-400 font-light mt-2">
            Bandingkan dengan paket dekorasi lainnya untuk menemukan yang paling pas untuk hari bahagia Anda.
          </p>
        </div>

        <!-- 3 Related Cards Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div
            v-for="relPkg in relatedPackages"
            :key="relPkg.slug"
            class="rounded-2xl overflow-hidden bg-[#0F0D0C] border border-[#2B231D] hover:border-[#C5A265]/50 transition-all duration-300 flex flex-col group shadow-lg hover:-translate-y-1"
          >
            <!-- Image Aspect 4:3 -->
            <div class="w-full aspect-[4/3] overflow-hidden relative bg-black/40">
              <img
                :src="relPkg.image"
                :alt="relPkg.name"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span class="absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#700B11]/90 text-white border border-[#941A29]/60">
                {{ relPkg.stageWidth }}
              </span>
            </div>

            <div class="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <p class="text-[10px] font-bold tracking-[0.2em] uppercase text-[#C5A265] mb-1">
                  {{ relPkg.tagline }}
                </p>
                <h3 class="font-serif text-lg font-medium text-white group-hover:text-[#E6CA65] transition-colors">
                  {{ relPkg.name }}
                </h3>
                <p class="text-sm font-bold text-[#DFBA73] mt-1">
                  {{ formatPrice(relPkg.price) }}
                </p>
                <p class="text-xs text-stone-400 font-light mt-2 line-clamp-2">
                  {{ relPkg.description }}
                </p>
              </div>

              <div class="flex items-center gap-2 pt-2 border-t border-white/5">
                <router-link
                  :to="`/paket/${relPkg.slug}`"
                  class="flex-1 py-2 px-3 rounded-full border border-white/20 hover:border-[#C5A265] text-stone-200 hover:text-white text-xs font-medium text-center transition-all flex items-center justify-center gap-1"
                >
                  <span>Lihat Detail</span>
                  <span>â†’</span>
                </router-link>

                <router-link
                  :to="`/booking/${relPkg.slug}`"
                  class="w-8 h-8 rounded-xl bg-gradient-to-br from-[#8C1826] to-[#700B11] hover:from-[#A82031] text-white flex items-center justify-center shadow-md hover:scale-105 transition-all"
                  title="Pesan Paket Ini"
                >
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </router-link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. SERVICE VALUES SECTION (Mengapa Kalila?) -->
    <section class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Feature 1 -->
        <div class="p-6 rounded-2xl bg-[#0E131B]/90 border border-white/10 text-center space-y-3">
          <div class="w-12 h-12 rounded-full bg-[#700B11]/30 border border-[#C5A265]/40 text-[#C5A265] flex items-center justify-center mx-auto text-xl">
            ðŸŒ¸
          </div>
          <h3 class="font-serif text-lg text-white font-medium">Bunga Segar &amp; Ornamen Premium</h3>
          <p class="text-xs text-stone-400 font-light leading-relaxed">
            Kombinasi bunga segar berkualitas tinggi serta ornamen backdrop modern yang kokoh dan estetik.
          </p>
        </div>

        <!-- Feature 2 -->
        <div class="p-6 rounded-2xl bg-[#0E131B]/90 border border-white/10 text-center space-y-3">
          <div class="w-12 h-12 rounded-full bg-[#700B11]/30 border border-[#C5A265]/40 text-[#C5A265] flex items-center justify-center mx-auto text-xl">
            â°
          </div>
          <h3 class="font-serif text-lg text-white font-medium">Ketepatan Waktu &amp; Tim Profesional</h3>
          <p class="text-xs text-stone-400 font-light leading-relaxed">
            Instalasi selesai tepat waktu sebelum acara dimulai dengan pengawasan ketat tim dekorasi ahli.
          </p>
        </div>

        <!-- Feature 3 -->
        <div class="p-6 rounded-2xl bg-[#0E131B]/90 border border-white/10 text-center space-y-3">
          <div class="w-12 h-12 rounded-full bg-[#700B11]/30 border border-[#C5A265]/40 text-[#C5A265] flex items-center justify-center mx-auto text-xl">
            ðŸŽ¨
          </div>
          <h3 class="font-serif text-lg text-white font-medium">Fleksibilitas Konsep Adat &amp; Modern</h3>
          <p class="text-xs text-stone-400 font-light leading-relaxed">
            Bebas menyesuaikan warna bunga dan konsep adat (Jawa, Sunda, Minang) atau konsep modern minimalis.
          </p>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <Footer />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import api from "../services/api";
import Navbar from "../components/common/Navbar.vue";
import Footer from "../components/common/Footer.vue";

// Background Assets
import HeroBg from "../assets/dekor-package-bg.png";

// Real Images for 8 Decoration Packages
import imgEconomy from "../assets/dekor/economy-wedding.png";
import imgDahlia from "../assets/dekor/dahlia-wedding.png";
import imgRose from "../assets/dekor/rose-wedding.png";
import imgAmaryllis from "../assets/dekor/amaryllis-wedding.png";
import imgSunflower from "../assets/dekor/sunflower-wedding.png";
import imgEdelweiss from "../assets/dekor/edelweiss-wedding.png";
import imgBougainvillea from "../assets/dekor/bougainvillea-wedding.png";
import imgCustom from "../assets/dekor/custom-package.png";

// Catering & Wedding Banner Images
import HeroCateringBg from "../assets/catering/catering-hero-clean.png";
import WeddingHeroBg from "../assets/wedding-hero-clean.png";

const route = useRoute();
const adminPhone = ref("628156870982");

// State Database API (MongoDB)
const dbPackage = ref(null);
const dbRelated = ref([]);
const loading = ref(true);

const resolvePackageImage = (pkg) => {
  if (pkg.images && pkg.images.length > 0 && pkg.images[0].url) {
    return pkg.images[0].url;
  }
  const lower = (pkg.name || '').toLowerCase();
  if (lower.includes('economy')) return imgEconomy;
  if (lower.includes('dahlia')) return imgDahlia;
  if (lower.includes('rose')) return imgRose;
  if (lower.includes('amaryllis')) return imgAmaryllis;
  if (lower.includes('sunflower')) return imgSunflower;
  if (lower.includes('edelweiss')) return imgEdelweiss;
  if (lower.includes('bougainvillea')) return imgBougainvillea;
  if (pkg.category === 'catering') return HeroCateringBg;
  if (pkg.category === 'wedding') return WeddingHeroBg;
  return imgCustom;
};

const formatStageWidth = (pkg) => {
  if (pkg.category === 'dekor' && pkg.decorWidthCm) {
    const meter = pkg.decorWidthCm / 100;
    return `${meter} Meter`;
  }
  if (pkg.category === 'catering') {
    if (pkg.cateringType === 'stall') return 'Stall / Gubukan';
    if (pkg.cateringType === 'nasi_box') return 'Nasi Box / Kotak';
    if (pkg.cateringType === 'prasmanan') return 'Prasmanan / Pax';
  }
  if (pkg.servingTypeOrCapacity) {
    return pkg.servingTypeOrCapacity;
  }
  if (pkg.category === 'catering') return 'Prasmanan / Pax';
  if (pkg.category === 'wedding') return 'All-in Venue';
  return 'Fleksibel Venue';
};

const fetchPackageDetail = async () => {
  const param = route.params.id;
  if (!param) return;

  loading.value = true;
  try {
    const res = await api.get(`/packages/${param}`);
    const item = res?.data?.data?.package || res?.data?.package;
    if (item) {
      dbPackage.value = item;

      // Ambil rekomendasi paket terkait kategori yang sama dari API
      try {
        const relRes = await api.get(`/packages?category=${item.category}&limit=4`);
        const relItems =
          relRes?.data?.data?.items ||
          relRes?.data?.items ||
          (Array.isArray(relRes?.data?.data) ? relRes.data.data : []);

        if (Array.isArray(relItems)) {
          dbRelated.value = relItems
            .filter((p) => p._id !== item._id && p.slug !== item.slug)
            .slice(0, 3)
            .map((p) => ({
              id: p._id,
              name: p.name,
              slug: p.slug || p._id,
              tagline: p.tagline || (p.category ? `${p.category.toUpperCase()} PACKAGE` : 'WEDDING PACKAGE'),
              price: p.price || 0,
              stageWidth: formatStageWidth(p),
              description: p.description || '',
              image: resolvePackageImage(p),
              category: p.category,
            }));
        }
      } catch (relErr) {
        console.warn('Gagal memuat rekomendasi paket terkait:', relErr);
      }
    }
  } catch (err) {
    console.warn('Gagal memuat detail paket dari API, menggunakan fallback katalog:', err?.message);
    dbPackage.value = null;
  } finally {
    loading.value = false;
  }
};

onMounted(async () => {
  fetchPackageDetail();
  try {
    const sRes = await fetch("/api/settings");
    if (sRes.ok) {
      const sJson = await sRes.json();
      if (sJson?.data?.adminWhatsapp) adminPhone.value = sJson.data.adminWhatsapp;
    }
  } catch {
    // Gunakan nomor default bila gagal
  }
});

watch(
  () => route.params.id,
  (newId) => {
    if (newId) {
      fetchPackageDetail();
    }
  }
);

// Determine Current Package purely from MongoDB API
const currentPackage = computed(() => {
  if (dbPackage.value) {
    const p = dbPackage.value;
    return {
      id: p._id,
      name: p.name,
      slug: p.slug || p._id,
      category: p.category || 'dekor',
      tagline: p.tagline || (p.category === 'dekor' ? 'DEKORASI WEDDING' : `${(p.category || 'PAKET').toUpperCase()} PACKAGE`),
      badge: p.badge || '',
      price: p.price || 0,
      stageWidth: formatStageWidth(p),
      floralComposition: p.floralComposition || 'Fresh & Artificial',
      lightingAmbiance: p.lightingAmbiance || 'Full Spot & Warm Ambiance',
      description: p.description || '',
      inclusions: Array.isArray(p.inclusions) ? p.inclusions : [],
      image: resolvePackageImage(p),
    };
  }
  return {
    id: '',
    name: loading.value ? 'Memuat Paket...' : 'Paket Tidak Ditemukan',
    slug: '',
    category: 'dekor',
    tagline: 'DETAIL PAKET',
    badge: '',
    price: 0,
    stageWidth: '-',
    floralComposition: '-',
    lightingAmbiance: '-',
    description: '',
    inclusions: [],
    image: imgCustom,
  };
});

// Related packages purely from MongoDB API
const relatedPackages = computed(() => {
  return dbRelated.value || [];
});

// Currency Formatter
const formatPrice = (val) => {
  if (!val || val === 0) return "Rp 0.000.000 (Konsultasi)";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);
};

// Booking URL with auto-selected package
const bookingUrl = computed(() => {
  return `/booking/${currentPackage.value.slug}?category=${currentPackage.value.category}`;
});

// WhatsApp Consultation URL with pre-filled message
const whatsappConsultUrl = computed(() => {
  const priceStr = currentPackage.value.price > 0 ? ` (${formatPrice(currentPackage.value.price)})` : "";
  const msg = `Halo admin Kalila Catering & Dekorasi, saya ingin berkonsultasi mengenai ${currentPackage.value.name}${priceStr}.`;
  return `https://wa.me/${adminPhone.value}?text=${encodeURIComponent(msg)}`;
});

// Breadcrumb back links
const catalogBackUrl = computed(() => {
  if (currentPackage.value.category === "catering") return "/katalog/catering";
  if (currentPackage.value.category === "wedding") return "/katalog/wedding";
  return "/katalog";
});

const catalogBackTitle = computed(() => {
  if (currentPackage.value.category === "catering") return "Paket Catering";
  if (currentPackage.value.category === "wedding") return "Paket Wedding";
  return "Paket Dekorasi";
});
</script>

<style scoped>
/* Scoped styles */
</style>
