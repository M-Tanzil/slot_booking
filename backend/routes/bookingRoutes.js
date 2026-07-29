const express = require('express');
const { createBooking, getMyBookings, cancelBooking } = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// All booking routes require login - enforces "must log in to confirm reservation"
router.use(protect);

router.post('/', createBooking);
router.get('/me', getMyBookings);
router.patch('/:id/cancel', cancelBooking);

module.exports = router;
