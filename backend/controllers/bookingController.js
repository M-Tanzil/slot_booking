const mongoose = require('mongoose');
const asyncHandler = require('express-async-handler');
const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const Service = require('../models/Service');
const Payment = require('../models/Payment');
const { toDateString } = require('../utils/generateSlots');

/**
 * ACID NOTES
 * ----------
 * Creating a booking touches two collections (Slot + Booking, and
 * optionally Payment) that must change together or not at all:
 *   - Slot.bookedCount must be incremented
 *   - a Booking document must be inserted
 *   - a Payment record must be created for PREPAID bookings
 *
 * We wrap all of this in a MongoDB multi-document transaction
 * (mongoose session) to get:
 *   Atomicity   - all writes commit together, or none do (abortTransaction
 *                 rolls back the slot increment if booking insert fails,
 *                 e.g. due to the unique user+slot index catching a
 *                 duplicate booking attempt).
 *   Consistency - schema validation + unique indexes are enforced inside
 *                 the transaction, so the DB never ends up with a slot
 *                 whose bookedCount doesn't match its actual bookings.
 *   Isolation   - the slot capacity check-and-increment is a single atomic
 *                 findOneAndUpdate with a guard condition
 *                 (bookedCount < capacity) evaluated server-side. Two
 *                 concurrent requests for the last seat cannot both
 *                 succeed - MongoDB serializes the document update, so
 *                 the second request's filter simply no longer matches
 *                 and it gets null back (this is what actually prevents
 *                 double-booking, independent of the transaction wrapper).
 *   Durability  - once commitTransaction resolves, the writes are
 *                 journaled/replicated per the write concern in effect.
 */

// @desc    Create a new booking (requires login)
// @route   POST /api/bookings
// @access  Private
const createBooking = asyncHandler(async (req, res) => {
  const { slotId, paymentMethod } = req.body;
  const userId = req.user._id;

  if (!slotId || !paymentMethod) {
    res.status(400);
    throw new Error('slotId and paymentMethod are required.');
  }
  if (!['PREPAID', 'COD'].includes(paymentMethod)) {
    res.status(400);
    throw new Error('paymentMethod must be PREPAID or COD.');
  }

  const session = await mongoose.startSession();
  let createdBooking;
  let createdPayment;

  try {
    await session.withTransaction(async () => {
      // Atomic "check capacity AND increment" in one server-side operation.
      // This is the linchpin that prevents overbooking under concurrency.
      const slot = await Slot.findOneAndUpdate(
        {
          _id: slotId,
          status: 'open',
          $expr: { $lt: ['$bookedCount', '$capacity'] },
        },
        { $inc: { bookedCount: 1 } },
        { new: true, session }
      );

      if (!slot) {
        // Either slot doesn't exist, is closed, or is already fully booked.
        const error = new Error('This slot is no longer available. Please choose another slot.');
        error.statusCode = 409;
        throw error;
      }

      const service = await Service.findById(slot.service).session(session);
      if (!service) {
        const error = new Error('Associated service not found.');
        error.statusCode = 404;
        throw error;
      }

      // Insert booking. The unique partial index on {user, slot, status:CONFIRMED}
      // guarantees the same user can't hold two confirmed bookings for the
      // same slot even under a race - if it happens, this throws a duplicate
      // key error (code 11000) and the whole transaction aborts, automatically
      // rolling back the bookedCount increment above.
      const bookingDocs = await Booking.create(
        [
          {
            user: userId,
            service: service._id,
            slot: slot._id,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            amount: service.price,
            paymentMethod,
            paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'PENDING',
            status: 'CONFIRMED',
          },
        ],
        { session }
      );
      createdBooking = bookingDocs[0];

      const paymentDocs = await Payment.create(
        [
          {
            booking: createdBooking._id,
            user: userId,
            method: paymentMethod,
            amount: service.price,
            status: 'PENDING',
          },
        ],
        { session }
      );
      createdPayment = paymentDocs[0];
    });
  } finally {
    session.endSession();
  }

  res.status(201).json({
    success: true,
    message:
      paymentMethod === 'PREPAID'
        ? 'Booking created. Please complete payment to fully confirm.'
        : 'Booking confirmed. Pay in cash at the time of service.',
    data: { booking: createdBooking, payment: createdPayment },
  });
});

// @desc    Get logged-in user's bookings, split into upcoming/past
// @route   GET /api/bookings/me
// @access  Private
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate('service', 'name category durationMinutes price')
    .sort({ date: -1, startTime: -1 });

  const todayStr = toDateString(new Date());

  const upcoming = bookings.filter(
    (b) => b.status === 'CONFIRMED' && b.date >= todayStr
  );
  const past = bookings.filter(
    (b) => b.status !== 'CONFIRMED' || b.date < todayStr
  );

  res.json({ success: true, data: { upcoming, past } });
});

// @desc    Cancel a booking (frees up the slot atomically)
// @route   PATCH /api/bookings/:id/cancel
// @access  Private
const cancelBooking = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let updatedBooking;

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findOne({
        _id: req.params.id,
        user: req.user._id,
      }).session(session);

      if (!booking) {
        const error = new Error('Booking not found.');
        error.statusCode = 404;
        throw error;
      }
      if (booking.status !== 'CONFIRMED') {
        const error = new Error(`Booking is already ${booking.status.toLowerCase()}.`);
        error.statusCode = 400;
        throw error;
      }

      booking.status = 'CANCELLED';
      if (booking.paymentStatus === 'PAID') booking.paymentStatus = 'REFUNDED';
      await booking.save({ session });

      // Free up the seat atomically.
      await Slot.updateOne(
        { _id: booking.slot },
        { $inc: { bookedCount: -1 } },
        { session }
      );

      updatedBooking = booking;
    });
  } finally {
    session.endSession();
  }

  res.json({ success: true, message: 'Booking cancelled.', data: updatedBooking });
});

module.exports = { createBooking, getMyBookings, cancelBooking };
