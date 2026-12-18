const bookingService = require('../services/bookingService');
const paymentService = require('../services/paymentService');
const { successResponse } = require('../utils/response');

async function getAvailability(req, res, next) {
  try {
    const data = await bookingService.getAvailability(req.query);
    return successResponse(res, data, 'Availability retrieved');
  } catch (err) {
    return next(err);
  }
}

async function createBooking(req, res, next) {
  try {
    const booking = await bookingService.createBooking(req.user.id, req.body);
    return successResponse(res, booking, 'Booking submitted successfully', 201);
  } catch (err) {
    return next(err);
  }
}

async function getBookingById(req, res, next) {
  try {
    const booking = await bookingService.getBookingById(Number(req.params.id), req.user);
    return successResponse(res, booking, 'Booking retrieved');
  } catch (err) {
    return next(err);
  }
}

async function trackBooking(req, res, next) {
  try {
    const booking = await bookingService.getBookingTracking(req.query);
    return successResponse(res, booking, 'Booking tracking retrieved');
  } catch (err) {
    return next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const { rows, meta } = await bookingService.getMyBookings(req.user.id, req.query);
    return successResponse(res, rows, 'Customer bookings retrieved', 200, meta);
  } catch (err) {
    return next(err);
  }
}

async function submitPayment(req, res, next) {
  try {
    const payment = await paymentService.submitPayment(
      Number(req.params.id),
      req.user.id,
      req.body
    );
    return successResponse(res, payment, 'Payment proof submitted for verification', 201);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAvailability,
  createBooking,
  getBookingById,
  trackBooking,
  getMyBookings,
  submitPayment,
};
