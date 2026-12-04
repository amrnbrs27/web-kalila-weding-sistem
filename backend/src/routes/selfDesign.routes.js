const express = require('express');
const router = express.Router();
const selfDesignController = require('../controllers/selfDesign.controller');
const { authenticate } = require('../middlewares/auth');
const { validate } = require('../middlewares/validate');
const { createDesignSchema, updateDesignSchema } = require('../validators/selfDesign.validator');

router.get('/components', selfDesignController.getPublicComponents);

router.use(authenticate);
router.get('/designs', selfDesignController.getDesigns);
router.get('/designs/:id', selfDesignController.getDesignById);
router.post('/designs', validate(createDesignSchema), selfDesignController.createDesign);
router.put('/designs/:id', validate(updateDesignSchema), selfDesignController.updateDesign);
router.delete('/designs/:id', selfDesignController.deleteDesign);

module.exports = router;
