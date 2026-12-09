const mongoose = require('mongoose');
const SelfDesignComponent = require('../models/SelfDesignComponent');
const SelfDesign = require('../models/SelfDesign');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

async function getComponents({ includeInactive = false, category, q } = {}) {
  const filter = {};
  if (!includeInactive) filter.isActive = true;
  if (category && category !== 'Semua') filter.category = category;
  if (q && q.trim()) {
    filter.name = { $regex: q.trim(), $options: 'i' };
  }
  return SelfDesignComponent.find(filter).sort({ createdAt: -1 }).lean();
}

async function createComponent(data) {
  return SelfDesignComponent.create(data);
}

async function updateComponent(id, data) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Komponen tidak ditemukan', 404);
  }
  const updated = await SelfDesignComponent.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });
  if (!updated) throw new AppError('Komponen tidak ditemukan', 404);
  return updated;
}

async function deleteComponent(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Komponen tidak ditemukan', 404);
  }
  const deleted = await SelfDesignComponent.findByIdAndDelete(id);
  if (!deleted) throw new AppError('Komponen tidak ditemukan', 404);
  return { message: 'Komponen berhasil dihapus' };
}

async function getDesigns({ ownerType, q, user } = {}) {
  const filter = {};
  if (user && user.role !== 'admin') {
    filter.user = user._id;
  } else if (ownerType && ownerType !== 'all') {
    filter.ownerType = ownerType;
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ title: regex }, { ownerName: regex }, { bookingCode: regex }];
  }
  return SelfDesign.find(filter).sort({ updatedAt: -1 }).lean();
}

async function getDesignById(id, user) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Desain tidak ditemukan', 404);
  }
  const design = await SelfDesign.findById(id).lean();
  if (!design) throw new AppError('Desain tidak ditemukan', 404);
  if (user.role !== 'admin' && String(design.user) !== String(user._id)) {
    throw new AppError('Anda tidak memiliki akses ke desain ini', 403);
  }
  return design;
}

async function assertClientHasConfirmedDecorBooking(user) {
  if (!user || user.role === 'admin') return null;

  const confirmedDecor = await Booking.findOne({
    customer: user._id,
    category: 'dekor',
    status: { $in: ['terkonfirmasi', 'berlangsung'] },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (confirmedDecor) return confirmedDecor;

  const pendingDecor = await Booking.findOne({
    customer: user._id,
    category: 'dekor',
    status: { $in: ['menunggu_dp', 'menunggu_verifikasi'] },
  }).lean();

  if (pendingDecor) {
    throw new AppError(
      'Fitur Self Design baru dapat digunakan setelah pembayaran DP pesanan dekorasi Anda terkonfirmasi oleh admin.',
      403
    );
  }

  throw new AppError(
    'Fitur Self Design hanya tersedia untuk klien yang memesan paket Dekorasi (bukan Catering/Wedding) dan telah terkonfirmasi DP.',
    403
  );
}

async function syncDesignToBooking(user, design, previewImage) {
  try {
    let targetBooking = null;
    if (design.bookingCode) {
      targetBooking = await Booking.findOne({ bookingNumber: design.bookingCode });
    }
    if (!targetBooking && user && user.role !== 'admin') {
      targetBooking = await Booking.findOne({
        customer: user._id,
        category: 'dekor',
        status: { $in: ['terkonfirmasi', 'berlangsung'] },
      }).sort({ createdAt: -1 });
    }
    if (!targetBooking) return;

    if (!design.bookingCode) {
      design.bookingCode = targetBooking.bookingNumber;
      await design.save();
    }

    const nextFormData = {
      ...(targetBooking.formData || {}),
      selfDesignId: String(design._id),
    };
    if (previewImage) {
      nextFormData.decorImage = previewImage;
    }

    targetBooking.formData = nextFormData;
    targetBooking.markModified('formData');
    await targetBooking.save();
  } catch (err) {
    console.warn('[SelfDesign] Gagal sinkronisasi desain ke booking:', err.message);
  }
}

async function createDesign(data, user) {
  await assertClientHasConfirmedDecorBooking(user);
  const isAdmin = user.role === 'admin';
  const design = await SelfDesign.create({
    title: data.title || (isAdmin ? 'Desain Studio Admin' : `Desain ${user.name || 'Client'}`),
    ownerType: isAdmin ? 'admin' : 'client',
    ownerName: user.name || (isAdmin ? 'Admin Kalila' : 'Klien Kalila'),
    user: user._id,
    bookingCode: data.bookingCode || '',
    previewImage: data.previewImage || '',
    elements: data.elements || [],
  });
  await syncDesignToBooking(user, design, data.previewImage);
  return design;
}

async function updateDesign(id, data, user) {
  await assertClientHasConfirmedDecorBooking(user);
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Desain tidak ditemukan', 404);
  }
  const design = await SelfDesign.findById(id);
  if (!design) throw new AppError('Desain tidak ditemukan', 404);
  if (user.role !== 'admin' && String(design.user) !== String(user._id)) {
    throw new AppError('Anda tidak memiliki akses untuk mengubah desain ini', 403);
  }
  if (data.title !== undefined) design.title = data.title;
  if (data.bookingCode !== undefined) design.bookingCode = data.bookingCode;
  if (data.previewImage !== undefined) design.previewImage = data.previewImage;
  if (data.elements !== undefined) design.elements = data.elements;
  await design.save();
  await syncDesignToBooking(user, design, data.previewImage);
  return design;
}

async function duplicateDesign(id, user) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Desain tidak ditemukan', 404);
  }
  const original = await SelfDesign.findById(id).lean();
  if (!original) throw new AppError('Desain tidak ditemukan', 404);
  return SelfDesign.create({
    title: `${original.title} (Salinan)`,
    ownerType: 'admin',
    ownerName: user.name || 'Admin Kalila',
    user: user._id,
    bookingCode: '',
    elements: original.elements || [],
  });
}

async function deleteDesign(id, user) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Desain tidak ditemukan', 404);
  }
  const design = await SelfDesign.findById(id);
  if (!design) throw new AppError('Desain tidak ditemukan', 404);
  if (user.role !== 'admin' && String(design.user) !== String(user._id)) {
    throw new AppError('Anda tidak memiliki akses untuk menghapus desain ini', 403);
  }
  await design.deleteOne();
  return { message: 'Desain berhasil dihapus' };
}

module.exports = {
  getComponents,
  createComponent,
  updateComponent,
  deleteComponent,
  getDesigns,
  getDesignById,
  createDesign,
  updateDesign,
  duplicateDesign,
  deleteDesign,
};
