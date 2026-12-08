<template>
  <div ref="wrapperRef" class="relative w-full">
    <!-- Trigger Field -->
    <button
      :id="inputId"
      type="button"
      @click="toggleOpen"
      class="w-full px-4 py-3 rounded-xl sm:rounded-2xl bg-[#18202C] border text-left text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer"
      :class="[
        isOpen ? 'border-[#C5A265]' : 'border-white/10 hover:border-[#C5A265]/50',
        selectedUnavailableMessage ? 'border-red-500/70' : '',
        modelValue ? 'text-white' : 'text-stone-500'
      ]"
    >
      <span class="truncate">
        {{ modelValue ? formatDateIndo(modelValue) : placeholder }}
      </span>
      <svg class="w-4 h-4 text-[#C5A265] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
      </svg>
    </button>

    <!-- Warning if selected date is blocked/full -->
    <p v-if="selectedUnavailableMessage" class="mt-1.5 text-[11px] text-red-400 flex items-center gap-1">
      <span>⚠️</span>
      <span>{{ selectedUnavailableMessage }}</span>
    </p>

    <!-- Dropdown Calendar Popover -->
    <div
      v-if="isOpen"
      class="absolute z-50 left-0 right-0 sm:right-auto sm:w-[340px] mt-2 rounded-2xl bg-[#131924] border border-[#C5A265]/40 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl"
    >
      <!-- Header Month Navigation -->
      <div class="flex items-center justify-between mb-3">
        <button
          type="button"
          @click="changeMonth(-1)"
          class="w-8 h-8 rounded-full bg-[#1C2433] border border-white/10 hover:border-[#C5A265] text-stone-300 hover:text-[#DFBA73] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Bulan sebelumnya"
        >
          ‹
        </button>
        <span class="text-xs sm:text-sm font-semibold text-white capitalize">
          {{ monthLabel }}
        </span>
        <button
          type="button"
          @click="changeMonth(1)"
          class="w-8 h-8 rounded-full bg-[#1C2433] border border-white/10 hover:border-[#C5A265] text-stone-300 hover:text-[#DFBA73] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Bulan berikutnya"
        >
          ›
        </button>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="py-10 text-center">
        <div class="inline-block animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-[#C5A265]"></div>
        <p class="mt-2 text-[11px] text-stone-400">Memuat jadwal kalender...</p>
      </div>

      <template v-else>
        <!-- Weekday Headers -->
        <div class="grid grid-cols-7 gap-1 mb-1.5 text-center">
          <span
            v-for="day in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']"
            :key="day"
            class="text-[10px] font-semibold uppercase text-[#C5A265]/80 py-1"
          >
            {{ day }}
          </span>
        </div>

        <!-- Calendar Days -->
        <div class="grid grid-cols-7 gap-1">
          <div
            v-for="n in leadingEmptyDays"
            :key="'empty-' + n"
            class="h-10 rounded-lg bg-black/15"
          ></div>

          <button
            v-for="item in calendarDays"
            :key="item.date"
            type="button"
            :disabled="item.isPast || !item.available"
            :title="item.isPast ? 'Tanggal sudah lewat' : item.available ? 'Tersedia - Klik untuk pilih' : (item.isBlocked ? 'Diblokir oleh Admin' : 'Slot Acara Penuh')"
            @click="selectDate(item)"
            class="h-10 rounded-lg border text-[11px] font-medium flex flex-col items-center justify-center transition-all relative"
            :class="[
              modelValue === item.date
                ? 'bg-[#C5A265] text-black border-[#DFBA73] font-bold shadow-[0_0_12px_rgba(197,162,101,0.45)] cursor-pointer'
                : item.isPast
                  ? 'bg-black/20 border-white/5 text-stone-600 cursor-not-allowed'
                  : !item.available
                    ? 'bg-red-950/45 border-red-500/40 text-red-300 cursor-not-allowed'
                    : 'bg-[#18202C] border-white/10 text-stone-100 hover:border-[#C5A265] hover:bg-[#212B3B] cursor-pointer'
            ]"
          >
            <span class="leading-none">{{ item.dayNumber }}</span>
            <span
              v-if="!item.isPast && !item.available"
              class="text-[7px] leading-none mt-0.5 text-red-300 font-semibold uppercase"
            >
              {{ item.isBlocked ? 'Blok' : 'Penuh' }}
            </span>
          </button>
        </div>

        <!-- Legend -->
        <div class="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] text-stone-400">
          <div class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-[#18202C] border border-white/30"></span>
            <span>Tersedia</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-red-950/80 border border-red-500/60"></span>
            <span>Diblokir / Penuh</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-[#C5A265]"></span>
            <span>Dipilih</span>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import bookingApi from "../../api/booking";

const props = defineProps({
  modelValue: {
    type: String,
    default: "",
  },
  category: {
    type: String,
    default: "dekor",
  },
  minDate: {
    type: String,
    default: "",
  },
  placeholder: {
    type: String,
    default: "Pilih tanggal acara",
  },
  inputId: {
    type: String,
    default: "",
  },
});

const emit = defineEmits(["update:modelValue", "availability-change"]);

const wrapperRef = ref(null);
const isOpen = ref(false);
const loading = ref(false);
const availabilityList = ref([]);

const now = new Date();
const currentYear = ref(now.getFullYear());
const currentMonth = ref(now.getMonth());

const effectiveMinDate = computed(() => {
  if (props.minDate) return props.minDate;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
});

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
    const isPast = date < effectiveMinDate.value;
    const status = info?.status || "tersedia";
    const isBlocked = status === "diblokir" || status === "blocked";
    const available = isPast
      ? false
      : info
        ? info.available !== false && !isBlocked && status !== "penuh" && status !== "full"
        : true;
    result.push({
      date,
      dayNumber: day,
      status,
      isBlocked,
      available,
      isPast,
    });
  }
  return result;
});

const selectedUnavailableMessage = computed(() => {
  if (!props.modelValue) return "";
  const match = availabilityList.value.find((d) => d.date === props.modelValue);
  if (!match) return "";
  const status = match.status || "tersedia";
  const isBlocked = status === "diblokir" || status === "blocked";
  const isFull = status === "penuh" || status === "full";
  if (match.available === false || isBlocked || isFull) {
    return isBlocked
      ? "Tanggal ini diblokir oleh Admin. Silakan pilih tanggal lain."
      : "Slot acara pada tanggal ini sudah penuh. Silakan pilih tanggal lain.";
  }
  return "";
});

const fetchAvailability = async () => {
  loading.value = true;
  try {
    const res = await bookingApi.checkAvailability(props.category || "dekor", monthStr.value);
    availabilityList.value = Array.isArray(res?.data) ? res.data : [];
  } catch {
    availabilityList.value = [];
  } finally {
    loading.value = false;
  }
};

const toggleOpen = () => {
  isOpen.value = !isOpen.value;
  if (isOpen.value) {
    if (props.modelValue && /^\d{4}-\d{2}-\d{2}$/.test(props.modelValue)) {
      const [y, m] = props.modelValue.split("-").map(Number);
      currentYear.value = y;
      currentMonth.value = m - 1;
    }
    fetchAvailability();
  }
};

const changeMonth = (delta) => {
  const next = new Date(currentYear.value, currentMonth.value + delta, 1);
  currentYear.value = next.getFullYear();
  currentMonth.value = next.getMonth();
};

const selectDate = (item) => {
  if (item.isPast || !item.available) return;
  emit("update:modelValue", item.date);
  emit("availability-change", { date: item.date, available: true, status: item.status });
  isOpen.value = false;
};

const formatDateIndo = (dateStr) => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const handleClickOutside = (e) => {
  if (wrapperRef.value && !wrapperRef.value.contains(e.target)) {
    isOpen.value = false;
  }
};

watch(selectedUnavailableMessage, (msg) => {
  if (props.modelValue) {
    emit("availability-change", {
      date: props.modelValue,
      available: !msg,
      message: msg,
    });
  }
});

watch([monthStr, () => props.category], () => {
  fetchAvailability();
});

onMounted(() => {
  document.addEventListener("click", handleClickOutside);
  fetchAvailability();
});

onUnmounted(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>
