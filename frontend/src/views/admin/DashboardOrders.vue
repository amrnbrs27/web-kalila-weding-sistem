<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import dashboardService from '../../services/dashboardService'
import bookingService from '../../services/bookingService'
import KelolaPaket from './KelolaPaket.vue'
import KelolaPesanan from './KelolaPesanan.vue'
import DashboardKeuangan from './DashboardKeuangan.vue'
import KelolaKalender from './KelolaKalender.vue'
import KelolaPortofolio from './KelolaPortofolio.vue'
import KelolaBlog from './KelolaBlog.vue'
import KelolaTestimoni from './KelolaTestimoni.vue'
import KelolaSelfdesign from './KelolaSelfdesign.vue'
import KelolaUser from './KelolaUser.vue'
import Settings from './Settings.vue'

const router = useRouter()
const authStore = useAuthStore()

const activeAdminUser = computed(() => {
  try {
    const rawAdmin = localStorage.getItem('admin_user') || localStorage.getItem('kalila_user')
    return rawAdmin ? JSON.parse(rawAdmin) : authStore.user
  } catch {
    return authStore.user
  }
})

const adminDisplayName = computed(() => activeAdminUser.value?.name || 'Admin Kalila')
const adminRoleLabel = computed(() => {
  const email = (activeAdminUser.value?.email || '').toLowerCase()
  return email === 'admin@gmail.com' ? 'Super Admin' : 'Admin / Staf'
})
const adminInitials = computed(() => {
  const parts = String(adminDisplayName.value || 'AD').trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return String(adminDisplayName.value || 'AD').slice(0, 2).toUpperCase()
})

const handleLogout = () => {
  authStore.logout()
  localStorage.removeItem('admin_token')
  localStorage.removeItem('admin_user')
  router.push('/login')
}

const activeMenu = ref('Dashboard')
const selectedPeriod = ref('7 Hari Terakhir')
const autoOpenCreateModal = ref(false)
const autoOpenManualBooking = ref(false)
const isSidebarCollapsed = ref(false)
const breakdownTab = ref('kategori') // 'kategori' | 'status'

// State sinkronisasi & navigasi terintegrasi ke Kelola Pesanan
const targetBookingId = ref('')
const targetFilterStatus = ref('all')
const targetSearchQuery = ref('')
const topbarSearchInput = ref('')
const allBookings = ref([])

const toggleSidebar = () => {
  isSidebarCollapsed.value = !isSidebarCollapsed.value
}

const handleMenuClick = (label) => {
  autoOpenCreateModal.value = false
  autoOpenManualBooking.value = false
  targetBookingId.value = ''
  targetFilterStatus.value = 'all'
  targetSearchQuery.value = ''
  activeMenu.value = label
  if (label === 'Dashboard' || label === 'Dashboard Pesanan') {
    fetchDashboardData()
  }
}

// Navigasi instan dari Stat Card Dashboard ke Kelola Pesanan
const handleStatCardClick = (statId) => {
  if (statId === 'orders') {
    targetFilterStatus.value = 'all'
    targetBookingId.value = ''
    targetSearchQuery.value = ''
    autoOpenManualBooking.value = false
    activeMenu.value = 'Kelola Pesanan'
  } else if (statId === 'new') {
    targetFilterStatus.value = 'menunggu_dp'
    targetBookingId.value = ''
    targetSearchQuery.value = ''
    autoOpenManualBooking.value = false
    activeMenu.value = 'Kelola Pesanan'
  } else if (statId === 'confirmed') {
    targetFilterStatus.value = 'terkonfirmasi'
    targetBookingId.value = ''
    targetSearchQuery.value = ''
    autoOpenManualBooking.value = false
    activeMenu.value = 'Kelola Pesanan'
  } else if (statId === 'revenue') {
    activeMenu.value = 'Dashboard Keuangan'
  }
}

// Klik order terbaru di dashboard -> langsung buka detail pesanan di Kelola Pesanan
const openOrderDetailFromDashboard = (order) => {
  targetBookingId.value = order.rawId || order.id || order.bookingNumber
  targetFilterStatus.value = 'all'
  targetSearchQuery.value = ''
  autoOpenManualBooking.value = false
  activeMenu.value = 'Kelola Pesanan'
}

// Pencarian global di topbar -> lempar kata kunci ke Kelola Pesanan
const handleTopbarSearch = () => {
  if (topbarSearchInput.value && topbarSearchInput.value.trim()) {
    targetSearchQuery.value = topbarSearchInput.value.trim()
    targetFilterStatus.value = 'all'
    targetBookingId.value = ''
    autoOpenManualBooking.value = false
    activeMenu.value = 'Kelola Pesanan'
  }
}

// Notifikasi pembaruan pesanan dari Kelola Pesanan (order-updated)
const handleOrderUpdated = () => {
  fetchDashboardData()
}

const formatRupiahShort = (val) => {
  const num = Number(val) || 0
  if (num >= 1000000000) return `Rp ${(num / 1000000000).toFixed(1)}M`
  if (num >= 1000000) return `Rp ${(num / 1000000).toFixed(1)}jt`
  if (num >= 1000) return `Rp ${(num / 1000).toFixed(0)}rb`
  return `Rp ${num.toLocaleString('id-ID')}`
}

const handleQuickAction = (action) => {
  if (action === 'Tambah Paket') {
    autoOpenCreateModal.value = true
    autoOpenManualBooking.value = false
    activeMenu.value = 'Kelola Paket'
  } else if (action === 'Pesanan Manual') {
    autoOpenManualBooking.value = true
    autoOpenCreateModal.value = false
    activeMenu.value = 'Kelola Pesanan'
  } else if (action === 'Lihat Laporan') {
    autoOpenCreateModal.value = false
    autoOpenManualBooking.value = false
    activeMenu.value = 'Dashboard Keuangan'
  } else if (action === 'Atur Kalender') {
    autoOpenCreateModal.value = false
    autoOpenManualBooking.value = false
    activeMenu.value = 'Kelola Kalender'
  } else {
    activeMenu.value = action
  }
}

// Menu Navigation Grouped (Sesuai Referensi "Tuku Tiket")
const menuGroups = [
  {
    title: 'Home',
    items: [
      { id: 'Dashboard', label: 'Dashboard', icon: 'dashboard' },
      { id: 'Kelola Kalender', label: 'Kalender & Jadwal', icon: 'calendar' },
      { id: 'Kelola Pesanan', label: 'Kelola Pesanan', icon: 'orders', badgeKey: 'newOrders' }
    ]
  },
  {
    title: 'Layanan & Konten',
    items: [
      { id: 'Kelola Paket', label: 'Kelola Paket', icon: 'package' },
      { id: 'Kelola Portofolio', label: 'Kelola Portofolio', icon: 'portfolio' },
      { id: 'Kelola Blog', label: 'Kelola Blog', icon: 'blog' },
      { id: 'Kelola Testimoni', label: 'Kelola Testimoni', icon: 'testimoni' },
      { id: 'Kelola Selfdesign', label: 'Self Design', icon: 'palette' }
    ]
  },
  {
    title: 'Sistem & Laporan',
    items: [
      { id: 'Dashboard Keuangan', label: 'Laporan Keuangan', icon: 'finance' },
      { id: 'Kelola User', label: 'Kelola User', icon: 'users' },
      { id: 'Settings', label: 'Pengaturan Sistem', icon: 'settings' }
    ]
  }
]

// 4 Stat Cards Horizontal (Sesuai Referensi "Tuku Tiket")
const statistics = ref([
  {
    id: 'orders',
    title: 'Total Pesanan',
    subtitle: 'Semua Transaksi',
    value: '0',
    icon: 'calendar-check',
    gradient: 'purple'
  },
  {
    id: 'new',
    title: 'Pesanan Baru',
    subtitle: 'Menunggu Konfirmasi',
    value: '0',
    icon: 'store',
    gradient: 'blue'
  },
  {
    id: 'confirmed',
    title: 'Booking Dikonfirmasi',
    subtitle: 'Jadwal Terjadwal',
    value: '0',
    icon: 'ticket',
    gradient: 'pink'
  },
  {
    id: 'revenue',
    title: 'Uang Kotor Bulan Ini',
    subtitle: 'Jika Semua Dilunasi',
    value: 'Rp 0',
    icon: 'currency',
    gradient: 'green'
  }
])

const orders = ref([])
const newOrdersCount = ref(0)
const monthlyGrossTotal = ref(0)
const monthlyGrossLabel = ref('Bulan Ini')

const chartData = ref([
  { day: 'Tgl 1-7', orders: 0, revenue: 0 },
  { day: 'Tgl 8-14', orders: 0, revenue: 0 },
  { day: 'Tgl 15-21', orders: 0, revenue: 0 },
  { day: 'Tgl 22-Akhir', orders: 0, revenue: 0 }
])

// Cuaca & Tanggal Hari Ini (Kalila Live Widget)
const todayFormatted = computed(() => {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
  return new Date().toLocaleDateString('id-ID', options)
})

const fetchDashboardData = async () => {
  try {
    const [overviewRes, chartRes, bookingsRes] = await Promise.allSettled([
      dashboardService.getOrdersOverview(),
      dashboardService.getOrdersChart(),
      bookingService.getBookings({ limit: 100 })
    ])

    // Ambil daftar booking live dari database
    let bookingList = []
    if (bookingsRes.status === 'fulfilled' && bookingsRes.value) {
      const r = bookingsRes.value
      bookingList = r?.data?.items || r?.data?.bookings || r?.items || r?.bookings || (Array.isArray(r?.data) ? r.data : [])
      if (Array.isArray(bookingList)) {
        allBookings.value = bookingList
        syncBookingsForNotifications(bookingList)
      }
    }

    // Ekstraksi data overview dashboard
    if (overviewRes.status === 'fulfilled' && overviewRes.value?.data) {
      const d = overviewRes.value.data
      const total = d.totalOrders !== undefined ? d.totalOrders : (bookingList.length || 0)
      statistics.value[0].value = String(total)

      const newCount = d.newOrders !== undefined ? d.newOrders : (
        bookingList.filter(b => b.status === 'menunggu_dp' || b.status === 'menunggu_verifikasi').length
      )
      statistics.value[1].value = String(newCount)
      newOrdersCount.value = newCount

      const confirmedCount = d.confirmedOrders !== undefined ? d.confirmedOrders : (
        bookingList.filter(b => b.status === 'terkonfirmasi' || b.status === 'berlangsung' || b.status === 'selesai').length
      )
      statistics.value[2].value = String(confirmedCount)

      let rev = d.monthlyGrossTotal ?? d.totalRevenue ?? 0
      if (!rev && bookingList.length > 0) {
        const now = new Date()
        const curPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
        rev = bookingList
          .filter((b) => b.status !== 'dibatalkan' && (b.eventDate || '').startsWith(curPrefix))
          .reduce((acc, b) => acc + (b.totalPrice || b.packageSnapshot?.price || 0), 0)
      }
      monthlyGrossTotal.value = rev
      if (d.monthlyGrossLabel) monthlyGrossLabel.value = d.monthlyGrossLabel
      statistics.value[3].value = formatRupiahShort(rev)

      // Format recent orders
      if (d.recentOrders && Array.isArray(d.recentOrders) && d.recentOrders.length > 0) {
        orders.value = d.recentOrders.map((o) => ({
          id: o.bookingNumber || o.id || o._id,
          rawId: o._id || o.id,
          customer: o.customerName || o.customerSnapshot?.name || o.customer?.name || 'Pelanggan',
          package: o.packageName || o.packageSnapshot?.name || o.package?.name || 'Paket Layanan',
          date: o.eventDate ? o.eventDate.split('T')[0] : 'Belum Ditentukan',
          category: (o.category || 'dekor').toLowerCase(),
          amount: o.amount || o.totalPrice || o.packageSnapshot?.price || 0,
          status: o.status === 'menunggu_dp' ? 'Menunggu DP' : (o.status === 'menunggu_verifikasi' ? 'Menunggu Verifikasi' : (o.status === 'terkonfirmasi' ? 'Terkonfirmasi' : (o.status === 'selesai' ? 'Selesai' : o.status || 'Baru'))),
          paymentStatus: o.paymentStatus || 'belum_dp'
        }))
      } else if (bookingList.length > 0) {
        orders.value = bookingList.slice(0, 10).map((o) => ({
          id: o.bookingNumber || o._id,
          rawId: o._id,
          customer: o.customerSnapshot?.name || o.customer?.name || 'Pelanggan',
          package: o.packageSnapshot?.name || o.package?.name || 'Paket Layanan',
          date: o.eventDate ? o.eventDate.split('T')[0] : 'Belum Ditentukan',
          category: (o.category || 'dekor').toLowerCase(),
          amount: o.totalPrice || o.packageSnapshot?.price || 0,
          status: o.status === 'menunggu_dp' ? 'Menunggu DP' : (o.status === 'terkonfirmasi' ? 'Terkonfirmasi' : (o.status === 'selesai' ? 'Selesai' : o.status || 'Baru')),
          paymentStatus: o.paymentStatus || 'belum_dp'
        }))
      }
    } else if (bookingList.length > 0) {
      // Fallback langsung dari bookingList
      const total = bookingList.length
      const newCount = bookingList.filter(b => b.status === 'menunggu_dp' || b.status === 'menunggu_verifikasi').length
      const confirmedCount = bookingList.filter(b => b.status === 'terkonfirmasi' || b.status === 'berlangsung' || b.status === 'selesai').length
      const rev = bookingList.reduce((acc, b) => {
        if (b.paymentStatus === 'lunas') return acc + (b.totalPrice || b.packageSnapshot?.price || 1000000)
        if (b.paymentStatus === 'dp_dibayar') return acc + (b.dpAmount || 1000000)
        return acc
      }, 0)

      statistics.value[0].value = String(total)
      statistics.value[1].value = String(newCount)
      statistics.value[2].value = String(confirmedCount)
      statistics.value[3].value = formatRupiahShort(rev)
      newOrdersCount.value = newCount

      orders.value = bookingList.slice(0, 10).map((o) => ({
        id: o.bookingNumber || o._id,
        rawId: o._id,
        customer: o.customerSnapshot?.name || o.customer?.name || 'Pelanggan',
        package: o.packageSnapshot?.name || o.package?.name || 'Paket Layanan',
        date: o.eventDate ? o.eventDate.split('T')[0] : 'Belum Ditentukan',
        category: (o.category || 'dekor').toLowerCase(),
        amount: o.totalPrice || o.packageSnapshot?.price || 0,
        status: o.status === 'menunggu_dp' ? 'Menunggu DP' : (o.status === 'terkonfirmasi' ? 'Terkonfirmasi' : (o.status === 'selesai' ? 'Selesai' : o.status || 'Baru')),
        paymentStatus: o.paymentStatus || 'belum_dp'
      }))
    }

    if (chartRes.status === 'fulfilled' && chartRes.value?.data) {
      const cd = chartRes.value.data
      if (Array.isArray(cd.monthlyGrossChart) && cd.monthlyGrossChart.length > 0) {
        chartData.value = cd.monthlyGrossChart
      } else if (Array.isArray(cd.chart) && cd.chart.length > 0) {
        chartData.value = cd.chart
      }
      if (cd.monthlyGrossTotal !== undefined) {
        monthlyGrossTotal.value = cd.monthlyGrossTotal
        statistics.value[3].value = formatRupiahShort(cd.monthlyGrossTotal)
      }
      if (cd.monthlyGrossLabel) {
        monthlyGrossLabel.value = cd.monthlyGrossLabel
      }
    }
  } catch (err) {
    console.warn('[DashboardOrders] Gagal memuat ringkasan dari database:', err?.message)
  }
}

const showNotifDropdown = ref(false)
const notifContainerRef = ref(null)
const liveOrderAlert = ref(null)
let notifPollTimer = null
let hasInitializedKnownIds = false
const knownBookingIds = new Set()

const loadSeenIds = () => {
  try {
    const raw = localStorage.getItem('kalila_seen_order_ids')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}
const seenOrderIds = ref(loadSeenIds())

const saveSeenIds = (ids) => {
  seenOrderIds.value = ids.slice(-200)
  localStorage.setItem('kalila_seen_order_ids', JSON.stringify(seenOrderIds.value))
}

const formatNotifStatus = (status) => {
  const map = {
    menunggu_dp: 'Pesanan Baru (Menunggu DP)',
    menunggu_verifikasi: 'Menunggu Verifikasi DP',
    terkonfirmasi: 'Terkonfirmasi',
    berlangsung: 'Berlangsung',
    selesai: 'Selesai',
    dibatalkan: 'Dibatalkan',
  }
  return map[status] || status || 'Pesanan Baru'
}

const formatNotifTime = (iso) => {
  if (!iso) return 'Baru saja'
  const diffMin = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (diffMin < 1) return 'Baru saja'
  if (diffMin < 60) return `${diffMin} mnt lalu`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} jam lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
}

const incomingNotifications = computed(() => {
  const list = [...(allBookings.value || [])]
  list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
  return list.slice(0, 12).map((b) => {
    const id = b._id || b.id || b.bookingNumber
    const isSeen = seenOrderIds.value.includes(id)
    return {
      id,
      bookingNumber: b.bookingNumber || id,
      customerName: b.customerName || b.clientName || b.user?.name || 'Klien Website',
      packageName: b.packageSnapshot?.name || b.packageName || b.category || 'Paket Kalila',
      totalPrice: Number(b.totalPrice || b.packageSnapshot?.price || 0),
      status: b.status || 'menunggu_dp',
      statusLabel: formatNotifStatus(b.status),
      timeLabel: formatNotifTime(b.createdAt),
      isUnread: !isSeen,
    }
  })
})

const unreadNotifCount = computed(() => incomingNotifications.value.filter((n) => n.isUnread).length)

const toggleNotifDropdown = () => {
  showNotifDropdown.value = !showNotifDropdown.value
}

const markNotifRead = (id) => {
  if (!id || seenOrderIds.value.includes(id)) return
  saveSeenIds([...seenOrderIds.value, id])
}

const markAllNotifsRead = () => {
  const allIds = incomingNotifications.value.map((n) => n.id).filter(Boolean)
  const merged = Array.from(new Set([...seenOrderIds.value, ...allIds]))
  saveSeenIds(merged)
}

const openNotificationOrder = (notif) => {
  markNotifRead(notif.id)
  showNotifDropdown.value = false
  targetFilterStatus.value = 'all'
  targetSearchQuery.value = ''
  targetBookingId.value = notif.id
  autoOpenManualBooking.value = false
  activeMenu.value = 'Kelola Pesanan'
}

const openAllNotificationsPage = () => {
  showNotifDropdown.value = false
  targetFilterStatus.value = 'menunggu_dp'
  targetBookingId.value = ''
  targetSearchQuery.value = ''
  activeMenu.value = 'Kelola Pesanan'
}

const syncBookingsForNotifications = (bookingList) => {
  if (!Array.isArray(bookingList)) return
  if (!hasInitializedKnownIds) {
    bookingList.forEach((b) => {
      const id = b._id || b.id || b.bookingNumber
      if (id) knownBookingIds.add(id)
    })
    hasInitializedKnownIds = true
    return
  }

  for (const b of bookingList) {
    const id = b._id || b.id || b.bookingNumber
    if (id && !knownBookingIds.has(id)) {
      knownBookingIds.add(id)
      const name = b.customerName || b.clientName || 'Klien Website'
      const pkg = b.packageSnapshot?.name || b.packageName || 'Paket Kalila'
      liveOrderAlert.value = { id, name, pkg }
      setTimeout(() => {
        if (liveOrderAlert.value?.id === id) liveOrderAlert.value = null
      }, 7000)
      break
    }
  }
}

const pollIncomingOrders = async () => {
  try {
    const res = await bookingService.getBookings({ limit: 50 })
    const list = res?.data?.items || res?.data?.bookings || res?.items || res?.bookings || (Array.isArray(res?.data) ? res.data : [])
    if (Array.isArray(list)) {
      allBookings.value = list
      syncBookingsForNotifications(list)
      const pendingCount = list.filter((b) => b.status === 'menunggu_dp' || b.status === 'menunggu_verifikasi').length
      newOrdersCount.value = pendingCount
    }
  } catch {
    // Abaikan error polling latar belakang
  }
}

const handleDocumentClick = (e) => {
  if (showNotifDropdown.value && notifContainerRef.value && !notifContainerRef.value.contains(e.target)) {
    showNotifDropdown.value = false
  }
}

onMounted(() => {
  fetchDashboardData()
  document.addEventListener('click', handleDocumentClick)
  notifPollTimer = setInterval(pollIncomingOrders, 20000)
})

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick)
  if (notifPollTimer) clearInterval(notifPollTimer)
})

// Diagram Lingkaran Pesanan Dekorasi vs Catering Bulan Ini
const monthlyCategoryStats = computed(() => {
  const now = new Date()
  const curPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const list = allBookings.value || []

  let dekorCount = 0
  let cateringCount = 0

  list.forEach((b) => {
    if ((b.status || '').toLowerCase() === 'dibatalkan') return
    const dateStr = String(b.eventDate || b.createdAt || '')
    if (!dateStr.startsWith(curPrefix)) return
    const cat = String(b.category || b.packageSnapshot?.category || b.packageName || '').toLowerCase()
    if (cat.includes('catering')) {
      cateringCount++
    } else if (cat.includes('dekor')) {
      dekorCount++
    }
  })

  const total = dekorCount + cateringCount
  const dekorPct = total > 0 ? Math.round((dekorCount / total) * 100) : 0
  const cateringPct = total > 0 ? 100 - dekorPct : 0
  const circumference = 2 * Math.PI * 52
  const dekorDash = total > 0 ? (dekorCount / total) * circumference : 0
  const cateringDash = total > 0 ? (cateringCount / total) * circumference : 0

  return {
    dekorCount,
    cateringCount,
    total,
    dekorPct,
    cateringPct,
    circumference,
    dekorDash,
    cateringDash,
  }
})

// Format singkat Rupiah untuk orang awam (contoh: Rp 12,5 jt, Rp 500 rb)
const formatShortRupiah = (val) => {
  const n = Number(val || 0)
  if (n <= 0) return 'Rp 0'
  if (n >= 1000000000) return `Rp ${(n / 1000000000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} M`
  if (n >= 1000000) return `Rp ${(n / 1000000).toFixed(1).replace(/\.0$/, '').replace('.', ',')} jt`
  if (n >= 1000) return `Rp ${Math.round(n / 1000)} rb`
  return `Rp ${n.toLocaleString('id-ID')}`
}

const hoveredOrderBar = ref(null)

const orderBarItems = computed(() => {
  const list = chartData.value || []
  if (!list.length) return []
  const maxVal = Math.max(...list.map((i) => Number(i.revenue || 0)), 1)
  const peakVal = Math.max(...list.map((i) => Number(i.revenue || 0)))
  return list.map((item) => {
    const val = Number(item.revenue || 0)
    const pct = val > 0 ? Math.max(8, Math.round((val / maxVal) * 100)) : 0
    return {
      day: item.day || '-',
      value: val,
      shortLabel: val > 0 ? formatShortRupiah(val) : 'Rp 0',
      pct,
      isPeak: peakVal > 0 && val === peakVal,
    }
  })
})

const orderBarMax = computed(() => {
  const list = chartData.value || []
  return Math.max(...list.map((i) => Number(i.revenue || 0)), 1000000)
})

const activeOrderBarSummary = computed(() => {
  if (hoveredOrderBar.value) return { label: hoveredOrderBar.value.day, value: hoveredOrderBar.value.value, isPeak: false }
  const peak = orderBarItems.value.find((i) => i.isPeak)
  return peak ? { label: peak.day, value: peak.value, isPeak: true } : null
})

// Donut Chart breakdown data (Kategori vs Status)
const serviceBreakdown = computed(() => {
  const list = allBookings.value.length > 0 ? allBookings.value : orders.value
  const total = list.length

  if (breakdownTab.value === 'status') {
    let confirmed = 0
    let waiting = 0
    list.forEach(o => {
      const st = (o.status || '').toLowerCase()
      if (st === 'terkonfirmasi' || st === 'selesai' || st === 'berlangsung') confirmed++
      else waiting++
    })
    const confirmedPct = total > 0 ? Math.round((confirmed / total) * 100) : 50
    return {
      primaryPercent: confirmedPct,
      secondaryPercent: 100 - confirmedPct,
      totalCount: total,
      labelA: 'Terkonfirmasi / Selesai',
      countA: confirmed,
      labelB: 'Menunggu DP / Proses',
      countB: waiting
    }
  }

  // Kategori (Dekorasi vs Catering & Lainnya)
  let dekor = 0
  let catering = 0
  let wedding = 0

  list.forEach(o => {
    const cat = (o.category || '').toLowerCase()
    if (cat.includes('catering')) catering++
    else if (cat.includes('wedding')) wedding++
    else dekor++
  })

  const catAPercent = total > 0 ? Math.round((dekor / total) * 100) : 60
  const catBPercent = 100 - catAPercent

  return {
    primaryPercent: catAPercent,
    secondaryPercent: catBPercent,
    totalCount: total,
    labelA: 'Dekorasi Wedding',
    countA: dekor,
    labelB: 'Catering & Lainnya',
    countB: catering + wedding
  }
})

// Inisial Pelanggan untuk Avatar
const getInitials = (name) => {
  if (!name) return 'K'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

// Background warna avatar pastel
const getAvatarBg = (index) => {
  const colors = [
    'linear-gradient(135deg, #6366f1, #8b5cf6)',
    'linear-gradient(135deg, #06b6d4, #3b82f6)',
    'linear-gradient(135deg, #ec4899, #f43f5e)',
    'linear-gradient(135deg, #10b981, #14b8a6)',
    'linear-gradient(135deg, #f59e0b, #d97706)'
  ]
  return colors[index % colors.length]
}
</script>

<template>
  <div class="admin-shell" :class="{ 'sidebar-collapsed': isSidebarCollapsed }">
    <!-- ==================== SIDEBAR MODERN (DARK INDIGO ELEGAN) ==================== -->
    <aside class="sidebar">
      <!-- Brand Logo -->
      <div class="brand">
        <div class="brand-logo-circle">
          <span>K</span>
        </div>
        <div class="brand-text">
          <h2>Kalila</h2>
          <span class="sub-label">WEDDING & CATERING</span>
        </div>
      </div>

      <!-- Menu Navigation -->
      <nav class="sidebar-nav">
        <div v-for="group in menuGroups" :key="group.title" class="menu-group">
          <div class="group-title">{{ group.title }}</div>

          <button
            v-for="item in group.items"
            :key="item.id"
            class="nav-button"
            :class="{ active: activeMenu === item.id }"
            @click="handleMenuClick(item.id)"
          >
            <!-- SVG Icons Sederhana & Tajam -->
            <span class="icon-wrap">
              <svg v-if="item.icon === 'dashboard'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
                <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
                <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
              </svg>

              <svg v-else-if="item.icon === 'calendar'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>

              <svg v-else-if="item.icon === 'orders'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>

              <svg v-else-if="item.icon === 'package'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line>
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                <line x1="12" y1="22.08" x2="12" y2="12"></line>
              </svg>

              <svg v-else-if="item.icon === 'portfolio'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>

              <svg v-else-if="item.icon === 'blog'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
              </svg>

              <svg v-else-if="item.icon === 'palette'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="13.5" cy="6.5" r=".5" fill="currentColor"></circle>
                <circle cx="17.5" cy="10.5" r=".5" fill="currentColor"></circle>
                <circle cx="8.5" cy="7.5" r=".5" fill="currentColor"></circle>
                <circle cx="6.5" cy="12.5" r=".5" fill="currentColor"></circle>
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.563-2.512 5.563-5.563C22 6.5 17.5 2 12 2z"></path>
              </svg>

              <svg v-else-if="item.icon === 'testimoni'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>

              <svg v-else-if="item.icon === 'finance'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>

              <svg v-else-if="item.icon === 'users'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>

              <svg v-else-if="item.icon === 'settings'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
            </span>

            <span class="nav-label">{{ item.label }}</span>

            <!-- Badge Angka -->
            <span v-if="item.badgeKey && newOrdersCount > 0" class="menu-pill-badge">
              {{ newOrdersCount }}
            </span>
          </button>
        </div>
      </nav>

      <!-- Sidebar Minimal Footer -->
      <div class="sidebar-user-footer">
        <div class="footer-status-pill">
          <span class="live-indicator"></span>
          <span>Sistem Online</span>
        </div>
        <a href="/" target="_blank" class="preview-website-link">
          <span>Lihat Website</span>
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            <polyline points="15 3 21 3 21 9"></polyline>
            <line x1="10" y1="14" x2="21" y2="3"></line>
          </svg>
        </a>
        <button type="button" class="preview-website-link logout-sidebar-btn" @click="handleLogout">
          <span>Keluar Akun</span>
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
        </button>
      </div>
    </aside>

    <!-- ==================== MAIN CONTENT AREA ==================== -->
    <main class="main-body">
      <!-- TOP NAVIGATION BAR (BERSIH & ELEGAN) -->
      <header class="topbar">
        <div class="topbar-left">
          <button class="menu-toggle-btn" @click="toggleSidebar" title="Toggle Sidebar">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>

          <div class="topbar-search">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#94a3b8" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" v-model="topbarSearchInput" @keyup.enter="handleTopbarSearch" placeholder="Cari pesanan, klien, atau paket (Tekan Enter)..." />
          </div>
        </div>

        <div class="topbar-right">
          <!-- Chat Button -->
          <button class="topbar-icon-btn" title="Pesan & Diskusi">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
          </button>

          <!-- Notification Bell (Pesanan Masuk Website) -->
          <div ref="notifContainerRef" class="notif-wrapper">
            <button
              type="button"
              class="topbar-icon-btn"
              title="Notifikasi Pesanan Masuk"
              @click.stop="toggleNotifDropdown"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
              <span v-if="unreadNotifCount > 0" class="bell-count-badge">
                {{ unreadNotifCount > 9 ? '9+' : unreadNotifCount }}
              </span>
            </button>

            <!-- Dropdown Notifikasi -->
            <div v-if="showNotifDropdown" class="notif-dropdown" @click.stop>
              <div class="notif-dd-header">
                <div>
                  <span class="notif-dd-title">Pesanan Masuk Website</span>
                  <span class="notif-dd-sub">{{ unreadNotifCount }} belum dibaca</span>
                </div>
                <button
                  v-if="unreadNotifCount > 0"
                  type="button"
                  class="notif-mark-all-btn"
                  @click="markAllNotifsRead"
                >
                  Tandai Dibaca
                </button>
              </div>

              <div v-if="incomingNotifications.length === 0" class="notif-empty">
                Belum ada pesanan masuk dari website.
              </div>

              <div v-else class="notif-dd-list">
                <button
                  v-for="notif in incomingNotifications"
                  :key="notif.id"
                  type="button"
                  :class="['notif-item', { unread: notif.isUnread }]"
                  @click="openNotificationOrder(notif)"
                >
                  <div class="notif-item-top">
                    <span class="notif-customer">{{ notif.customerName }}</span>
                    <span class="notif-time">{{ notif.timeLabel }}</span>
                  </div>
                  <div class="notif-pkg">{{ notif.packageName }}</div>
                  <div class="notif-item-bottom">
                    <span :class="['notif-status-pill', notif.status]">{{ notif.statusLabel }}</span>
                    <span class="notif-price">Rp {{ notif.totalPrice.toLocaleString('id-ID') }}</span>
                  </div>
                </button>
              </div>

              <button type="button" class="notif-dd-footer" @click="openAllNotificationsPage">
                Lihat Semua di Kelola Pesanan →
              </button>
            </div>
          </div>

          <!-- Profile Badge -->
          <div class="topbar-profile">
            <div class="profile-avatar">
              <span>{{ adminInitials }}</span>
            </div>
            <div class="profile-meta">
              <span class="profile-name">{{ adminDisplayName }}</span>
              <span class="profile-role">{{ adminRoleLabel }}</span>
            </div>
          </div>
        </div>
      </header>

      <!-- ==================== SUB-VIEWS ROUTING ==================== -->
      <!-- Live Incoming Order Toast -->
      <div
        v-if="liveOrderAlert"
        class="live-order-toast"
        @click="openNotificationOrder({ id: liveOrderAlert.id })"
      >
        <div class="live-toast-icon">🔔</div>
        <div class="live-toast-text">
          <strong>Pesanan Baru Masuk!</strong>
          <span>{{ liveOrderAlert.name }} memesan {{ liveOrderAlert.pkg }}</span>
        </div>
        <button type="button" class="live-toast-close" @click.stop="liveOrderAlert = null">✕</button>
      </div>

      <section class="content-canvas">
        <!-- SETTINGS -->
        <template v-if="activeMenu === 'Settings' || activeMenu === 'Menu'">
          <Settings />
        </template>

        <!-- KELOLA USER -->
        <template v-else-if="activeMenu === 'Kelola User'">
          <KelolaUser />
        </template>

        <!-- KELOLA BLOG -->
        <template v-else-if="activeMenu === 'Kelola Blog'">
          <KelolaBlog />
        </template>

        <!-- KELOLA TESTIMONI -->
        <template v-else-if="activeMenu === 'Kelola Testimoni'">
          <KelolaTestimoni />
        </template>

        <!-- KELOLA SELF DESIGN -->
        <template v-else-if="activeMenu === 'Kelola Selfdesign'">
          <KelolaSelfdesign />
        </template>

        <!-- KELOLA PORTOFOLIO -->
        <template v-else-if="activeMenu === 'Kelola Portofolio'">
          <KelolaPortofolio />
        </template>

        <!-- KELOLA KALENDER -->
        <template v-else-if="activeMenu === 'Kelola Kalender'">
          <KelolaKalender
            @order-updated="handleOrderUpdated"
            @open-order="openOrderDetailFromDashboard"
            @navigate="(target) => handleMenuClick(target === 'orders' ? 'Kelola Pesanan' : target)"
          />
        </template>

        <!-- DASHBOARD KEUANGAN -->
        <template v-else-if="activeMenu === 'Dashboard Keuangan'">
          <DashboardKeuangan />
        </template>

        <!-- KELOLA PESANAN -->
        <template v-else-if="activeMenu === 'Kelola Pesanan'">
          <KelolaPesanan
            :openManualBookingOnMount="autoOpenManualBooking"
            :initialBookingId="targetBookingId"
            :initialStatus="targetFilterStatus"
            :initialSearchQuery="targetSearchQuery"
            @order-updated="handleOrderUpdated"
            @navigate="handleMenuClick"
          />
        </template>

        <!-- KELOLA PAKET -->
        <template v-else-if="activeMenu === 'Kelola Paket'">
          <KelolaPaket :openCreateModalOnMount="autoOpenCreateModal" />
        </template>

        <!-- ==================== UTAMA: DASHBOARD OVERVIEW ==================== -->
        <template v-else-if="activeMenu === 'Dashboard' || activeMenu === 'Dashboard Pesanan'">
          <!-- Header Judul Dashboard -->
          <div class="dashboard-head">
            <div>
              <h1 class="page-title">Dashboard</h1>
              <p class="page-subtitle">Selamat datang kembali! Berikut ringkasan performa dan operasional Kalila.</p>
            </div>

            <!-- Periode Filter Pill -->
            <div class="head-controls">
              <button class="action-btn-primary" @click="handleQuickAction('Pesanan Manual')">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                <span>Input Pesanan</span>
              </button>
            </div>
          </div>

          <!-- ==================== 1. ROW STAT CARDS (4 CARD HORIZONTAL) ==================== -->
          <div class="stats-row">
            <div
              v-for="stat in statistics"
              :key="stat.id"
              class="stat-box-card clickable-stat-card"
              @click="handleStatCardClick(stat.id)"
              :title="'Klik untuk melihat daftar pesanan ' + stat.title"
            >
              <!-- Squircle Icon Box dengan Gradient Halus Cantik -->
              <div class="squircle-icon" :class="stat.gradient">
                <svg v-if="stat.icon === 'calendar-check'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                  <path d="m9 16 2 2 4-4"></path>
                </svg>

                <svg v-else-if="stat.icon === 'store'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>

                <svg v-else-if="stat.icon === 'ticket'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                  <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"></path>
                  <line x1="13" y1="5" x2="13" y2="19" stroke-dasharray="2 2"></line>
                </svg>

                <svg v-else-if="stat.icon === 'currency'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                  <line x1="12" y1="1" x2="12" y2="23"></line>
                  <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
              </div>

              <!-- Stat Text Information -->
              <div class="stat-body">
                <div class="stat-value-text">{{ stat.value }}</div>
                <div class="stat-label-text">{{ stat.title }}</div>
              </div>
            </div>
          </div>

          <!-- ==================== 2. ROW GRAFIK & WEATHER/STATUS WIDGET ==================== -->
          <div class="middle-layout-grid">
            <!-- Left Card: Revenue & Order Spline Wave Chart -->
            <div class="white-surface-card revenue-chart-card">
              <div class="card-header-clean">
                <div>
                  <h3 class="card-heading-title">Pemasukan Uang Kotor Bulan Ini</h3>
                  <p class="card-sub-muted">
                    Jika semua dilunasi: <strong style="color: #059669;">Rp {{ Number(monthlyGrossTotal || 0).toLocaleString('id-ID') }}</strong>
                  </p>
                </div>
                <div class="period-pill-toggle">
                  <span class="pill-active">{{ monthlyGrossLabel }}</span>
                </div>
              </div>

              <!-- Diagram Batang Mudah Dibaca -->
              <div class="simple-bar-chart-wrap">
                <div class="simple-bar-body">
                  <!-- Sumbu Y Kiri (Nominal Rupiah) -->
                  <div class="simple-y-axis">
                    <span>{{ formatShortRupiah(orderBarMax) }}</span>
                    <span>{{ formatShortRupiah(orderBarMax / 2) }}</span>
                    <span>Rp 0</span>
                  </div>

                  <!-- Area Batang + Garis Bantu -->
                  <div class="simple-bars-area">
                    <div class="simple-grid-lines">
                      <div class="grid-line"></div>
                      <div class="grid-line"></div>
                      <div class="grid-line solid"></div>
                    </div>

                    <div class="simple-bars-row">
                      <div
                        v-for="bar in orderBarItems"
                        :key="bar.day"
                        class="simple-bar-col"
                        @mouseenter="hoveredOrderBar = bar"
                        @mouseleave="hoveredOrderBar = null"
                      >
                        <span class="simple-bar-val" :class="{ zero: bar.value === 0, peak: bar.isPeak }">
                          {{ bar.shortLabel }}
                        </span>
                        <div class="simple-bar-track">
                          <div
                            class="simple-bar-fill"
                            :class="{ peak: bar.isPeak, empty: bar.value === 0 }"
                            :style="{ height: bar.value > 0 ? bar.pct + '%' : '4px' }"
                          ></div>
                        </div>
                        <span class="simple-bar-xlabel">{{ bar.day }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Ringkasan Angka Jelas di Bawah Grafik -->
                <div v-if="activeOrderBarSummary" class="simple-chart-summary">
                  <span class="summary-dot"></span>
                  <span v-if="activeOrderBarSummary.isPeak">
                    Tertinggi pada <strong>{{ activeOrderBarSummary.label }}</strong>:
                    <strong>Rp {{ Number(activeOrderBarSummary.value || 0).toLocaleString('id-ID') }}</strong>
                  </span>
                  <span v-else>
                    Periode <strong>{{ activeOrderBarSummary.label }}</strong>:
                    <strong>Rp {{ Number(activeOrderBarSummary.value || 0).toLocaleString('id-ID') }}</strong>
                  </span>
                </div>
              </div>
            </div>

            <!-- Right Card: Diagram Lingkaran Dekorasi vs Catering Bulan Ini -->
            <div class="white-surface-card monthly-pie-card">
              <div class="pie-card-head">
                <div>
                  <h3 class="card-heading-title">Dekorasi vs Catering</h3>
                  <p class="card-sub-muted">Pesanan {{ monthlyGrossLabel }}</p>
                </div>
                <span class="pie-month-badge">{{ monthlyCategoryStats.total }} Pesanan</span>
              </div>

              <div class="pie-visual-wrap">
                <svg viewBox="0 0 132 132" class="pie-svg">
                  <!-- Track Background -->
                  <circle
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    stroke="#f1f5f9"
                    stroke-width="16"
                  />
                  <!-- Dekorasi Segment -->
                  <circle
                    v-if="monthlyCategoryStats.dekorCount > 0"
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    stroke="#6366f1"
                    stroke-width="16"
                    stroke-linecap="butt"
                    :stroke-dasharray="`${monthlyCategoryStats.dekorDash} ${monthlyCategoryStats.circumference}`"
                    transform="rotate(-90 66 66)"
                  />
                  <!-- Catering Segment -->
                  <circle
                    v-if="monthlyCategoryStats.cateringCount > 0"
                    cx="66"
                    cy="66"
                    r="52"
                    fill="none"
                    stroke="#f97316"
                    stroke-width="16"
                    stroke-linecap="butt"
                    :stroke-dasharray="`${monthlyCategoryStats.cateringDash} ${monthlyCategoryStats.circumference}`"
                    :stroke-dashoffset="-monthlyCategoryStats.dekorDash"
                    transform="rotate(-90 66 66)"
                  />
                </svg>

                <div class="pie-center-label">
                  <strong class="pie-total-num">{{ monthlyCategoryStats.total }}</strong>
                  <span class="pie-total-sub">Total</span>
                </div>
              </div>

              <div class="pie-legend-list">
                <div class="pie-legend-row">
                  <div class="legend-left">
                    <span class="legend-dot indigo"></span>
                    <span class="legend-name">Dekorasi</span>
                  </div>
                  <div class="legend-right">
                    <strong>{{ monthlyCategoryStats.dekorCount }}</strong>
                    <span>({{ monthlyCategoryStats.dekorPct }}%)</span>
                  </div>
                </div>

                <div class="pie-legend-row">
                  <div class="legend-left">
                    <span class="legend-dot orange"></span>
                    <span class="legend-name">Catering</span>
                  </div>
                  <div class="legend-right">
                    <strong>{{ monthlyCategoryStats.cateringCount }}</strong>
                    <span>({{ monthlyCategoryStats.cateringPct }}%)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- ==================== 3. ROW PESANAN TERBARU & DONUT CHART ==================== -->
          <div class="bottom-layout-grid">
            <!-- Left Card: Pesanan Terbaru (Top Counters Style) -->
            <div class="white-surface-card recent-orders-card">
              <div class="card-header-clean">
                <div>
                  <h3 class="card-heading-title">Pesanan & Klien Terbaru</h3>
                  <p class="card-sub-muted">Daftar booking aktif yang baru tercatat di sistem</p>
                </div>
                <button class="link-btn-clean" @click="handleMenuClick('Kelola Pesanan')">
                  Lihat Semua
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </button>
              </div>

              <!-- Orders List / Table Minimalis -->
              <div class="orders-list-clean">
                <div v-if="orders.length === 0" class="empty-orders-state">
                  <div class="empty-icon-circle">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#94a3b8" stroke-width="2">
                      <rect x="3" y="4" width="18" height="18" rx="2"></rect>
                      <line x1="16" y1="2" x2="16" y2="6"></line>
                      <line x1="8" y1="2" x2="8" y2="6"></line>
                    </svg>
                  </div>
                  <p>Belum ada data pesanan di database.</p>
                  <button class="btn-sm-primary" @click="handleQuickAction('Pesanan Manual')">Input Pesanan Sekarang</button>
                </div>

                <div
                  v-for="(order, idx) in orders.slice(0, 5)"
                  :key="order.id"
                  class="order-item-row clickable-order-row"
                  @click="openOrderDetailFromDashboard(order)"
                  title="Klik untuk membuka detail pesanan ini di Kelola Pesanan"
                >
                  <div class="client-avatar" :style="{ background: getAvatarBg(idx) }">
                    {{ getInitials(order.customer) }}
                  </div>

                  <div class="order-client-info">
                    <div class="client-name">{{ order.customer }}</div>
                    <div class="order-package-sub">{{ order.package }} • {{ order.date }}</div>
                  </div>

                  <div class="order-amount-pill">
                    <span class="amount-val">
                      {{ order.amount > 0 ? (order.amount >= 1000000 ? 'Rp ' + (order.amount / 1000000).toFixed(1) + 'jt' : 'Rp ' + (order.amount / 1000).toFixed(0) + 'rb') : 'Layanan' }}
                    </span>
                    <span
                      class="status-dot-indicator"
                      :class="{
                        green: order.status === 'Terkonfirmasi' || order.status === 'Selesai',
                        orange: order.status === 'Menunggu DP' || order.status === 'Menunggu Verifikasi' || order.status === 'Baru'
                      }"
                    ></span>
                  </div>
                  <div class="order-row-arrow">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#94a3b8" stroke-width="2.2">
                      <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                  </div>
                </div>

                <!-- Mini Quick Actions Bar di Bawah List -->
                <div class="quick-shortcuts-row">
                  <button class="shortcut-pill" @click="handleQuickAction('Tambah Paket')">
                    <span class="shortcut-icon">+</span>
                    <span>Tambah Paket Baru</span>
                  </button>
                  <button class="shortcut-pill" @click="handleQuickAction('Atur Kalender')">
                    <span class="shortcut-icon">▦</span>
                    <span>Jadwal Booking</span>
                  </button>
                  <button class="shortcut-pill" @click="handleQuickAction('Lihat Laporan')">
                    <span class="shortcut-icon">↗</span>
                    <span>Laporan Keuangan</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Right Card: Donut Radial Chart (Breakdown Layanan) -->
            <div class="white-surface-card breakdown-card">
              <div class="breakdown-toggle-pill">
                <button
                  :class="{ active: breakdownTab === 'kategori' }"
                  @click="breakdownTab = 'kategori'"
                >
                  Kategori
                </button>
                <button
                  :class="{ active: breakdownTab === 'status' }"
                  @click="breakdownTab = 'status'"
                >
                  Status
                </button>
              </div>

              <!-- Radial / Donut SVG Chart Persis Referensi -->
              <div class="donut-chart-container">
                <svg viewBox="0 0 160 160" class="donut-svg">
                  <!-- Background Track Ring -->
                  <circle
                    cx="80"
                    cy="80"
                    r="60"
                    fill="none"
                    stroke="#f1f5f9"
                    stroke-width="14"
                  />

                  <!-- Arc 1: Sky Blue Segment -->
                  <circle
                    cx="80"
                    cy="80"
                    r="60"
                    fill="none"
                    stroke="#00b4d8"
                    stroke-width="14"
                    stroke-linecap="round"
                    stroke-dasharray="377"
                    :stroke-dashoffset="377 - (377 * serviceBreakdown.primaryPercent) / 100"
                    transform="rotate(-90 80 80)"
                  />

                  <!-- Arc 2: Rose Pink Segment -->
                  <circle
                    cx="80"
                    cy="80"
                    r="60"
                    fill="none"
                    stroke="#ff6b8b"
                    stroke-width="14"
                    stroke-linecap="round"
                    stroke-dasharray="377"
                    :stroke-dashoffset="377 - (377 * (100 - serviceBreakdown.primaryPercent)) / 100"
                    transform="rotate(60 80 80)"
                  />
                </svg>

                <!-- Nilai di Tengah Lingkaran Donut -->
                <div class="donut-center-metric">
                  <div class="metric-number">{{ serviceBreakdown.totalCount || '0' }}</div>
                  <div class="metric-label">Pesanan</div>
                </div>
              </div>

              <!-- Donut Legend Dua Kolom di Bawah -->
              <div class="donut-legend-footer">
                <div class="legend-col">
                  <div class="legend-dot-label">
                    <span class="legend-color-dot blue"></span>
                    <span class="legend-title">{{ serviceBreakdown.labelA }}</span>
                  </div>
                  <div class="legend-count">{{ serviceBreakdown.primaryPercent }}%</div>
                </div>

                <div class="legend-col">
                  <div class="legend-dot-label">
                    <span class="legend-color-dot pink"></span>
                    <span class="legend-title">{{ serviceBreakdown.labelB }}</span>
                  </div>
                  <div class="legend-count">{{ serviceBreakdown.secondaryPercent }}%</div>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- Placeholder Menu Lainnya -->
        <template v-else>
          <div class="placeholder-clean-panel">
            <div class="placeholder-icon-wrap">
              <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#6366f1" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </div>
            <h3>{{ activeMenu }}</h3>
            <p>Fitur modul ini sedang disiapkan.</p>
            <button class="action-btn-primary" @click="handleMenuClick('Dashboard')">
              ← Kembali ke Dashboard
            </button>
          </div>
        </template>
      </section>

      <!-- Simple Clean Footer -->
      <footer class="clean-footer">
        <span>© 2026 Kalila Wedding & Catering • All rights reserved</span>
        <span>Sistem Operasional Terintegrasi</span>
      </footer>
    </main>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

:global(*) {
  box-sizing: border-box;
}

:global(body) {
  margin: 0;
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f4f6fa;
  color: #1e293b;
  -webkit-font-smoothing: antialiased;
}

button {
  font-family: inherit;
  cursor: pointer;
  border: none;
  background: none;
}

/* ==================== SHELL LAYOUT ==================== */
.admin-shell {
  display: flex;
  min-height: 100vh;
  width: 100%;
  background: #f4f6fa;
}

/* ==================== 1. SIDEBAR DARK INDIGO ==================== */
.sidebar {
  width: 250px;
  min-width: 250px;
  background: #18172b; /* Dark sleek indigo navy seperti referensi Tuku Tiket */
  color: #9490b8;
  display: flex;
  flex-direction: column;
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 100;
  padding: 24px 16px 20px;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s ease;
  overflow-y: auto;
}

.brand {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 4px 8px 24px;
}

.brand-logo-circle {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: linear-gradient(135deg, #7c4dff, #ff4081);
  display: grid;
  place-items: center;
  color: #ffffff;
  font-weight: 800;
  font-size: 18px;
  box-shadow: 0 4px 12px rgba(124, 77, 255, 0.35);
  flex-shrink: 0;
}

.brand-text h2 {
  font-size: 18px;
  font-weight: 700;
  color: #ffffff;
  margin: 0;
  letter-spacing: -0.2px;
}

.brand-text .sub-label {
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 1.5px;
  color: #7b76a8;
  display: block;
  margin-top: 2px;
}

/* Sidebar Navigation Items */
.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 18px;
  flex: 1;
}

.menu-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.group-title {
  font-size: 11px;
  font-weight: 700;
  color: #635f8b;
  letter-spacing: 0.8px;
  padding: 6px 12px 4px;
}

.nav-button {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 12px;
  color: #8e8aa8;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.2s ease;
  width: 100%;
  text-align: left;
}

.nav-button:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #ffffff;
}

.nav-button.active {
  background: #252244;
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 4px 14px rgba(24, 23, 43, 0.3);
}

.nav-button.active .icon-wrap {
  color: #a78bfa;
}

.icon-wrap {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #716c96;
}

.icon-wrap svg {
  width: 18px;
  height: 18px;
}

.nav-label {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.menu-pill-badge {
  background: #ff4757;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 10px;
}

/* Sidebar Footer */
.sidebar-user-footer {
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.footer-status-pill {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  color: #78739e;
  padding: 0 6px;
}

.live-indicator {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 8px #10b981;
}

.preview-website-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  color: #b1adce;
  font-size: 11px;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.2s;
}

.preview-website-link:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.logout-sidebar-btn {
  width: 100%;
  border: 1px solid rgba(248, 113, 113, 0.25);
  color: #fca5a5;
  cursor: pointer;
}

.logout-sidebar-btn:hover {
  background: rgba(239, 68, 68, 0.16);
  color: #fee2e2;
}

/* ==================== 2. MAIN BODY & TOPBAR ==================== */
.main-body {
  margin-left: 250px;
  width: calc(100% - 250px);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f4f6fa;
  transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1), width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

/* TOPBAR */
.topbar {
  height: 68px;
  background: #ffffff;
  border-bottom: 1px solid #eef2f6;
  padding: 0 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 50;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.menu-toggle-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  color: #475569;
  transition: background 0.2s;
}

.menu-toggle-btn:hover {
  background: #f1f5f9;
}

.topbar-search {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 20px;
  padding: 7px 16px;
  width: 320px;
}

.topbar-search input {
  border: none;
  outline: none;
  background: transparent;
  font-size: 12px;
  color: #1e293b;
  width: 100%;
}

.topbar-search input::placeholder {
  color: #94a3b8;
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.topbar-icon-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  position: relative;
  transition: background 0.2s;
}

.topbar-icon-btn:hover {
  background: #f1f5f9;
}

.bell-badge-dot {
  position: absolute;
  top: 7px;
  right: 8px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ff4757;
  border: 1.5px solid #ffffff;
}

.notif-wrapper {
  position: relative;
}

.bell-count-badge {
  position: absolute;
  top: 2px;
  right: 2px;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  border-radius: 999px;
  background: #ef4444;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
  border: 1.5px solid #ffffff;
}

.notif-dropdown {
  position: absolute;
  top: 46px;
  right: 0;
  width: 340px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
  z-index: 200;
  overflow: hidden;
}

.notif-dd-header {
  padding: 12px 14px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.notif-dd-title { display: block; font-size: 13px; font-weight: 700; color: #0f172a; }
.notif-dd-sub { font-size: 11px; color: #64748b; }
.notif-mark-all-btn {
  border: none;
  background: #eef2ff;
  color: #4f46e5;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.notif-empty {
  padding: 24px 16px;
  text-align: center;
  font-size: 12px;
  color: #64748b;
}

.notif-dd-list {
  max-height: 320px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.notif-item {
  width: 100%;
  text-align: left;
  padding: 11px 14px;
  border: none;
  border-bottom: 1px solid #f1f5f9;
  background: #ffffff;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: background 0.15s;
}
.notif-item:hover { background: #f8fafc; }
.notif-item.unread { background: #fffbeb; }
.notif-item-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.notif-customer { font-size: 12px; font-weight: 700; color: #0f172a; }
.notif-time { font-size: 10px; color: #64748b; }
.notif-pkg { font-size: 11px; color: #475569; }
.notif-item-bottom { display: flex; justify-content: space-between; align-items: center; margin-top: 2px; }
.notif-status-pill {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
}
.notif-status-pill.menunggu_dp,
.notif-status-pill.menunggu_verifikasi { background: #fef3c7; color: #b45309; }
.notif-status-pill.terkonfirmasi { background: #dcfce7; color: #166534; }
.notif-price { font-size: 11px; font-weight: 700; color: #0f172a; }

.notif-dd-footer {
  width: 100%;
  padding: 10px 14px;
  border: none;
  border-top: 1px solid #f1f5f9;
  background: #f8fafc;
  color: #4f46e5;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.notif-dd-footer:hover { background: #eef2ff; }

.live-order-toast {
  position: fixed;
  top: 78px;
  right: 24px;
  z-index: 9999;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 12px;
  background: #0f172a;
  color: #ffffff;
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.25);
  cursor: pointer;
}
.live-toast-icon { font-size: 18px; }
.live-toast-text { display: flex; flex-direction: column; gap: 2px; font-size: 12px; }
.live-toast-text span { color: #cbd5e1; font-size: 11px; }
.live-toast-close { border: none; background: transparent; color: #94a3b8; cursor: pointer; font-size: 13px; }

.topbar-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-left: 8px;
  border-left: 1px solid #eef2f6;
}

.profile-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f97316, #fb923c);
  color: #ffffff;
  display: grid;
  place-items: center;
  font-size: 13px;
  font-weight: 700;
}

.profile-meta {
  display: flex;
  flex-direction: column;
}

.profile-name {
  font-size: 12px;
  font-weight: 600;
  color: #1e293b;
}

.profile-role {
  font-size: 10px;
  color: #94a3b8;
}

/* ==================== 3. CONTENT CANVAS ==================== */
.content-canvas {
  padding: 30px 32px 40px;
  flex: 1;
}

.dashboard-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 24px;
}

.page-title {
  font-size: 26px;
  font-weight: 800;
  color: #0f172a;
  margin: 0;
  letter-spacing: -0.4px;
}

.page-subtitle {
  font-size: 13px;
  color: #64748b;
  margin: 4px 0 0;
}

.action-btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #6366f1;
  color: #ffffff;
  padding: 9px 18px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.25);
  transition: all 0.2s;
}

.action-btn-primary:hover {
  background: #4f46e5;
  transform: translateY(-1px);
}

/* ==================== 4. ROW STAT CARDS ==================== */
.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 18px;
  margin-bottom: 24px;
}

.clickable-stat-card {
  cursor: pointer;
  user-select: none;
}
.clickable-stat-card:hover {
  transform: translateY(-3px);
  border-color: #cbd5e1;
}
.clickable-order-row {
  cursor: pointer;
}
.clickable-order-row:hover .order-row-arrow svg {
  stroke: #4f46e5;
  transform: translateX(2px);
}
.order-row-arrow {
  margin-left: auto;
  display: flex;
  align-items: center;
  transition: transform 0.2s;
}

.stat-box-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 20px 22px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 12px rgba(24, 23, 43, 0.04);
  border: 1px solid rgba(226, 232, 240, 0.6);
  transition: transform 0.2s, box-shadow 0.2s;
}

.stat-box-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(24, 23, 43, 0.07);
}

.squircle-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  color: #ffffff;
  flex-shrink: 0;
}

/* Gradients sesuai referensi Tuku Tiket */
.squircle-icon.purple {
  background: linear-gradient(135deg, #7f56d9, #9b72f2);
  box-shadow: 0 6px 16px rgba(127, 86, 217, 0.25);
}

.squircle-icon.blue {
  background: linear-gradient(135deg, #00b4d8, #48cae4);
  box-shadow: 0 6px 16px rgba(0, 180, 216, 0.25);
}

.squircle-icon.pink {
  background: linear-gradient(135deg, #ff6b8b, #ff8e53);
  box-shadow: 0 6px 16px rgba(255, 107, 139, 0.25);
}

.squircle-icon.green {
  background: linear-gradient(135deg, #10b981, #34d399);
  box-shadow: 0 6px 16px rgba(16, 185, 129, 0.25);
}

.stat-body {
  display: flex;
  flex-direction: column;
}

.stat-value-text {
  font-size: 24px;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.1;
  letter-spacing: -0.5px;
}

.stat-label-text {
  font-size: 11px;
  font-weight: 500;
  color: #64748b;
  margin-top: 4px;
}

/* ==================== 5. MIDDLE GRID (CHART & WEATHER) ==================== */
.middle-layout-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.85fr) minmax(290px, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.white-surface-card {
  background: #ffffff;
  border-radius: 18px;
  padding: 24px;
  box-shadow: 0 2px 14px rgba(24, 23, 43, 0.04);
  border: 1px solid rgba(226, 232, 240, 0.6);
}

.card-header-clean {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.card-heading-title {
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.card-sub-muted {
  font-size: 11px;
  color: #94a3b8;
  margin: 2px 0 0;
}

.period-pill-toggle {
  background: #eef2ff;
  border-radius: 20px;
  padding: 4px 12px;
}

.pill-active {
  font-size: 11px;
  font-weight: 600;
  color: #4f46e5;
}

/* SIMPLE LAYMAN-FRIENDLY BAR CHART */
.simple-bar-chart-wrap {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.simple-bar-body {
  display: flex;
  gap: 10px;
  align-items: stretch;
  height: 200px;
}

.simple-y-axis {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px 0 24px;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-align: right;
  min-width: 58px;
  flex-shrink: 0;
}

.simple-bars-area {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.simple-grid-lines {
  position: absolute;
  left: 0;
  right: 0;
  top: 22px;
  bottom: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.simple-grid-lines .grid-line {
  border-top: 1px dashed #e2e8f0;
  width: 100%;
}

.simple-grid-lines .grid-line.solid {
  border-top: 1.5px solid #cbd5e1;
}

.simple-bars-row {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-around;
  align-items: stretch;
  gap: 8px;
  height: 100%;
  padding: 0 6px;
}

.simple-bar-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  min-width: 0;
}

.simple-bar-val {
  font-size: 10.5px;
  font-weight: 700;
  color: #0f172a;
  height: 20px;
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.simple-bar-val.zero {
  color: #94a3b8;
  font-weight: 500;
}

.simple-bar-val.peak {
  color: #047857;
}

.simple-bar-track {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 2px;
}

.simple-bar-fill {
  width: 100%;
  max-width: 44px;
  background: linear-gradient(180deg, #34d399 0%, #10b981 100%);
  border-radius: 8px 8px 3px 3px;
  transition: height 0.3s ease, transform 0.2s ease, filter 0.2s ease;
}

.simple-bar-fill.peak {
  background: linear-gradient(180deg, #10b981 0%, #047857 100%);
  box-shadow: 0 4px 12px rgba(5, 150, 105, 0.28);
}

.simple-bar-fill.empty {
  background: #e2e8f0;
  border-radius: 3px;
}

.simple-bar-col:hover .simple-bar-fill:not(.empty) {
  filter: brightness(1.06);
  transform: translateY(-2px);
}

.simple-bar-xlabel {
  height: 22px;
  display: flex;
  align-items: center;
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  white-space: nowrap;
}

.simple-chart-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #065f46;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 12px;
}

.simple-chart-summary .summary-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
  flex-shrink: 0;
}

/* MONTHLY CATEGORY PIE CHART CARD */
.monthly-pie-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  min-height: 250px;
}

.pie-card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.pie-month-badge {
  padding: 4px 10px;
  border-radius: 999px;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.pie-visual-wrap {
  position: relative;
  width: 136px;
  height: 136px;
  margin: 0 auto;
  display: grid;
  place-items: center;
}

.pie-svg {
  width: 100%;
  height: 100%;
}

.pie-center-label {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1.1;
}

.pie-total-num {
  font-size: 24px;
  font-weight: 800;
  color: #0f172a;
}

.pie-total-sub {
  font-size: 11px;
  color: #64748b;
  font-weight: 600;
}

.pie-legend-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pie-legend-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #f8fafc;
}

.legend-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.legend-dot.indigo { background: #6366f1; }
.legend-dot.orange { background: #f97316; }
.legend-name { font-weight: 600; color: #334155; }
.legend-right { display: flex; align-items: center; gap: 4px; color: #64748b; font-size: 12px; }
.legend-right strong { color: #0f172a; font-weight: 700; }

/* ==================== 6. BOTTOM GRID (ORDERS & DONUT) ==================== */
.bottom-layout-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.85fr) minmax(290px, 1fr);
  gap: 20px;
}

.link-btn-clean {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #6366f1;
  font-size: 12px;
  font-weight: 600;
  transition: opacity 0.2s;
}

.link-btn-clean:hover {
  opacity: 0.8;
}

/* ORDERS LIST */
.orders-list-clean {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.order-item-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #f8fafc;
  transition: background 0.2s;
}

.order-item-row:hover {
  background: #f1f5f9;
}

.client-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
  flex-shrink: 0;
}

.order-client-info {
  flex: 1;
  min-width: 0;
}

.client-name {
  font-size: 13px;
  font-weight: 700;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.order-package-sub {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.order-amount-pill {
  display: flex;
  align-items: center;
  gap: 8px;
}

.amount-val {
  font-size: 13px;
  font-weight: 800;
  color: #0f172a;
}

.status-dot-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-dot-indicator.green {
  background: #10b981;
}

.status-dot-indicator.orange {
  background: #f59e0b;
}

/* Quick Shortcuts Row */
.quick-shortcuts-row {
  display: flex;
  gap: 10px;
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px dashed #e2e8f0;
}

.shortcut-pill {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  color: #475569;
  font-size: 11px;
  font-weight: 600;
  transition: all 0.2s;
}

.shortcut-pill:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
  color: #0f172a;
}

.shortcut-icon {
  color: #6366f1;
  font-weight: bold;
}

/* Empty State */
.empty-orders-state {
  text-align: center;
  padding: 30px 16px;
  color: #64748b;
}

.empty-icon-circle {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #f1f5f9;
  display: grid;
  place-items: center;
  margin: 0 auto 10px;
}

.btn-sm-primary {
  background: #6366f1;
  color: #ffffff;
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
  margin-top: 10px;
}

/* BREAKDOWN DONUT CARD */
.breakdown-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.breakdown-toggle-pill {
  display: flex;
  background: #f1f5f9;
  border-radius: 20px;
  padding: 3px;
  width: fit-content;
  margin: 0 auto 12px;
}

.breakdown-toggle-pill button {
  padding: 5px 14px;
  border-radius: 18px;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  transition: all 0.2s;
}

.breakdown-toggle-pill button.active {
  background: #6366f1;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(99, 102, 241, 0.25);
}

.donut-chart-container {
  position: relative;
  width: 140px;
  height: 140px;
  margin: 10px auto;
}

.donut-svg {
  width: 100%;
  height: 100%;
}

.donut-center-metric {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.metric-number {
  font-size: 24px;
  font-weight: 800;
  color: #0f172a;
  line-height: 1;
}

.metric-label {
  font-size: 10px;
  color: #94a3b8;
  margin-top: 3px;
}

.donut-legend-footer {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid #f1f5f9;
}

.legend-col {
  text-align: center;
}

.legend-dot-label {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 11px;
  color: #64748b;
}

.legend-color-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.legend-color-dot.blue { background: #00b4d8; }
.legend-color-dot.pink { background: #ff6b8b; }

.legend-count {
  font-size: 16px;
  font-weight: 800;
  color: #0f172a;
  margin-top: 2px;
}

/* ==================== 7. FOOTER ==================== */
.clean-footer {
  padding: 20px 32px;
  background: #ffffff;
  border-top: 1px solid #eef2f6;
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #94a3b8;
}

/* Placeholder Panel */
.placeholder-clean-panel {
  background: #ffffff;
  border-radius: 18px;
  padding: 60px 24px;
  text-align: center;
  box-shadow: 0 2px 14px rgba(24, 23, 43, 0.04);
  max-width: 500px;
  margin: 40px auto;
}

.placeholder-icon-wrap {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: #eef2ff;
  display: grid;
  place-items: center;
  margin: 0 auto 16px;
}

.placeholder-clean-panel h3 {
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 6px;
}

.placeholder-clean-panel p {
  font-size: 12px;
  color: #64748b;
  margin: 0 0 20px;
}

/* ==================== 8. COLLAPSED SIDEBAR & RESPONSIVE ==================== */
.admin-shell.sidebar-collapsed .sidebar {
  width: 72px;
  min-width: 72px;
  padding: 20px 10px;
}

.admin-shell.sidebar-collapsed .brand-text,
.admin-shell.sidebar-collapsed .group-title,
.admin-shell.sidebar-collapsed .nav-label,
.admin-shell.sidebar-collapsed .menu-pill-badge,
.admin-shell.sidebar-collapsed .sidebar-user-footer {
  display: none;
}

.admin-shell.sidebar-collapsed .nav-button {
  justify-content: center;
  padding: 12px 0;
}

.admin-shell.sidebar-collapsed .main-body {
  margin-left: 72px;
  width: calc(100% - 72px);
}

@media (max-width: 1200px) {
  .stats-row {
    grid-template-columns: repeat(2, 1fr);
  }

  .middle-layout-grid,
  .bottom-layout-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .sidebar {
    width: 64px;
    min-width: 64px;
    padding: 16px 8px;
  }

  .brand-text,
  .group-title,
  .nav-label,
  .menu-pill-badge,
  .sidebar-user-footer {
    display: none;
  }

  .nav-button {
    justify-content: center;
    padding: 12px 0;
  }

  .main-body {
    margin-left: 64px;
    width: calc(100% - 64px);
  }

  .topbar {
    padding: 0 16px;
  }

  .topbar-search {
    display: none;
  }

  .content-canvas {
    padding: 20px 16px;
  }

  .stats-row {
    grid-template-columns: 1fr;
  }
}
</style>
