const { sequelize, Booking, BookingPayment } = require('../models');
const config = require('../config/env');
const {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} = require('../utils/errors');

/**
 * Customer submits payment proof (DP / installment / full).
 * - Minimum DP is Rp1.000.000 (AC-19).
 * - Amount cannot exceed remaining_amount / total_amount (AC-20).
 * - Submitting proof does NOT automatically change booking status (PRD 3.7).
 */
async function submitPayment(bookingId, userId, { amount, payment_type = 'dp', proof_url }) {
  const booking = await Booking.findByPk(bookingId);
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }

  if (booking.user_id !== userId) {
    throw new ForbiddenError('You do not have permission to submit payment for this booking');
  }

  if (booking.status === 'cancelled') {
    throw new BadRequestError('Cannot submit payment for a cancelled booking');
  }

  const numericAmount = Number(amount);
  const remainingAmount = Number(booking.remaining_amount);

  if (numericAmount <= 0) {
    throw new BadRequestError('Payment amount must be greater than 0', null, 'INVALID_PAYMENT_AMOUNT');
  }

  const totalAmount = Number(booking.total_amount);
  const effectiveMinDp =
    totalAmount > 0 && totalAmount < config.businessRules.minDpAmount
      ? Math.min(totalAmount, Math.max(50000, Math.ceil(totalAmount * 0.5)))
      : config.businessRules.minDpAmount;

  if (payment_type === 'dp' && numericAmount < effectiveMinDp) {
    throw new BadRequestError(
      `Minimum DP is Rp${effectiveMinDp.toLocaleString('id-ID')}`,
      null,
      'MIN_DP_NOT_MET'
    );
  }

  if (numericAmount > remainingAmount) {
    throw new BadRequestError(
      `Payment amount (${numericAmount}) exceeds remaining balance (${remainingAmount})`,
      null,
      'PAYMENT_EXCEEDS_TOTAL'
    );
  }

  const payment = await BookingPayment.create({
    booking_id: booking.id,
    amount: numericAmount,
    payment_type,
    proof_url,
    payment_date: new Date(),
    verification_status: 'pending',
  });

  return payment;
}

/**
 * Admin verifies or rejects a payment and recalculates booking paid_amount & remaining_amount
 * strictly from all verified payments (PRD 3.7).
 */
async function verifyPayment(paymentId, adminId, { verification_status, rejection_reason = null }) {
  return sequelize.transaction(async (t) => {
    const payment = await BookingPayment.findByPk(paymentId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!payment) {
      throw new NotFoundError('Payment record not found');
    }

    const booking = await Booking.findByPk(payment.booking_id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    payment.verification_status = verification_status;
    payment.verified_by = adminId;
    payment.verified_at = new Date();
    payment.rejection_reason = verification_status === 'rejected' ? rejection_reason : null;
    await payment.save({ transaction: t });

    const verifiedPayments = await BookingPayment.findAll({
      where: {
        booking_id: booking.id,
        verification_status: 'verified',
      },
      transaction: t,
    });

    const totalPaid = verifiedPayments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalAmount = Number(booking.total_amount);

    booking.paid_amount = totalPaid;
    booking.remaining_amount = Math.max(0, totalAmount - totalPaid);
    await booking.save({ transaction: t });

    return {
      payment,
      booking_payment_summary: {
        booking_id: booking.id,
        total_amount: totalAmount,
        paid_amount: Number(booking.paid_amount),
        remaining_amount: Number(booking.remaining_amount),
      },
    };
  });
}

module.exports = {
  submitPayment,
  verifyPayment,
};
