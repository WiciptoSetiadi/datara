const express = require('express');
const controller = require('./controller');

const router = express.Router();

router.get('/health', controller.getHealth);
router.get('/katalog', controller.getKatalog);
router.get('/recommendations', controller.recommendByQuery);
router.post('/recommendations', controller.recommend);
router.post('/chat', controller.chat);

module.exports = router;
