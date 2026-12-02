const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'main',
      unique: true,
      immutable: true,
    },
    businessName: {
      type: String,
      default: 'Kalila Wedding, Dekor & Catering',
      trim: true,
    },
    adminWhatsapp: {
      type: String,
      default: '6281234567890',
      trim: true,
    },
    dpAmount: {
      type: Number,
      default: 1000000,
      min: [0, 'Nominal DP tidak boleh kurang dari 0'],
    },
    paymentDeadlineHours: {
      type: Number,
      default: 24,
      min: [1, 'Batas waktu pembayaran minimal 1 jam'],
    },
    maxProofAttempts: {
      type: Number,
      default: 3,
      min: [1, 'Maksimal percobaan unggah bukti minimal 1 kali'],
    },
    rejectionExtensionHours: {
      type: Number,
      default: 6,
      min: [0, 'Perpanjangan waktu penolakan tidak boleh negatif'],
    },
    maxEventsPerDay: {
      dekor: {
        type: Number,
        default: null,
      },
      catering: {
        type: Number,
        default: null,
      },
      wedding: {
        type: Number,
        default: null,
      },
    },
    bankName: {
      type: String,
      default: 'Bank Central Asia (BCA)',
      trim: true,
    },
    accountNumber: {
      type: String,
      default: '1234567890',
      trim: true,
    },
    accountHolder: {
      type: String,
      default: 'Kalila Wedding & Event',
      trim: true,
    },
    qrisImage: {
      url: {
        type: String,
        default: '',
        trim: true,
      },
      publicId: {
        type: String,
        default: '',
        trim: true,
      },
    },
    kontak: {
      email: {
        type: String,
        default: 'kalila.official@gmail.com',
        trim: true,
      },
      phone: {
        type: String,
        default: '081234567890',
        trim: true,
      },
      address: {
        type: String,
        default: 'Indonesia',
        trim: true,
      },
      instagram: {
        type: String,
        default: '@kalila.organizer',
        trim: true,
      },
      facebook: {
        type: String,
        default: '',
        trim: true,
      },
      tiktok: {
        type: String,
        default: '@kalila.organizer',
        trim: true,
      },
    },
    notificationRecipients: {
      adminEmails: {
        type: [String],
        default: [],
      },
      ownerEmails: {
        type: [String],
        default: [],
      },
    },
    websiteAppearance: {
      hero: {
        label: { type: String, default: 'WEDDING PLANNER & DECORATION', trim: true },
        headlineMain: { type: String, default: 'Create Your Dream', trim: true },
        headlineAccent: { type: String, default: 'Wedding', trim: true },
        description: {
          type: String,
          default: 'Wujudkan pernikahan impian Anda dengan dekorasi yang elegan dan layanan profesional dari Kalila Catering & Dekorasi.',
          trim: true,
        },
        primaryBtnText: { type: String, default: 'Konsultasi Sekarang', trim: true },
        primaryBtnLink: { type: String, default: '', trim: true },
        secondaryBtnText: { type: String, default: 'Lihat Portofolio', trim: true },
        secondaryBtnLink: { type: String, default: '/portofolio', trim: true },
        backgroundImage: { type: String, default: '', trim: true },
      },
      features: {
        type: [
          {
            title: { type: String, trim: true },
            description: { type: String, trim: true },
          },
        ],
        default: [
          { title: 'Dekorasi Elegan', description: 'Desain sesuai tema impian Anda' },
          { title: 'Tim Profesional', description: 'Berpengalaman & terpercaya' },
          { title: 'Layanan Lengkap', description: 'Catering, dekorasi, dokumentasi, dll.' },
        ],
      },
      stats: {
        vendor: { type: Number, default: 298 },
        pelanggan: { type: Number, default: 4080 },
        acara: { type: Number, default: 3890 },
        pengalaman: { type: Number, default: 20 },
      },
      about: {
        title: { type: String, default: 'Kalila Catering & Dekorasi', trim: true },
        paragraph1: {
          type: String,
          default: 'Kalila Catering & Dekorasi didirikan pada tahun 2005, dengan pengalaman yang hampir 17 tahun, kami berkomitmen untuk memberikan pelayanan terbaik di setiap momen spesial Anda.',
          trim: true,
        },
        paragraph2: {
          type: String,
          default: 'kami menyediakan layanan lengkap mulai dari catering, dekorasi, dokumentasi, hingga wedding organizer dengan tim profesional yang siap membantu mewujudkan pernikahan impian Anda.',
          trim: true,
        },
        buttonText: { type: String, default: 'Tentang Kami', trim: true },
        buttonLink: { type: String, default: '/kontak', trim: true },
        imageUrl: { type: String, default: '', trim: true },
      },
      style: {
        accentColor: { type: String, default: '#D4AF6B', trim: true },
        heroOverlayOpacity: { type: Number, default: 45, min: 0, max: 90 },
        headlineFont: { type: String, enum: ['serif', 'sans'], default: 'serif' },
        buttonRadius: { type: String, enum: ['pill', 'rounded'], default: 'pill' },
        showFeaturesStrip: { type: Boolean, default: true },
        showStatsBar: { type: Boolean, default: true },
        showAboutSection: { type: Boolean, default: true },
      },
      isPublished: { type: Boolean, default: true },
      lastPublishedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Helper static untuk mendapatkan dokumen settings singleton
 */
settingSchema.statics.getSettings = async function (options = {}) {
  let settings = await this.findOne({ key: 'main' }, null, options);
  if (!settings) {
    settings = await this.findOneAndUpdate(
      { key: 'main' },
      { $setOnInsert: { key: 'main' } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, ...options }
    );
  }
  return settings;
};

module.exports = mongoose.model('Setting', settingSchema);
