const CalendarBlock = require('../models/CalendarBlock');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Package = require('../models/Package');
const { getDateRange } = require('../utils/dateUtils');
const { getMonthCalendarForAdmin } = require('./availabilityService');
const AppError = require('../utils/AppError');

/**
 * Mengambil ikhtisar kalender admin untuk bulan tertentu beserta daftar acara aktif & blokir
 */
async function getAdminCalendar(month, category) {
  const monthRegex = new RegExp(`^${month}-`);
  const filter = {
    eventDate: { $regex: monthRegex },
    status: { $in: ['menunggu_dp', 'menunggu_verifikasi', 'terkonfirmasi', 'berlangsung', 'selesai'] },
  };
  if (category && category !== 'semua') {
    filter.category = category;
  }

  const blockFilter = {
    date: { $regex: monthRegex },
  };
  if (category && category !== 'semua') {
    blockFilter.$or = [{ category }, { category: 'semua' }];
  }

  const [calendar, bookings, blocks] = await Promise.all([
    getMonthCalendarForAdmin(month, category),
    Booking.find(filter)
      .populate('customer', 'name phone email')
      .populate('package', 'name price category description')
      .sort({ eventDate: 1 })
      .lean(),
    CalendarBlock.find(blockFilter).sort({ date: 1 }).lean(),
  ]);

  return {
    calendar,
    events: bookings.map((b) => ({
      _id: b._id,
      id: b.bookingNumber || b._id,
      bookingNumber: b.bookingNumber,
      date: b.eventDate,
      eventDate: b.eventDate,
      eventName: b.eventName,
      category: b.category,
      customerName: b.customerSnapshot?.name || b.customer?.name || b.contactName || 'Klien',
      customerPhone: b.customerSnapshot?.phone || b.customer?.phone || b.contactPhone || '',
      packageName: b.packageSnapshot?.name || b.package?.name || 'Paket Layanan',
      packagePrice: b.packageSnapshot?.price ?? b.totalPrice ?? null,
      packageDescription: b.packageSnapshot?.description || b.package?.description || b.notes || '',
      location: b.location,
      notes: b.notes || '',
      formData: b.formData || {},
      status: b.status,
      paymentStatus: b.paymentStatus,
      totalPrice: b.totalPrice,
      guestCount: b.guestCount,
    })),
    blocks: blocks.map((blk) => ({
      _id: blk._id,
      id: blk._id,
      date: blk.date,
      dateStr: blk.date,
      category: blk.category,
      reason: blk.reason || 'Diblokir admin',
      createdAt: blk.createdAt ? blk.createdAt.toISOString().split('T')[0] : '',
    })),
  };
}

/**
 * Membuat blokir tanggal kalender (tunggal atau rentang), aman dari race condition (E11000)
 */
async function createCalendarBlocks({ category, date, dateFrom, dateTo, reason }, userId) {
  let datesToBlock = [];

  if (date) {
    datesToBlock = [date];
  } else if (dateFrom && dateTo) {
    datesToBlock = getDateRange(dateFrom, dateTo);
  }

  const categoriesToBlock = category === 'semua' ? ['dekor', 'catering', 'wedding'] : [category];
  const created = [];
  const skipped = [];

  for (const d of datesToBlock) {
    for (const targetCategory of categoriesToBlock) {
      // Cek keberadaan awal
      const existing = await CalendarBlock.findOne({ date: d, category: targetCategory });
      if (existing) {
        skipped.push({ date: d, category: targetCategory, reason: 'Sudah diblokir sebelumnya' });
        continue;
      }

      try {
        const block = await CalendarBlock.create({
          date: d,
          category: targetCategory,
          reason: reason || '',
          createdBy: userId,
        });
        created.push({
          id: block._id,
          _id: block._id,
          date: block.date,
          category: block.category,
          reason: block.reason,
        });
      } catch (err) {
        // Tangani race condition jika ada bentrok indeks unik E11000
        if (err.code === 11000) {
          skipped.push({ date: d, category: targetCategory, reason: 'Sudah diblokir sebelumnya' });
        } else {
          throw err;
        }
      }
    }
  }

  return { created, skipped };
}

/**
 * Menghapus blokir tanggal kalender berdasarkan ID
 */
async function deleteCalendarBlock(id) {
  const block = await CalendarBlock.findByIdAndDelete(id);
  if (!block) {
    throw new AppError('Blokir kalender tidak ditemukan', 404);
  }

  return {
    message: 'Blokir tanggal kalender berhasil dihapus',
  };
}

module.exports = {
  getAdminCalendar,
  createCalendarBlocks,
  deleteCalendarBlock,
};

