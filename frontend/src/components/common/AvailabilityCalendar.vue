<template>
  <section class="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
    <div class="rounded-3xl bg-[#0F0D0C] border border-[#C5A265]/25 p-5 sm:p-8 shadow-[0_16px_48px_rgba(0,0,0,0.55)]">
      <!-- Calendar Header -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-6 border-b border-white/10">
        <div>
          <span class="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-[#C5A265] font-semibold block mb-1">
            KALENDER KETERSEDIAAN
          </span>
          <h2 class="font-serif text-2xl sm:text-3xl text-white font-normal">
            Jadwal &amp; Tanggal Tersedia
          </h2>
          <p class="text-xs sm:text-sm text-stone-400 font-light mt-1">
            Periksa tanggal yang masih tersedia atau sudah diblokir sebelum melakukan pemesanan.
          </p>
        </div>

        <!-- Month Switcher + Category Selector + Legend -->
        <div class="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 flex-wrap">
          <!-- Optional Category Selector (for Home) -->
          <div
            v-if="showCategorySelector"
            class="inline-flex items-center gap-1 bg-[#161210] border border-white/15 rounded-full p-1 self-start sm:self-auto"
          >
            <button
              v-for="cat in categoryOptions"
              :key="cat.value"
              type="button"
              @click="selectedCategory = cat.value"
              class="px-3.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer"
              :class="
                selectedCategory === cat.value
                  ? 'bg-[#700B11] text-white shadow'
                  : 'text-stone-400 hover:text-white'
              "
            >
              {{ cat.label }}
            </button>
          </div>

          <!-- Legend -->
          <div class="flex flex-wrap items-center gap-3 text-[11px] text-stone-300">
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              Tersedia
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-red-500"></span>
              Diblokir / Penuh
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-stone-600"></span>
              Lewat
            </span>
          </div>

          <!-- Month Controls -->
          <div class="inline-flex items-center gap-2 bg-[#161210] border border-white/15 rounded-full px-2 py-1 self-start sm:self-auto">
            <button
              type="button"
              @click="changeMonth(-1)"
              class="w-8 h-8 rounded-full hover:bg-white/10 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Bulan sebelumnya"
            >
              ‹
            </button>
            <span class="text-xs sm:text-sm font-semibold text-white min-w-[130px] text-center">
              {{ monthLabel }}
            </span>
            <button
              type="button"
              @click="changeMonth(1)"
              class="w-8 h-8 rounded-full hover:bg-white/10 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Bulan berikutnya"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="py-12 text-center">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#C5A265]"></div>
        <p class="mt-2.5 text-xs text-stone-400">Memuat jadwal ketersediaan...</p>
      </div>

      <!-- Calendar Grid -->
      <div v-else>
        <!-- Weekday Headers -->
        <div class="grid grid-cols-7 gap-2 mb-2 text-center">
          <span
            v-for="day in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']"
            :key="day"
            class="text-[11px] font-semibold uppercase tracking-wider text-[#C5A265]/80 py-1"
          >
            {{ day }}
          </span>
        </div>

        <!-- Days -->
        <div class="grid grid-cols-7 gap-1.5 sm:gap-2">
          <!-- Leading Empty Cells -->
          <div
            v-for="n in leadingEmptyDays"
            :key="'empty-' + n"
            class="h-14 sm:h-16 rounded-xl bg-[#161210]/30 border border-white/[0.03]"
          ></div>

          <!-- Actual Month Dates -->
          <button
            v-for="item in calendarDays"
            :key="item.date"
            type="button"
            @click="selectedDay = item"
            class="h-14 sm:h-16 rounded-xl border p-1.5 sm:p-2 flex flex-col items-center justify-between transition-all cursor-pointer"
            :class="[
              selectedDay?.date === item.date ? 'ring-2 ring-[#DFBA73]' : '',
              item.isPast
                ? 'bg-[#161210]/40 border-white/5 text-stone-600'
                : !item.available
                  ? 'bg-red-950/35 border-red-500/40 text-red-200 hover:border-red-400'
                  : 'bg-[#161210] border-white/10 text-stone-100 hover:border-[#C5A265]/60 hover:bg-[#1E1915]'
            ]"
          >
            <span class="text-xs sm:text-sm font-semibold leading-none">{{ item.dayNumber }}</span>
            <span
              v-if="!item.isPast"
              class="text-[9px] sm:text-[10px] font-medium px-1.5 py-0.5 rounded-full leading-none truncate max-w-full"
              :class="item.available ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/25 text-red-300'"
            >
              {{ item.available ? 'Tersedia' : ((item.status === 'diblokir' || item.status === 'blocked') ? 'Diblokir' : 'Penuh') }}
            </span>
            <span v-else class="text-[9px] text-stone-600 leading-none">-</span>
          </button>
        </div>

        <!-- Selected Date Info Bar -->
        <div
          v-if="selectedDay"
          class="mt-5 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          :class="
            selectedDay.isPast
              ? 'bg-stone-900/60 border-white/10'
              : selectedDay.available
                ? 'bg-emerald-950/25 border-emerald-500/30'
                : 'bg-red-950/25 border-red-500/30'
          "
        >
          <div class="flex items-center gap-3">
            <span
              class="w-3 h-3 rounded-full shrink-0"
              :class="selectedDay.isPast ? 'bg-stone-500' : selectedDay.available ? 'bg-emerald-400' : 'bg-red-500'"
            ></span>
            <div>
              <p class="text-xs sm:text-sm font-semibold text-white">
                {{ formatDateIndo(selectedDay.date) }}
              </p>
              <p class="text-[11px] sm:text-xs text-stone-300">
                <template v-if="selectedDay.isPast">Tanggal ini sudah lewat.</template>
                <template v-else-if="selectedDay.available">
                  Tanggal tersedia untuk pemesanan paket {{ categoryLabel }}.
                </template>
                <template v-else>
                  Tanggal ini tidak tersedia ({{ (selectedDay.status === 'diblokir' || selectedDay.status === 'blocked') ? 'Diblokir oleh Admin' : 'Slot Acara Penuh' }}).
                </template>
              </p>
            </div>
          </div>

          <router-link
            v-if="!selectedDay.isPast && selectedDay.available"
            to="/booking"
            class="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#700B11] hover:bg-[#881219] text-white text-xs font-medium border border-[#8C1B25] transition-all self-start sm:self-auto shrink-0"
          >
            <span>Pesan Tanggal Ini</span>
            <span>→</span>
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import bookingApi from "../../api/booking";

const props = defineProps({
  category: {
    type: String,
    default: "dekor",
  },
  showCategorySelector: {
    type: Boolean,
    default: false,
  },
});

const categoryOptions = [
  { value: "dekor", label: "Dekorasi" },
  { value: "catering", label: "Catering" },
  { value: "wedding", label: "Wedding" },
];
const selectedCategory = ref(props.category || "dekor");

const categoryLabel = computed(() => {
  if (selectedCategory.value === "catering") return "catering";
  if (selectedCategory.value === "wedding") return "wedding";
  return "dekorasi";
});

const now = new Date();
const currentYear = ref(now.getFullYear());
const currentMonth = ref(now.getMonth()); // 0-indexed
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
