const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    date: { type: String, required: true }, // 'YYYY-MM-DD' (local calendar day the slot belongs to)
    startTime: { type: String, required: true }, // 'HH:mm' 24h
    endTime: { type: String, required: true },
    capacity: { type: Number, required: true, min: 1 },
    // bookedCount is the single source of truth for how full a slot is.
    // It is only ever mutated via atomic findOneAndUpdate operations
    // (see bookingController) guarded by a capacity check in the query
    // itself, which is what actually prevents double-booking/overbooking
    // under concurrent requests (rather than relying on read-then-write).
    bookedCount: { type: Number, required: true, default: 0, min: 0 },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
  },
  { timestamps: true }
);

// A given service cannot have two identical slot entries for the same day/time.
slotSchema.index({ service: 1, date: 1, startTime: 1 }, { unique: true });

slotSchema.virtual('seatsLeft').get(function () {
  return this.capacity - this.bookedCount;
});
slotSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Slot', slotSchema);
