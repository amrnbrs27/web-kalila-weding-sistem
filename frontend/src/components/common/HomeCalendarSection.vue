<template>
  <section
    id="home-availability-calendar"
    class="relative py-16 sm:py-20 bg-[#151314] overflow-hidden border-t border-white/5"
  >
    <!-- Ambient Editorial Lighting -->
    <div
      class="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[720px] h-[300px] bg-gradient-to-b from-[#D4AF6B]/10 via-[#D4AF6B]/5 to-transparent blur-[110px]"
    ></div>

    <div class="relative z-10 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
      <div
        class="relative rounded-[28px] bg-gradient-to-b from-[#1D1B1C] to-[#121112] border border-white/10 p-6 sm:p-10 lg:p-14 shadow-[0_30px_90px_rgba(0,0,0,0.7)] overflow-hidden"
      >
        <!-- Subtle Top Hairline Highlight -->
        <div
          class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#DFBA73]/50 to-transparent"
        ></div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <!-- LEFT COLUMN: EDITORIAL TITLE, SECOND TEXT & CATEGORY SWITCHER -->
          <div class="lg:col-span-5 text-center lg:text-left">
            <div
              class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md mb-5"
            >
              <span class="w-2 h-2 rounded-full bg-[#DFBA73]"></span>
              <span class="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#DFBA73]">
                Kalila Live Schedule
              </span>
            </div>

            <h2
              class="font-serif text-3xl sm:text-4xl lg:text-[44px] font-normal text-white tracking-tight leading-[1.12] mb-4"
            >
              Cek Ketersediaan
              <span class="block italic text-[#DFBA73] mt-1">Tanggal Acara Anda</span>
            </h2>

            <p class="text-sm sm:text-[15px] text-gray-400 font-light leading-relaxed mb-7 max-w-lg mx-auto lg:mx-0">
              Pantau jadwal yang masih tersedia maupun tanggal yang sudah diblokir admin secara real-time sebelum menentukan hari bahagia Anda.
            </p>

            <!-- Category Selector Pills -->
            <div class="mb-7">
              <span class="block text-[10px] uppercase tracking-[0.2em] text-stone-400 font-semibold mb-2.5">
                Pilih Layanan
              </span>
              <div class="inline-flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <button
                  v-for="cat in categoryOptions"
                  :key="cat.value"
                  type="button"
                  @click="selectedCategory = cat.value"
                  class="px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer"
                  :class="
                    selectedCategory === cat.value
                      ? 'bg-[#700B11] text-white border border-[#8C1B25] shadow-[0_4px_14px_rgba(112,11,17,0.45)]'
                      : 'bg-white/[0.04] text-stone-300 border border-white/10 hover:border-[#DFBA73]/50 hover:text-white'
                  "
                >
                  {{ cat.label }}
                </button>
              </div>
            </div>

            <!-- Legend Summary -->
            <div class="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-stone-300 mb-8">
              <span class="inline-flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                Tersedia
              </span>
              <span class="inline-flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                Diblokir / Penuh
              </span>
              <span class="inline-flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-stone-600"></span>
                Sudah Lewat
              </span>
            </div>

            <!-- CTA Button -->
            <div class="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
              <router-link
                to="/booking"
                class="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#D4AF6B] hover:bg-[#E2BE7A] text-[#111111] text-xs sm:text-[13px] font-bold tracking-wide transition-all shadow-[0_10px_30px_rgba(212,175,107,0.3)] hover:scale-[1.02] active:scale-95"
              >
                <span>Booking Tanggal Sekarang</span>
                <svg class="w-4 h-4 stroke-[2.2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              </router-link>
            </div>
          </div>

          <!-- RIGHT COLUMN: FRAMED COMPACT CALENDAR WINDOW -->
          <div class="lg:col-span-7">
            <div
              class="rounded-2xl bg-[#0D0C0D] border border-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden"
            >
              <!-- Window Top Bar -->
              <div class="px-4 sm:px-5 py-3 bg-[#141314] border-b border-white/10 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full bg-[#DFBA73]"></span>
                  <span class="text-xs font-semibold text-stone-200">
                    Kalender {{ categoryLabel }}
                  </span>
                </div>

                <!-- Month Switcher -->
                <div class="inline-flex items-center gap-1.5 bg-[#1D1B1C] border border-white/10 rounded-full px-1.5 py-0.5">
                  <button
                    type="button"
                    @click="changeMonth(-1)"
                    class="w-7 h-7 rounded-full hover:bg-white/10 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Bulan sebelumnya"
                  >
                    ‹
                  </button>
                  <span class="text-xs font-semibold text-white min-w-[115px] text-center">
                    {{ monthLabel }}
                  </span>
                  <button
                    type="button"
                    @click="changeMonth(1)"
                    class="w-7 h-7 rounded-full hover:bg-white/10 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Bulan berikutnya"
                  >
                    ›
                  </button>
                </div>
              </div>

              <!-- Calendar Body -->
              <div class="p-4 sm:p-5">
                <div v-if="loading" class="py-14 text-center">
                  <div class="inline-block animate-spin rounded-full h-7 w-7 border-t-2 border-b-2 border-[#DFBA73]"></div>
                  <p class="mt-2 text-xs text-stone-400">Memuat jadwal...</p>
                </div>

                <div v-else>
                  <!-- Weekday Headers -->
                  <div class="grid grid-cols-7 gap-1.5 mb-1.5 text-center">
                    <span
                      v-for="day in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']"
                      :key="day"
                      class="text-[10px] font-semibold uppercase tracking-wider text-[#DFBA73]/80 py-1"
                    >
                      {{ day }}
                    </span>
                  </div>

                  <!-- Days Grid -->
                  <div class="grid grid-cols-7 gap-1.5">
                    <div
                      v-for="n in leadingEmptyDays"
                      :key="'empty-' + n"
                      class="h-11 sm:h-12 rounded-lg bg-white/[0.02] border border-white/[0.03]"
                    ></div>

                    <button
                      v-for="item in calendarDays"
                      :key="item.date"
                      type="button"
                      @click="selectedDay = item"
                      class="h-11 sm:h-12 rounded-lg border p-1 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer"
                      :class="[
                        selectedDay?.date === item.date ? 'ring-2 ring-[#DFBA73]' : '',
                        item.isPast
                          ? 'bg-white/[0.02] border-white/5 text-stone-600'
                          : !item.available
                            ? 'bg-red-950/40 border-red-500/40 text-red-200 hover:border-red-400'
                            : 'bg-[#161415] border-white/10 text-stone-100 hover:border-[#DFBA73]/60 hover:bg-[#1E1A17]'
                      ]"
                    >
                      <span class="text-xs font-semibold leading-none">{{ item.dayNumber }}</span>
                      <span
                        v-if="!item.isPast"
                        class="w-1.5 h-1.5 rounded-full"
                        :class="item.available ? 'bg-emerald-400' : 'bg-red-500'"
                      ></span>
                    </button>
                  </div>

                  <!-- Selected Date Info Bar -->
                  <div
                    v-if="selectedDay"
                    class="mt-4 p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    :class="
                      selectedDay.isPast
                        ? 'bg-stone-900/60 border-white/10'
                        : selectedDay.available
                          ? 'bg-emerald-950/25 border-emerald-500/30'
                          : 'bg-red-950/25 border-red-500/30'
                    "
                  >
                    <div class="flex items-center gap-2.5">
                      <span
                        class="w-2.5 h-2.5 rounded-full shrink-0"
                        :class="selectedDay.isPast ? 'bg-stone-500' : selectedDay.available ? 'bg-emerald-400' : 'bg-red-500'"
                      ></span>
                      <div>
                        <p class="text-xs font-semibold text-white">
                          {{ formatDateIndo(selectedDay.date) }}
                        </p>
                        <p class="text-[11px] text-stone-300">
                          <template v-if="selectedDay.isPast">Tanggal ini sudah lewat.</template>
                          <template v-else-if="selectedDay.available">
                            Tersedia untuk pemesanan layanan {{ categoryLabel }}.
                          </template>
                          <template v-else>
                            Tidak tersedia ({{ (selectedDay.status === 'diblokir' || selectedDay.status === 'blocked') ? 'Diblokir oleh Admin' : 'Slot Acara Penuh' }}).
                          </template>
                        </p>
                      </div>
                    </div>

                    <router-link
                      v-if="!selectedDay.isPast && selectedDay.available"
                      to="/booking"
                      class="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#700B11] hover:bg-[#881219] text-white text-[11px] font-medium border border-[#8C1B25] transition-all self-start sm:self-auto shrink-0"
                    >
                      <span>Pesan</span>
                      <span>→</span>
                    </router-link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import bookingApi from "../../api/booking";

const categoryOptions = [
  { value: "dekor", label: "Dekorasi" },
  { value: "catering", label: "Catering" },
  { value: "wedding", label: "Wedding" },
];
const selectedCategory = ref("dekor");

const categoryLabel = computed(() => {
  if (selectedCategory.value === "catering") return "Catering";
  if (selectedCategory.value === "wedding") return "Wedding";
  return "Dekorasi";
});

const now = new Date();
const currentYear = ref(now.getFullYear());
const currentMonth = ref(now.getMonth());
const availabilityList = ref([]);
const loading = ref(false);
const selectedDay = ref(null);

const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const monthStr = computed(() => {
  return `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, "0")}`;
});

const monthLabel = computed(() => {
  return new Date(currentYear.value, currentMonth.value, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
});

const leadingEmptyDays = computed(() => {
  return new Date(currentYear.value, currentMonth.value, 1).getDay();
});

const calendarDays = computed(() => {
  const daysInMonth = new Date(currentYear.value, currentMonth.value + 1, 0).getDate();
  const availMap = new Map(availabilityList.value.map((d) => [d.date, d]));
  const result = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${monthStr.value}-${String(day).padStart(2, "0")}`;
    const info = availMap.get(date);
    const isPast = date < todayStr;
    const status = info?.status || "tersedia";
    const available = isPast
      ? false
      : info
        ? info.available !== false && status !== "diblokir" && status !== "blocked" && status !== "penuh" && status !== "full"
        : true;
    result.push({
      date,
      dayNumber: day,
      status,
      available,
      isPast,
    });
  }
  return result;
});

const fetchAvailability = async () => {
  loading.value = true;
  selectedDay.value = null;
  try {
    const res = await bookingApi.checkAvailability(selectedCategory.value, monthStr.value);
    availabilityList.value = Array.isArray(res?.data) ? res.data : [];
  } catch {
    availabilityList.value = [];
  } finally {
    loading.value = false;
  }
};

const changeMonth = (delta) => {
  const next = new Date(currentYear.value, currentMonth.value + delta, 1);
  currentYear.value = next.getFullYear();
  currentMonth.value = next.getMonth();
};

const formatDateIndo = (dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

watch([monthStr, selectedCategory], () => {
  fetchAvailability();
});

onMounted(() => {
  fetchAvailability();
});
</script>
