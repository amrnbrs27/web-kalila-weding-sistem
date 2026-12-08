const mongoose = require('mongoose');

const selfDesignComponentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Nama komponen wajib diisi'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Bunga', 'Backdrop', 'Properti'],
      required: [true, 'Kategori komponen wajib diisi'],
    },
    type: {
      type: String,
      default: 'bunga_tengah',
      trim: true,
    },
    width: {
      type: Number,
      default: 160,
      min: 20,
    },
    height: {
      type: Number,
      default: 100,
      min: 20,
    },
    defaultColor: {
      type: String,
      default: '#D4AF6B',
      trim: true,
    },
    customImage: {
      type: String,
      default: '',
    },
    maxParts: {
      type: Number,
      default: 1,
      min: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('SelfDesignComponent', selfDesignComponentSchema);
