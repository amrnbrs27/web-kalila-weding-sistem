const selfDesignService = require('../services/selfDesignService');
const asyncHandler = require('../utils/asyncHandler');

const getPublicComponents = asyncHandler(async (req, res) => {
  const data = await selfDesignService.getComponents({
    includeInactive: false,
    category: req.query.category,
    q: req.query.q,
  });
  res.status(200).json({ success: true, data });
});

const getAdminComponents = asyncHandler(async (req, res) => {
  const data = await selfDesignService.getComponents({
    includeInactive: true,
    category: req.query.category,
    q: req.query.q,
  });
  res.status(200).json({ success: true, data });
});

const createComponent = asyncHandler(async (req, res) => {
  const data = await selfDesignService.createComponent(req.body);
  res.status(201).json({ success: true, message: 'Komponen berhasil ditambahkan', data });
});

const updateComponent = asyncHandler(async (req, res) => {
  const data = await selfDesignService.updateComponent(req.params.id, req.body);
  res.status(200).json({ success: true, message: 'Komponen berhasil diperbarui', data });
});

const deleteComponent = asyncHandler(async (req, res) => {
  const data = await selfDesignService.deleteComponent(req.params.id);
  res.status(200).json({ success: true, message: data.message });
});

const getDesigns = asyncHandler(async (req, res) => {
  const data = await selfDesignService.getDesigns({
    ownerType: req.query.ownerType,
    q: req.query.q,
    user: req.user,
  });
  res.status(200).json({ success: true, data });
});

const getDesignById = asyncHandler(async (req, res) => {
  const data = await selfDesignService.getDesignById(req.params.id, req.user);
  res.status(200).json({ success: true, data });
});

const createDesign = asyncHandler(async (req, res) => {
  const data = await selfDesignService.createDesign(req.body, req.user);
  res.status(201).json({ success: true, message: 'Desain berhasil disimpan', data });
});

const updateDesign = asyncHandler(async (req, res) => {
  const data = await selfDesignService.updateDesign(req.params.id, req.body, req.user);
  res.status(200).json({ success: true, message: 'Desain berhasil diperbarui', data });
});

const duplicateDesign = asyncHandler(async (req, res) => {
  const data = await selfDesignService.duplicateDesign(req.params.id, req.user);
  res.status(201).json({ success: true, message: 'Desain berhasil diduplikat', data });
});

const deleteDesign = asyncHandler(async (req, res) => {
  const data = await selfDesignService.deleteDesign(req.params.id, req.user);
  res.status(200).json({ success: true, message: data.message });
});

module.exports = {
  getPublicComponents,
  getAdminComponents,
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
