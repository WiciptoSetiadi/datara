const express = require('express');
const catalogController = require('../controllers/catalogController');

const router = express.Router();

router.get('/event-types', catalogController.getEventTypes);
router.get('/services', catalogController.getServices);
router.get('/menus', catalogController.getMenus);
router.get('/bundles', catalogController.getBundles);
router.get('/packages', catalogController.getPackages);

module.exports = router;
