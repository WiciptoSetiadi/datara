const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { updateBookingStatusSchema, verifyPaymentSchema } = require('../validators/schemas');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', adminController.getDashboard);

// Bookings management
router.get('/bookings', adminController.listBookings);
router.patch(
  '/bookings/:id/status',
  validate(updateBookingStatusSchema),
  adminController.updateBookingStatus
);

// Services CRUD
router.get('/services', adminController.services.list);
router.post('/services', adminController.services.create);
router.put('/services/:id', adminController.services.update);
router.patch('/services/:id', adminController.services.update);
router.delete('/services/:id', adminController.services.remove);

// Menus CRUD
router.get('/menus', adminController.menus.list);
router.post('/menus', adminController.menus.create);
router.put('/menus/:id', adminController.menus.update);
router.patch('/menus/:id', adminController.menus.update);
router.delete('/menus/:id', adminController.menus.remove);

// Bundles CRUD
router.get('/bundles', adminController.bundles.list);
router.post('/bundles', adminController.bundles.create);
router.put('/bundles/:id', adminController.bundles.update);
router.patch('/bundles/:id', adminController.bundles.update);
router.delete('/bundles/:id', adminController.bundles.remove);

// Recommendation Rules CRUD
router.get('/recommendation-rules', adminController.rules.list);
router.post('/recommendation-rules', adminController.rules.create);
router.put('/recommendation-rules/:id', adminController.rules.update);
router.patch('/recommendation-rules/:id', adminController.rules.update);
router.delete('/recommendation-rules/:id', adminController.rules.remove);

// Payments management
router.get('/payments', adminController.listPayments);
router.patch(
  '/payments/:id/verify',
  validate(verifyPaymentSchema),
  adminController.verifyPayment
);

module.exports = router;
