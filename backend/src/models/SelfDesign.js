const mongoose = require('mongoose');

const selfDesignElementSchema = new mongoose.Schema(
  {
    uid: { type: String, required: true },
    componentId: { type: String, default: '' },
    category: { type: String, default: '' },
    type: { type: String, required: true },
    name: { type: String, default: '' },
    width: { type: Number, default: 120 },
    height: { type: Number, default: 100 },
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    rotation: { type: Number, default: 0 },
    color: { type: String, default: '#D4AF6B' },
    customImage: { type: String, default: '' },
    zIndex: { type: Number, default: 1 },
  },
  { _id: false }
);

const selfDesignSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: 'Desain Pelaminan 2D',
      trim: true,
    },
    ownerType: {
      type: String,
      enum: ['client', 'admin'],
      default: 'client',
    },
    ownerName: {
      type: String,
      default: 'Klien Kalila',
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    bookingCode: {
      type: String,
      default: '',
      trim: true,
    },
    previewImage: {
      type: String,
      default: '',
    },
    elements: {
      type: [selfDesignElementSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('SelfDesign', selfDesignSchema);
