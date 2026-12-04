const mongoose = require('mongoose');
const SelfDesignComponent = require('../models/SelfDesignComponent');
const SelfDesign = require('../models/SelfDesign');
const AppError = require('../utils/AppError');

const DEFAULT_COMPONENTS = [
  { type: 'gunungan', name: 'Gebyok Gunungan Emas', category: 'Backdrop', width: 220, height: 150, defaultColor: '#D4AF6B', isActive: true },
  { type: 'backdrop_panel', name: 'Panel Backdrop Klasik', category: 'Backdrop', width: 240, height: 140, defaultColor: '#EAE4D7', isActive: true },
  { type: 'tirai_emerald', name: 'Tirai Drapery Emerald', category: 'Backdrop', width: 150, height: 130, defaultColor: '#166534', isActive: true },
  { type: 'bunga_tengah', name: 'Rangkaian Bunga Utama', category: 'Bunga', width: 200, height: 95, defaultColor: '#FBCFE8', isActive: true },
  { type: 'standing_flower', name: 'Standing Flower Pilar', category: 'Bunga', width: 85, height: 135, defaultColor: '#F9A8D4', isActive: true },
  { type: 'sofa_pengantin', name: 'Sofa Pengantin Royal', category: 'Properti', width: 145, height: 75, defaultColor: '#FFFFFF', isActive: true },
  { type: 'kursi_vip', name: 'Kursi Orang Tua VIP', category: 'Properti', width: 70, height: 70, defaultColor: '#F8FAFC', isActive: true },
  { type: 'lighting_spot', name: 'Lampu Sorot Warm', category: 'Properti', width: 75, height: 75, defaultColor: '#FDE68A', isActive: true },
];

async function ensureDefaultComponents() {
  const count = await SelfDesignComponent.countDocuments();
  if (count === 0) {
    await SelfDesignComponent.insertMany(DEFAULT_COMPONENTS);
  }
}

async function getComponents({ includeInactive = false, category, q } = {}) {
  await ensureDefaultComponents();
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

async function createDesign(data, user) {
  const isAdmin = user.role === 'admin';
  return SelfDesign.create({
    title: data.title || (isAdmin ? 'Desain Studio Admin' : `Desain ${user.name || 'Client'}`),
    ownerType: isAdmin ? 'admin' : 'client',
    ownerName: user.name || (isAdmin ? 'Admin Kalila' : 'Klien Kalila'),
    user: user._id,
    bookingCode: data.bookingCode || '',
    elements: data.elements || [],
  });
}

async function updateDesign(id, data, user) {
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
  if (data.elements !== undefined) design.elements = data.elements;
  await design.save();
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
