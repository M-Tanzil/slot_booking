const asyncHandler = require('express-async-handler');
const Slot = require('../models/Slot');
const Service = require('../models/Service');
const { generateSlotsForService, toDateString } = require('../utils/generateSlots');

// @desc    Get available slots for a service for the next 3 days
//          (auto-generates them on first request if missing, so the
//          rolling 3-day window always stays populated)
// @route   GET /api/slots?serviceId=<id>&days=3
// @access  Public
const getAvailableSlots = asyncHandler(async (req, res) => {
  const { serviceId, days } = req.query;
  const daysAhead = Math.min(parseInt(days, 10) || 3, 3);

  if (!serviceId) {
    res.status(400);
    throw new Error('serviceId query parameter is required.');
  }

  const service = await Service.findById(serviceId);
  if (!service) {
    res.status(404);
    throw new Error('Service not found.');
  }

  // Ensure slots exist for the requested rolling window (idempotent).
  await generateSlotsForService(service, daysAhead);

  const today = new Date();
  const dateStrings = [];
  for (let i = 0; i < daysAhead; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dateStrings.push(toDateString(d));
  }

  const slots = await Slot.find({
    service: serviceId,
    date: { $in: dateStrings },
    status: 'open',
  }).sort({ date: 1, startTime: 1 });

  // Group by date for easy frontend rendering
  const grouped = dateStrings.map((date) => ({
    date,
    slots: slots
      .filter((s) => s.date === date)
      .map((s) => ({
        _id: s._id,
        startTime: s.startTime,
        endTime: s.endTime,
        capacity: s.capacity,
        bookedCount: s.bookedCount,
        seatsLeft: s.capacity - s.bookedCount,
        isFull: s.bookedCount >= s.capacity,
      })),
  }));

  res.json({ success: true, service: service.name, data: grouped });
});

module.exports = { getAvailableSlots };
