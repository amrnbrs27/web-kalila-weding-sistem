const express = require('express');
const router = express.Router();
const selfDesignController = require('../controllers/selfDesign.controller');
const { authenticate, requireAdmin } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { createComponentSchema, updateComponentSchema } = require('../validators/selfDesign.validator');

router.use(authenticate, requireAdmin);

router.get('/components', selfDesignController.getAdminComponents);
router.post('/components', validate(createComponentSchema), selfDesignController.createComponent);
router.put('/components/:id', validate(updateComponentSchema), selfDesignController.updateComponent);
router.delete('/components/:id', selfDesignController.deleteComponent);

router.get('/designs', selfDesignController.getDesigns);
router.post('/designs/:id/duplicate', selfDesignController.duplicateDesign);
router.delete('/designs/:id', selfDesignController.deleteDesign);

module.exports = router;
