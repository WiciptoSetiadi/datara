const express = require('express');
const rateLimit = require('express-rate-limit');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { createBookingSchema, submitPaymentSchema } = require('../validators/schemas');

const router = express.Router();

// Throttle public tracking lookups so booking code + phone pairs cannot be brute-forced.
const trackingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many tracking attempts. Please try again later.',
    }),
});

router.get('/availability', bookingController.getAvailability);
router.get('/track', trackingLimiter, bookingController.trackBooking);
router.post('/', authenticate, validate(createBookingSchema), bookingController.createBooking);
router.get('/:id', authenticate, bookingController.getBookingById);
router.post(
  '/:id/payments',
  authenticate,
  validate(submitPaymentSchema),
  bookingController.submitPayment
);

module.exports = router;
