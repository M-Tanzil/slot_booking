const mongoose = require('mongoose');
const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');

/**
 * This is a MOCK payment confirmation endpoint standing in for a real
 * gateway (Razorpay/Stripe/etc). In production you would instead verify a
 * signed webhook/callback from the gateway before marking a payment SUCCESS.
 *
 * The Payment.status and Booking.paymentStatus updates are done inside a
 * transaction so a payment can never be marked SUCCESS while its booking
 * is left PENDING (or vice versa) - the two documents move together.
 */

// @desc    Confirm a PREPAID payment for a booking
// @route   POST /api/payments/:bookingId/confirm
// @access  Private
const confirmPayment = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;

  const session = await mongoose.startSession();
  let updatedBooking;
  let updatedPayment;

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findOne({
        _id: bookingId,
        user: req.user._id,
      }).session(session);

      if (!booking) {
        const error = new Error('Booking not found.');
        error.statusCode = 404;
        throw error;
      }
      if (booking.paymentMethod !== 'PREPAID') {
        const error = new Error('This booking does not require prepayment.');
        error.statusCode = 400;
        throw error;
      }
      if (booking.paymentStatus === 'PAID') {
        const error = new Error('Payment already confirmed.');
        error.statusCode = 400;
        throw error;
      }

      const payment = await Payment.findOne({ booking: booking._id }).session(session);
      if (!payment) {
        const error = new Error('Payment record not found.');
        error.statusCode = 404;
        throw error;
      }

      // Simulate a successful gateway transaction.
      payment.status = 'SUCCESS';
      payment.transactionId = `MOCK_${crypto.randomBytes(8).toString('hex')}`;
      await payment.save({ session });

      booking.paymentStatus = 'PAID';
      await booking.save({ session });

      updatedBooking = booking;
      updatedPayment = payment;
    });
  } finally {
    session.endSession();
  }

  res.json({
    success: true,
    message: 'Payment confirmed successfully.',
    data: { booking: updatedBooking, payment: updatedPayment },
  });
});

// @desc    Get payment details for a booking
// @route   GET /api/payments/:bookingId
// @access  Private
const getPaymentByBooking = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    booking: req.params.bookingId,
    user: req.user._id,
  });
  if (!payment) {
    res.status(404);
    throw new Error('Payment not found.');
  }
  res.json({ success: true, data: payment });
});

module.exports = { confirmPayment, getPaymentByBooking };
