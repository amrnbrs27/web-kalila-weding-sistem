const mongoose = require('mongoose');

const monthlyClosingSchema = new mongoose.Schema(
  {
    month: {
      type: String,
      required: [true, 'Bulan wajib diisi (format YYYY-MM)'],
      unique: true,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Format bulan harus YYYY-MM'],
      trim: true,
    },
    year: {
      type: Number,
      required: true,
      index: true,
    },
    isClosed: {
      type: Boolean,
      default: true,
    },
    closedAt: {
      type: Date,
      default: Date.now,
    },
    closedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    grossRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },
    cashReceived: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalExpense: {
      type: Number,
      default: 0,
      min: 0,
    },
    netProfit: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('MonthlyClosing', monthlyClosingSchema);
