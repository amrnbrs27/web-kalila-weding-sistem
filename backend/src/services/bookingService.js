const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Package = require('../models/Package');
const Setting = require('../models/Setting');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { isDateAvailable } = require('./availabilityService');
const { withSlotLock } = require('./slotService');
const { getBookingBilling } = require('./paymentService');
const emailService = require('./email/emailService');
const AppError = require('../utils/AppError');
const { isDateInPast } = require('../utils/dateUtils');

/**
 * Validasi spesifik aturan form kategori dan jumlah tamu
 */
function validateCategoryFormData(category, guestCount, formData = {}) {
  if (category === 'dekor') {
    for (const key of Object.keys(formData)) {
      if (key !== 'decorArea' && key !== 'decorImage' && key !== 'selfDesignId' && key !== 'spkAttachments') {
        throw new AppError(`Field "${key}" tidak diizinkan untuk kategori dekor`, 400);
      }
    }
  } else if (category === 'catering') {
    const hasStallItems = Array.isArray(formData?.stallItems) && formData.stallItems.length > 0;
    if ((!guestCount || guestCount < 1) && !hasStallItems) {
      throw new AppError('Jumlah tamu (guestCount) wajib diisi untuk kategori catering', 400);
    }
    const allowedCateringKeys = [
      'servingTime',
      'prasmananPackageName',
      'prasmananPrice',
      'prasmananPortions',
      'stallItems',
      'spkAttachments',
    ];
    for (const key of Object.keys(formData)) {
      if (!allowedCateringKeys.includes(key)) {
        throw new AppError(`Field "${key}" tidak diizinkan untuk kategori catering`, 400);
      }
    }
    if (formData.servingTime && typeof formData.servingTime === 'string') {
      formData.servingTime = formData.servingTime.trim();
      if (formData.servingTime === '') {
        delete formData.servingTime;
      } else if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(formData.servingTime)) {
        throw new AppError('Format waktu penyajian (servingTime) harus berupa "HH:mm" (contoh: 11:30 atau 18:30)', 400);
      }
    }
  } else if (category === 'wedding') {
    if (!guestCount || guestCount < 1) {
      throw new AppError('Jumlah tamu (guestCount) wajib diisi untuk kategori wedding', 400);
    }
    for (const key of Object.keys(formData)) {
      if (key !== 'additionalNeeds' && key !== 'spkAttachments') {
        throw new AppError(`Field "${key}" tidak diizinkan untuk kategori wedding`, 400);
      }
    }
  }
}

/**
 * Menyimpan booking dengan penanganan bentrok kode bookingNumber (E11000 retry hingga 5 kali)
 */
async function saveBookingWithRetry(bookingDoc, { session } = {}, maxRetries = 5) {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      if (session) {
        return await bookingDoc.save({ session });
      }
      return await bookingDoc.save();
    } catch (err) {
      if (err.code === 11000 && err.keyPattern && err.keyPattern.bookingNumber) {
        attempt++;
        bookingDoc.bookingNumber = undefined; // trigger hook regenerate candidate
        if (attempt >= maxRetries) {
          throw new AppError('Gagal menghasilkan nomor booking yang unik setelah 5 percobaan', 500);
        }
      } else {
        throw err;
      }
    }
  }
}

/**
 * Proyeksi respons pesanan untuk pelanggan
 */
function formatCustomerBookingResponse(booking) {
  const doc = booking.toObject ? booking.toObject() : booking;
  return {
    _id: doc._id,
    bookingNumber: doc.bookingNumber,
    status: doc.status,
    paymentStatus: doc.paymentStatus,
    category: doc.category,
    customerSnapshot: doc.customerSnapshot,
    packageSnapshot: doc.packageSnapshot,
    totalPrice: doc.totalPrice ?? doc.packageSnapshot?.price ?? 0,
    eventDate: doc.eventDate,
    eventName: doc.eventName,
    location: doc.location,
    guestCount: doc.guestCount,
    notes: doc.notes,
    formData: doc.formData,
    dpAmount: doc.dpAmount,
    expiresAt: doc.expiresAt,
    cancelReason: doc.cancelReason || '',
    statusHistory: (doc.statusHistory || []).map((h) => ({
      status: h.status,
      at: h.at,
      note: h.note || '',
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * 1. Pembuatan pesanan oleh pelanggan publik
 */
async function createCustomerBooking(data, user) {
  // 1. Validasi paket
  const pkg = await Package.findById(data.packageId);
  if (!pkg || !pkg.isActive) {
    throw new AppError('Paket tidak ditemukan atau sedang tidak aktif', 404);
  }

  // 2. Validasi form khusus kategori
  validateCategoryFormData(pkg.category, data.guestCount, data.formData);

  // 3. Cek ketersediaan tanggal
  const avail = await isDateAvailable(pkg.category, data.eventDate);
  if (!avail.available) {
    if (avail.status === 'lewat') {
      throw new AppError(avail.reason || 'Tanggal acara sudah lewat', 400);
    }
    throw new AppError(
      avail.reason || `Tanggal ${data.eventDate} sudah tidak tersedia (${avail.status})`,
      409
    );
  }

  // 4. Cek pesanan aktif ganda untuk paket dan tanggal yang sama oleh pelanggan yang sama
  const existingActive = await Booking.findOne({
    customer: user._id,
    package: pkg._id,
    eventDate: data.eventDate,
    status: { $in: ['menunggu_dp', 'menunggu_verifikasi'] },
  });
  if (existingActive) {
    throw new AppError(
      'Anda sudah memiliki pesanan aktif yang menunggu pembayaran/verifikasi untuk paket dan tanggal ini',
      409
    );
  }

  // 5. Ambil pengaturan untuk DP dan batas waktu pembayaran
  const settings = await Setting.getSettings();
  const dpAmount = settings.dpAmount ?? 1000000;
  let computedTotalPrice = data.totalPrice !== undefined ? data.totalPrice : pkg.price;
  if (pkg.category === 'catering') {
    const pPrice = Number(data.formData?.prasmananPrice) || Number(pkg.price) || 0;
    const pPortions = Number(data.formData?.prasmananPortions) || Number(data.guestCount) || 0;
    const prasmananTotal = pPrice * pPortions;
    const stallsTotal = Array.isArray(data.formData?.stallItems)
      ? data.formData.stallItems.reduce(
          (sum, s) => sum + (Number(s.pricePerPortion) || 0) * (Number(s.portions) || 0),
          0
        )
      : 0;
    if (prasmananTotal + stallsTotal > 0) {
      computedTotalPrice = prasmananTotal + stallsTotal;
    }
  }
  const deadlineHours = settings.paymentDeadlineHours ?? 24;
  const expiresAt = new Date(Date.now() + deadlineHours * 60 * 60 * 1000);

  // 6. Buat dokumen Booking baru
  const newBooking = new Booking({
    customer: user._id,
    customerSnapshot: {
      name: data.contactName || user.name,
      phone: data.contactPhone || user.phone,
      email: data.contactEmail || user.email,
    },
    package: pkg._id,
    packageSnapshot: {
      name: pkg.name,
      price: pkg.price,
      category: pkg.category,
    },
    category: pkg.category,
    eventDate: data.eventDate,
    eventName: data.eventName,
    location: data.location,
    guestCount: data.guestCount,
    notes: data.notes || '',
    formData: data.formData || {},
    source: 'website',
    status: 'menunggu_dp',
    paymentStatus: 'belum_dp',
    dpAmount,
    totalPrice: computedTotalPrice,
    expiresAt,
    statusHistory: [
      {
        status: 'menunggu_dp',
        at: new Date(),
        by: null,
        note: 'Pesanan dibuat oleh pelanggan',
      },
    ],
  });

  const saved = await saveBookingWithRetry(newBooking);

  // Pemicu email notifikasi pesanan baru ke admin dan owner (dibungkus try/catch)
  try {
    await emailService.triggerBookingCreatedEmails(saved, settings);
  } catch (err) {
    console.error('[Email Trigger Error] createCustomerBooking:', err.message);
  }

  return formatCustomerBookingResponse(saved);
}

/**
 * 2. Mengambil riwayat pesanan pelanggan sendiri
 */
async function getCustomerBookings(userId, { status, page = 1, limit = 10 }) {
  const query = { customer: userId };
  if (status) {
    query.status = status;
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Booking.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(query),
  ]);

  return {
    items: items.map(formatCustomerBookingResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * 3. Mengambil detail pesanan pelanggan sendiri
 */
async function getCustomerBookingById(id, userId) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findOne({ _id: id, customer: userId });
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const payments = await Payment.find({ booking: booking._id }).lean();
  const fullBilling = getBookingBilling(booking, payments);
  const formatted = formatCustomerBookingResponse(booking);
  formatted.billing = {
    total: fullBilling.total,
    dpPaid: fullBilling.dpPaid,
    remaining: fullBilling.remaining,
  };

  return formatted;
}

/**
 * 4. Daftar pesanan untuk admin
 */
async function getAdminBookings(query) {
  const filter = {};

  if (query.category) filter.category = query.category;
  if (query.status) filter.status = query.status;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.source) filter.source = query.source;

  if (query.dateFrom || query.dateTo) {
    filter.eventDate = {};
    if (query.dateFrom) filter.eventDate.$gte = query.dateFrom;
    if (query.dateTo) filter.eventDate.$lte = query.dateTo;
  }

  if (query.q) {
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { bookingNumber: regex },
      { 'customerSnapshot.name': regex },
      { 'customerSnapshot.phone': regex },
      { eventName: regex },
    ];
  }

  const sortMap = {
    terbaru: { createdAt: -1 },
    terlama: { createdAt: 1 },
    tanggal_acara_asc: { eventDate: 1 },
    tanggal_acara_desc: { eventDate: -1 },
  };
  const sort = sortMap[query.sort] || { createdAt: -1 };

  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  const [rawItems, total] = await Promise.all([
    Booking.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  const bookingIds = rawItems.map((b) => b._id);
  const pendingPayments = bookingIds.length > 0
    ? await Payment.find({
        booking: { $in: bookingIds },
        type: 'dp',
        status: 'pending',
      })
        .sort({ createdAt: -1 })
        .lean()
    : [];

  const pendingPaymentMap = new Map();
  for (const p of pendingPayments) {
    const key = String(p.booking);
    if (!pendingPaymentMap.has(key)) {
      pendingPaymentMap.set(key, {
        _id: p._id,
        amount: p.amount,
        method: p.method || 'transfer',
        proofUrl: p.proof?.url || '',
        createdAt: p.createdAt,
      });
    }
  }

  const items = rawItems.map((b) => ({
    ...b,
    pendingDpPayment: pendingPaymentMap.get(String(b._id)) || null,
  }));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * 5. Detail lengkap pesanan untuk admin
 */
async function getAdminBookingById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findById(id).lean();
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const rawPayments = await Payment.find({ booking: id })
    .sort({ createdAt: -1 })
    .lean();

  // Sanitasi publicId Cloudinary agar tidak terekspos
  const payments = rawPayments.map((p) => {
    const pCopy = { ...p };
    if (pCopy.proof) {
      delete pCopy.proof.publicId;
    }
    return pCopy;
  });

  const billing = getBookingBilling(booking, rawPayments);

  return {
    booking,
    payments,
    billing,
  };
}

/**
 * 6. Pembaruan status pesanan oleh admin
 */
async function updateBookingStatus(id, { status: newStatus, reason, refundNote }, adminId) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const cur = booking.status;

  // Status akhir tidak bisa diubah
  if (cur === 'selesai' || cur === 'dibatalkan') {
    throw new AppError(`Pesanan dengan status "${cur}" sudah final dan tidak dapat diubah`, 409);
  }

  // Larangan eksplisit mengubah menjadi terkonfirmasi via endpoint ini
  if (newStatus === 'terkonfirmasi') {
    throw new AppError(
      'Perubahan status menjadi terkonfirmasi hanya dapat dilakukan lewat persetujuan pembayaran atau DP manual',
      400
    );
  }

  // Validasi transisi status
  const validTransitions = {
    menunggu_dp: ['selesai', 'dibatalkan'],
    menunggu_verifikasi: ['selesai', 'dibatalkan'],
    terkonfirmasi: ['berlangsung', 'selesai', 'dibatalkan'],
    berlangsung: ['selesai', 'dibatalkan'],
  };

  const allowed = validTransitions[cur] || [];
  if (!allowed.includes(newStatus)) {
    throw new AppError(
      `Transisi status dari "${cur}" ke "${newStatus}" tidak diizinkan`,
      400
    );
  }

  // Pembatalan wajib menyertakan alasan
  if (newStatus === 'dibatalkan' && (!reason || !reason.trim())) {
    throw new AppError('Alasan pembatalan wajib diisi', 400);
  }

  const updateFields = {
    status: newStatus,
    $push: {
      statusHistory: {
        status: newStatus,
        at: new Date(),
        by: adminId,
        note: reason || refundNote || `Status diubah menjadi ${newStatus}`,
      },
    },
  };

  if (newStatus === 'dibatalkan') {
    updateFields.cancelReason = reason;
    if (refundNote) {
      updateFields.refundNote = refundNote;
    }
  }

  if (newStatus === 'dibatalkan') {
    return await mongoose.connection.transaction(async (session) => {
      const updated = await Booking.findOneAndUpdate(
        { _id: id, status: cur },
        updateFields,
        { session, returnDocument: 'after', runValidators: true }
      );

      if (!updated) {
        throw new AppError('Status pesanan telah berubah oleh proses lain', 409);
      }

      // Tolak semua pembayaran pending yang masih menggantung
      await Payment.updateMany(
        { booking: id, status: 'pending' },
        {
          status: 'rejected',
          rejectionReason: 'Pesanan dibatalkan',
          verifiedBy: adminId,
          verifiedAt: new Date(),
        },
        { session }
      );

      return updated;
    });
  }

  // Update atomik dengan pengecekan status saat ini agar aman dari bentrok konkuren dua admin
  const updated = await Booking.findOneAndUpdate(
    { _id: id, status: cur },
    updateFields,
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    throw new AppError('Status pesanan telah berubah oleh proses lain', 409);
  }

  return updated;
}

/**
 * 7. Pembuatan pesanan manual oleh admin
 */
async function createManualBooking(data, adminId) {
  let category;
  let packageSnapshot;
  let pkgId = null;

  if (data.packageId) {
    const pkg = await Package.findById(data.packageId);
    if (!pkg || !pkg.isActive) {
      throw new AppError('Paket tidak ditemukan atau sedang tidak aktif', 404);
    }
    category = pkg.category;
    packageSnapshot = {
      name: pkg.name,
      price: pkg.price,
      category: pkg.category,
      description: pkg.description || data.packageSnapshot?.description || '',
    };
    pkgId = pkg._id;
  } else {
    // Tanpa packageId: diizinkan untuk kategori dekor maupun catering manual
    const reqCategory = data.category || 'dekor';
    category = reqCategory;
    packageSnapshot = {
      name: data.packageSnapshot?.name || (reqCategory === 'dekor' ? 'Dekorasi Custom' : 'Catering Custom'),
      price: data.packageSnapshot?.price !== undefined ? data.packageSnapshot.price : (data.totalPrice ?? null),
      category: reqCategory,
      description: data.packageSnapshot?.description || data.notes || '',
    };
  }

  // Validasi form data kategori (defaultkan guestCount jika catering manual)
  const effectiveGuestCount = data.guestCount || (category === 'catering' ? 100 : null);
  validateCategoryFormData(category, effectiveGuestCount, data.formData || {});

  // Penentuan snapshot pelanggan
  let customerId = null;
  let customerSnapshot;

  if (data.customerId) {
    const custUser = await User.findById(data.customerId);
    if (!custUser) {
      throw new AppError('Akun pelanggan (customerId) tidak ditemukan', 400);
    }
    customerId = custUser._id;
    customerSnapshot = {
      name: data.contactName !== undefined && data.contactName !== '' ? data.contactName : custUser.name,
      phone: data.contactPhone !== undefined && data.contactPhone !== '' ? data.contactPhone : custUser.phone,
      email: data.contactEmail !== undefined ? data.contactEmail : custUser.email,
    };
  } else if (data.customer) {
    customerSnapshot = {
      name: data.customer.name,
      phone: data.customer.phone,
      email: data.customer.email || '',
    };
  } else {
    throw new AppError('Data pelanggan (customerId atau customer) wajib diisi', 400);
  }

  const settings = await Setting.getSettings();
  const dpAmount = settings.dpAmount ?? 1000000;
  const determinedTotal =
    data.totalPrice !== undefined ? data.totalPrice : (packageSnapshot?.price ?? null);

  // Kasus A: dpPaid = false (pesanan manual belum bayar DP)
  if (!data.dpPaid) {
    const avail = await isDateAvailable(category, data.eventDate);
    if (!avail.available) {
      if (avail.status === 'lewat') {
        throw new AppError(avail.reason || 'Tanggal acara sudah lewat', 400);
      }
      throw new AppError(
        avail.reason || `Tanggal ${data.eventDate} sudah tidak tersedia (${avail.status})`,
        409
      );
    }

    const expiresAt = new Date(Date.now() + (settings.paymentDeadlineHours || 24) * 60 * 60 * 1000);

    const manualBooking = new Booking({
      customer: customerId,
      customerSnapshot,
      package: pkgId,
      packageSnapshot,
      category,
      eventDate: data.eventDate,
      eventName: data.eventName,
      location: data.location,
      guestCount: data.guestCount,
      notes: data.notes || '',
      formData: data.formData || {},
      source: 'manual',
      status: 'menunggu_dp',
      paymentStatus: 'belum_dp',
      dpAmount,
      totalPrice: determinedTotal,
      expiresAt,
      statusHistory: [
        {
          status: 'menunggu_dp',
          at: new Date(),
          by: adminId,
          note: 'Pesanan manual dibuat oleh admin (menunggu DP)',
        },
      ],
    });

    return await saveBookingWithRetry(manualBooking);
  }

  // Kasus B: dpPaid = true (pesanan manual langsung terkonfirmasi & mengunci slot)
  return await withSlotLock({ category, date: data.eventDate }, async (session) => {
    const manualBooking = new Booking({
      customer: customerId,
      customerSnapshot,
      package: pkgId,
      packageSnapshot,
      category,
      eventDate: data.eventDate,
      eventName: data.eventName,
      location: data.location,
      guestCount: data.guestCount,
      notes: data.notes || '',
      formData: data.formData || {},
      source: 'manual',
      status: 'terkonfirmasi',
      paymentStatus: 'dp_dibayar',
      dpAmount,
      totalPrice: determinedTotal,
      expiresAt: null,
      statusHistory: [
        {
          status: 'terkonfirmasi',
          at: new Date(),
          by: adminId,
          note: `Pesanan manual dibuat oleh admin (DP lunas: ${data.dpMethod || 'tunai'})`,
        },
      ],
    });

    const saved = await saveBookingWithRetry(manualBooking, { session });

    // Buat Payment DP approved di dalam transaction yang sama
    const paidDate = data.dpPaidAt ? new Date(data.dpPaidAt) : new Date();
    await Payment.create(
      [
        {
          booking: saved._id,
          type: 'dp',
          amount: dpAmount,
          method: data.dpMethod || 'tunai',
          status: 'approved',
          source: 'manual',
          paidAt: paidDate,
          verifiedBy: adminId,
          verifiedAt: new Date(),
          note: data.dpNote || 'DP diterima langsung/manual oleh admin',
        },
      ],
      { session }
    );

    // Enqueue notifikasi konfirmasi booking ke pelanggan di dalam transaction
    await emailService.triggerBookingConfirmedEmail(saved, settings, { session });

    return saved;
  });
}

/**
 * 8. Pencatatan pelunasan pesanan oleh admin (Satu kali, tepat sebesar sisa tagihan)
 */
async function recordSettlement(id, data, adminId) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  if (booking.paymentStatus === 'lunas') {
    throw new AppError('Pesanan sudah berstatus lunas', 409);
  }

  if (booking.paymentStatus !== 'dp_dibayar') {
    throw new AppError(
      'Pencatatan pelunasan hanya dapat dilakukan setelah status pembayaran DP dibayar',
      400
    );
  }

  if (!['terkonfirmasi', 'berlangsung', 'selesai'].includes(booking.status)) {
    throw new AppError(
      'Pelunasan hanya dapat dicatat untuk pesanan yang terkonfirmasi, berlangsung, atau selesai',
      400
    );
  }

  const payments = await Payment.find({ booking: id });
  const billing = getBookingBilling(booking, payments);

  if (billing.total === null) {
    throw new AppError('Total harga belum ditetapkan untuk pesanan ini', 409);
  }

  const remaining = billing.remaining;

  if (data.amount !== undefined && data.amount !== remaining) {
    throw new AppError(
      `Nominal pelunasan tidak sesuai. Sisa tagihan adalah Rp${remaining.toLocaleString('id-ID')}`,
      400
    );
  }

  const settlementAmount = remaining;

  // Jalankan dalam satu MongoDB transaction
  return await mongoose.connection.transaction(async (session) => {
    const updated = await Booking.findOneAndUpdate(
      { _id: id, paymentStatus: 'dp_dibayar' },
      {
        paymentStatus: 'lunas',
        $push: {
          statusHistory: {
            status: booking.status,
            at: new Date(),
            by: adminId,
            note: `Pelunasan dicatat: Rp${settlementAmount.toLocaleString('id-ID')} (${data.method || 'transfer'})`,
          },
        },
      },
      { session, returnDocument: 'after', runValidators: true }
    );

    if (!updated) {
      throw new AppError('Pesanan telah diperbarui oleh proses lain atau sudah lunas', 409);
    }

    let payment = null;
    if (settlementAmount > 0) {
      const [createdPayment] = await Payment.create(
        [
          {
            booking: id,
            type: 'pelunasan',
            amount: settlementAmount,
            method: data.method || 'transfer',
            status: 'approved',
            source: 'manual',
            paidAt: data.paidAt ? new Date(data.paidAt) : new Date(),
            verifiedBy: adminId,
            verifiedAt: new Date(),
            note: data.note || '',
          },
        ],
        { session }
      );
      payment = createdPayment;
    }

    return {
      booking: updated,
      payment,
    };
  });
}

/**
 * 9. Mengubah total harga pesanan oleh admin
 */
async function updateBookingTotalPrice(id, { totalPrice, reason }, adminId) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  if (booking.paymentStatus === 'lunas') {
    throw new AppError('Total harga tidak dapat diubah pada pesanan yang sudah lunas', 409);
  }

  if (!['menunggu_dp', 'menunggu_verifikasi', 'terkonfirmasi', 'berlangsung'].includes(booking.status)) {
    throw new AppError(
      `Total harga tidak dapat diubah pada pesanan berstatus "${booking.status}"`,
      409
    );
  }

  if (totalPrice < (booking.dpAmount || 0)) {
    throw new AppError(
      `Total harga tidak boleh lebih kecil dari nominal DP (Rp${(booking.dpAmount || 0).toLocaleString('id-ID')})`,
      400
    );
  }

  const oldTotal = booking.totalPrice ?? booking.packageSnapshot?.price ?? null;
  const oldText = oldTotal === null ? 'belum ditetapkan' : `Rp${oldTotal.toLocaleString('id-ID')}`;
  const noteText = `Total harga diubah dari ${oldText} menjadi Rp${totalPrice.toLocaleString('id-ID')}${
    reason ? ' (' + reason + ')' : ''
  }`;

  const updated = await Booking.findByIdAndUpdate(
    id,
    {
      totalPrice,
      $push: {
        statusHistory: {
          status: booking.status,
          at: new Date(),
          by: adminId,
          note: noteText,
        },
      },
    },
    { returnDocument: 'after', runValidators: true }
  );

  return updated;
}

/**
 * 9b. Memperbarui detail lengkap pesanan oleh admin (nama, acara, tanggal, lokasi, paket, harga, catatan, formData)
 */
async function updateBookingDetails(id, data, adminId) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const nextCategory = data.category || booking.category;
  const nextEventDate = data.eventDate || booking.eventDate;
  const nextEventName = data.eventName !== undefined ? data.eventName : booking.eventName;
  const nextLocation = data.location !== undefined ? data.location : booking.location;
  const nextGuestCount = data.guestCount !== undefined ? data.guestCount : booking.guestCount;
  const nextNotes = data.notes !== undefined ? (data.notes || '') : booking.notes;

  const nextCustomerSnapshot = {
    name: data.customer?.name ?? booking.customerSnapshot?.name,
    phone: data.customer?.phone ?? booking.customerSnapshot?.phone,
    email:
      data.customer?.email !== undefined
        ? (data.customer.email || '')
        : (booking.customerSnapshot?.email || ''),
  };

  let nextPackageId = booking.package;
  if (data.packageId !== undefined) {
    if (data.packageId && mongoose.Types.ObjectId.isValid(data.packageId)) {
      const pkg = await Package.findById(data.packageId);
      if (!pkg) {
        throw new AppError('Paket yang dipilih tidak ditemukan', 404);
      }
      nextPackageId = pkg._id;
    } else if (data.packageId === null || data.packageId === '') {
      nextPackageId = null;
    }
  }

  const currentPkgSnap = booking.packageSnapshot ? { ...booking.packageSnapshot.toObject?.() || booking.packageSnapshot } : {};
  const nextPackageSnapshot = {
    name: data.packageSnapshot?.name ?? currentPkgSnap.name,
    price:
      data.packageSnapshot?.price !== undefined
        ? data.packageSnapshot.price
        : (data.totalPrice !== undefined ? data.totalPrice : currentPkgSnap.price ?? null),
    category: data.packageSnapshot?.category ?? nextCategory,
    description:
      data.packageSnapshot?.description !== undefined
        ? data.packageSnapshot.description
        : (currentPkgSnap.description || ''),
  };

  const nextTotalPrice =
    data.totalPrice !== undefined
      ? data.totalPrice
      : (data.packageSnapshot?.price !== undefined ? data.packageSnapshot.price : booking.totalPrice);

  let nextFormData = { ...(booking.formData || {}) };
  if (data.formData !== undefined) {
    const incoming = data.formData || {};
    if (nextCategory === 'dekor') {
      nextFormData = {};
      if (incoming.decorArea !== undefined && String(incoming.decorArea).trim() !== '') {
        nextFormData.decorArea = String(incoming.decorArea).trim();
      }
      if (incoming.decorImage !== undefined && String(incoming.decorImage).trim() !== '') {
        nextFormData.decorImage = String(incoming.decorImage).trim();
      }
    } else if (nextCategory === 'catering') {
      nextFormData = {};
      if (incoming.servingTime !== undefined && String(incoming.servingTime).trim() !== '') {
        nextFormData.servingTime = String(incoming.servingTime).trim();
      }
      if (incoming.prasmananPackageName !== undefined && String(incoming.prasmananPackageName).trim() !== '') {
        nextFormData.prasmananPackageName = String(incoming.prasmananPackageName).trim();
      }
      if (incoming.prasmananPrice !== undefined && incoming.prasmananPrice !== null && !isNaN(Number(incoming.prasmananPrice))) {
        nextFormData.prasmananPrice = Number(incoming.prasmananPrice);
      }
      if (incoming.prasmananPortions !== undefined && incoming.prasmananPortions !== null && !isNaN(Number(incoming.prasmananPortions))) {
        nextFormData.prasmananPortions = Number(incoming.prasmananPortions);
      }
      if (Array.isArray(incoming.stallItems) && incoming.stallItems.length > 0) {
        nextFormData.stallItems = incoming.stallItems
          .filter((item) => item && (item.packageName || item.pricePerPortion || item.portions))
          .map((item) => ({
            packageId: item.packageId || '',
            packageName: String(item.packageName || '').trim(),
            pricePerPortion: Number(item.pricePerPortion) || 0,
            portions: Number(item.portions) || 0,
          }));
      }
    } else if (nextCategory === 'wedding') {
      nextFormData = {};
      if (incoming.additionalNeeds !== undefined && String(incoming.additionalNeeds).trim() !== '') {
        nextFormData.additionalNeeds = String(incoming.additionalNeeds).trim();
      }
    }
    if (nextCategory === 'dekor' && incoming.selfDesignId !== undefined && String(incoming.selfDesignId).trim() !== '') {
      nextFormData.selfDesignId = String(incoming.selfDesignId).trim();
    } else if (nextCategory === 'dekor' && incoming.selfDesignId === undefined && booking.formData?.selfDesignId) {
      nextFormData.selfDesignId = booking.formData.selfDesignId;
    }
    if (Array.isArray(incoming.spkAttachments)) {
      const cleanedAttachments = incoming.spkAttachments
        .map((att) => {
          if (typeof att === 'string') return { url: att.trim(), caption: '' };
          return {
            url: String(att?.url || '').trim(),
            caption: String(att?.caption || '').trim(),
          };
        })
        .filter((att) => att.url !== '');
      if (cleanedAttachments.length > 0) {
        nextFormData.spkAttachments = cleanedAttachments;
      }
    } else if (
      incoming.spkAttachments === undefined &&
      nextCategory === booking.category &&
      Array.isArray(booking.formData?.spkAttachments) &&
      booking.formData.spkAttachments.length > 0
    ) {
      nextFormData.spkAttachments = booking.formData.spkAttachments;
    }
  } else if (nextCategory !== booking.category) {
    nextFormData = {};
  }

  if (data.category || data.guestCount !== undefined || data.formData !== undefined) {
    const validationGuestCount =
      nextGuestCount || (nextCategory === 'catering' || nextCategory === 'wedding' ? 100 : null);
    validateCategoryFormData(nextCategory, validationGuestCount, nextFormData);
  }

  const changes = [];
  if (nextCustomerSnapshot.name !== booking.customerSnapshot?.name) changes.push('nama pelanggan');
  if (nextCustomerSnapshot.phone !== booking.customerSnapshot?.phone) changes.push('no. HP');
  if (nextEventName !== booking.eventName) changes.push('nama acara');
  if (nextEventDate !== booking.eventDate) changes.push(`tanggal (${booking.eventDate} -> ${nextEventDate})`);
  if (nextLocation !== booking.location) changes.push('lokasi');
  if (nextCategory !== booking.category) changes.push('kategori');
  if (nextPackageSnapshot.name !== currentPkgSnap.name) changes.push('nama paket');
  if ((nextTotalPrice ?? null) !== (booking.totalPrice ?? null)) changes.push('harga');
  if (nextNotes !== booking.notes) changes.push('catatan');

  const noteText = `Detail pesanan diperbarui oleh admin${
    changes.length ? ' (' + changes.join(', ') + ')' : ''
  }${data.editReason ? ' - ' + data.editReason : ''}`;

  const updatePayload = {
    category: nextCategory,
    eventDate: nextEventDate,
    eventName: nextEventName,
    location: nextLocation,
    guestCount: nextGuestCount,
    notes: nextNotes,
    customerSnapshot: nextCustomerSnapshot,
    package: nextPackageId,
    packageSnapshot: nextPackageSnapshot,
    totalPrice: nextTotalPrice,
    formData: nextFormData,
    $push: {
      statusHistory: {
        status: booking.status,
        at: new Date(),
        by: adminId,
        note: noteText,
      },
    },
  };

  const slotChanged = nextEventDate !== booking.eventDate || nextCategory !== booking.category;
  const occupiesSlot = ['terkonfirmasi', 'berlangsung'].includes(booking.status);

  if (slotChanged && occupiesSlot && !isDateInPast(nextEventDate)) {
    return await withSlotLock({ category: nextCategory, date: nextEventDate }, async (session) => {
      return await Booking.findByIdAndUpdate(id, updatePayload, {
        session,
        returnDocument: 'after',
        runValidators: true,
      });
    });
  }

  return await Booking.findByIdAndUpdate(id, updatePayload, {
    returnDocument: 'after',
    runValidators: true,
  });
}

/**
 * 10. Mencatat pengembalian dana (refund) untuk pesanan yang dibatalkan
 */
async function recordRefund(id, data, adminId) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  if (booking.status !== 'dibatalkan') {
    throw new AppError('Pengembalian dana hanya dapat dicatat untuk pesanan yang telah dibatalkan', 409);
  }

  const payments = await Payment.find({ booking: id });
  const billing = getBookingBilling(booking, payments);
  const maxRefundable = billing.dpPaid + billing.pelunasanPaid - billing.refunded;

  if (data.amount > maxRefundable) {
    throw new AppError(
      `Nominal pengembalian (Rp${data.amount.toLocaleString('id-ID')}) melebihi sisa dana yang dapat dikembalikan (Rp${maxRefundable.toLocaleString('id-ID')})`,
      409
    );
  }

  return await mongoose.connection.transaction(async (session) => {
    const [payment] = await Payment.create(
      [
        {
          booking: id,
          type: 'pengembalian',
          amount: data.amount,
          method: data.method || 'transfer',
          status: 'approved',
          source: 'manual',
          paidAt: data.paidAt ? new Date(data.paidAt) : new Date(),
          verifiedBy: adminId,
          verifiedAt: new Date(),
          note: data.note || '',
        },
      ],
      { session }
    );

    await Booking.findByIdAndUpdate(
      id,
      {
        $push: {
          statusHistory: {
            status: 'dibatalkan',
            at: new Date(),
            by: adminId,
            note: `Pengembalian dana dicatat: Rp${data.amount.toLocaleString('id-ID')} (${data.method || 'transfer'})${
              data.note ? ' - ' + data.note : ''
            }`,
          },
        },
      },
      { session }
    );

    return {
      payment,
      remainingRefundable: maxRefundable - data.amount,
    };
  });
}

async function deleteAdminBooking(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError('Pesanan tidak ditemukan', 404);
  }

  await Payment.deleteMany({ booking: id });
  await Booking.deleteOne({ _id: id });

  return {
    deletedId: id,
    bookingNumber: booking.bookingNumber,
  };
}

module.exports = {
  createCustomerBooking,
  getCustomerBookings,
  getCustomerBookingById,
  getAdminBookings,
  getAdminBookingById,
  updateBookingStatus,
  createManualBooking,
  recordSettlement,
  updateBookingTotalPrice,
  updateBookingDetails,
  recordRefund,
  deleteAdminBooking,
  validateCategoryFormData,
  formatCustomerBookingResponse,
  saveBookingWithRetry,
};
