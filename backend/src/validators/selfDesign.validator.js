const { z } = require('zod');

const createComponentSchema = z.object({
  name: z.string().trim().min(1, 'Nama komponen wajib diisi'),
  category: z.enum(['Bunga', 'Backdrop', 'Properti']),
  type: z.string().trim().optional().default('bunga_tengah'),
  width: z.number().min(1).max(2000).optional().default(160),
  height: z.number().min(1).max(2000).optional().default(100),
  defaultColor: z.string().trim().optional().default('#D4AF6B'),
  customImage: z.string().optional().default(''),
  maxParts: z.number().int().min(1, 'Jumlah part minimal 1').max(999).optional().default(1),
  isActive: z.boolean().optional().default(true),
});

const updateComponentSchema = createComponentSchema.partial();

const designElementSchema = z.object({
  uid: z.string(),
  componentId: z.string().optional().default(''),
  category: z.string().optional().default(''),
  type: z.string(),
  name: z.string().optional().default(''),
  width: z.number().optional().default(120),
  height: z.number().optional().default(100),
  x: z.number().optional().default(0),
  y: z.number().optional().default(0),
  rotation: z.number().optional().default(0),
  color: z.string().optional().default('#D4AF6B'),
  customImage: z.string().optional().default(''),
  zIndex: z.number().optional().default(1),
});

const createDesignSchema = z.object({
  title: z.string().trim().min(1).optional().default('Desain Pelaminan 2D'),
  bookingCode: z.string().trim().optional().default(''),
  previewImage: z.string().optional().default(''),
  elements: z.array(designElementSchema).default([]),
});

const updateDesignSchema = z.object({
  title: z.string().trim().min(1).optional(),
  bookingCode: z.string().trim().optional(),
  previewImage: z.string().optional(),
  elements: z.array(designElementSchema).optional(),
});

module.exports = {
  createComponentSchema,
  updateComponentSchema,
  createDesignSchema,
  updateDesignSchema,
};
