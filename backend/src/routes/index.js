const express = require('express');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./authRoutes');
const catalogRoutes = require('./catalogRoutes');
const bookingRoutes = require('./bookingRoutes');
const adminRoutes = require('./adminRoutes');
const aiRouter = require('../ai');
const pricingController = require('../controllers/pricingController');
const recommendationController = require('../controllers/recommendationController');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { pricingCalculateSchema, recommendationSchema } = require('../validators/schemas');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'Reza Catering API is healthy', timestamp: new Date().toISOString() });
});

// Brute-force protection for login/register and other auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res.status(429).json({
      success: false,
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many authentication attempts. Please try again later.',
    }),
});

router.use('/auth', authLimiter, authRoutes);
router.use('/catalog', catalogRoutes);
router.post('/pricing/calculate', validate(pricingCalculateSchema), pricingController.calculate);
router.post('/recommendations', validate(recommendationSchema), recommendationController.recommend);
router.use('/bookings', bookingRoutes);
router.use('/ai', aiRouter);
router.get('/my-bookings', authenticate, bookingController.getMyBookings);
router.use('/admin', adminRoutes);

module.exports = router;
